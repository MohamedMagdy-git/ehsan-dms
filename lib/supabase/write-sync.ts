'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AuditLog,
  BeneficiaryCase,
  CaseNote,
  CaseResearchReport,
  ChronicDiseaseConfig,
  Donation,
  FieldVisit,
  MonthlyAllocation,
  NeedReasonConfig,
  OrganizationBrandingInfo,
  ReferralSourceConfig,
  ResearcherProfile,
  ScoringRulesConfig,
} from '@/types';
import { getSupabaseBrowserClient } from './client';
import { isSupabaseConfigured } from './config';
import { isLikelyNetworkError } from './auth-service';
import { isPendingMediaUri, uploadCaseMediaFile, uploadPendingMediaInCase } from './storage';
import {
  auditLogToDb,
  caseNoteToDb,
  caseResearchReportToDb,
  caseToDb,
  chronicDiseaseToDb,
  donationToDb,
  fieldVisitToDb,
  monthlyAllocationItemsToDb,
  monthlyAllocationToDb,
  needReasonToDb,
  organizationBrandingToDb,
  referralSourceToDb,
  researcherToDb,
  scoringRulesToDb,
} from './mappers';

export type SyncTableName =
  | 'researchers'
  | 'cases'
  | 'donations'
  | 'chronic_diseases'
  | 'need_reasons'
  | 'referral_sources'
  | 'app_settings'
  | 'monthly_allocations'
  | 'allocation_items'
  | 'field_visits'
  | 'case_research_reports'
  | 'case_notes'
  | 'audit_logs';

export type SyncSnapshot = Record<SyncTableName, Map<string, string>>;

export interface SyncableAppState {
  cases: BeneficiaryCase[];
  visits: FieldVisit[];
  researchReports: CaseResearchReport[];
  caseNotes: CaseNote[];
  donations: Donation[];
  allocations: Record<string, MonthlyAllocation>;
  researcherProfiles: ResearcherProfile[];
  chronicDiseases: ChronicDiseaseConfig[];
  needReasons: NeedReasonConfig[];
  referralSources: ReferralSourceConfig[];
  scoringConfig: ScoringRulesConfig;
  organizationBranding: OrganizationBrandingInfo;
  auditLogs: AuditLog[];
}

export interface SyncDiffResult {
  status: 'synced' | 'noop' | 'not_configured' | 'offline' | 'unauthenticated' | 'partial_error';
  nextSnapshot: SyncSnapshot;
  syncedTables: SyncTableName[];
  failedTables: SyncTableName[];
}

interface TableRowBundle {
  rows: Record<string, unknown>[];
  keyField: 'id' | 'key';
  allowDelete: boolean;
}

interface TableSyncOutcome {
  table: SyncTableName;
  hadChanges: boolean;
  ok: boolean;
  networkError: boolean;
  nextMap: Map<string, string>;
}

const MAX_AUDIT_LOGS_SYNCED = 50;

const BATCH_1_TABLES: SyncTableName[] = [
  'researchers',
  'cases',
  'donations',
  'chronic_diseases',
  'need_reasons',
  'referral_sources',
  'app_settings',
];

const ALL_SYNC_TABLES: SyncTableName[] = [
  ...BATCH_1_TABLES,
  'monthly_allocations',
  'allocation_items',
  'field_visits',
  'case_research_reports',
  'case_notes',
  'audit_logs',
];

const makeBundle = <T>(
  rows: T[],
  allowDelete = false,
  keyField: 'id' | 'key' = 'id'
): TableRowBundle => ({
  rows: rows as unknown as Record<string, unknown>[],
  keyField,
  allowDelete,
});

const isBrowserOffline = (): boolean => typeof navigator !== 'undefined' && !navigator.onLine;

function isRlsOrPermissionError(
  error: { message?: string; code?: string; status?: number } | null
): boolean {
  if (!error) return false;
  const code = String(error.code ?? '');
  const msg = String(error.message ?? '').toLowerCase();
  return (
    code === '42501' ||
    code === 'PGRST301' ||
    error.status === 401 ||
    error.status === 403 ||
    msg.includes('row-level security') ||
    msg.includes('permission denied')
  );
}

function logWriteWarning(
  table: SyncTableName,
  op: 'Upsert' | 'Delete',
  error: { message?: string; code?: string; status?: number }
): void {
  const prefix = isRlsOrPermissionError(error) ? 'RLS/Permission' : op;
  console.warn(`[Supabase WriteSync] ${prefix} skipped on ${table}:`, error.message);
}

function toSerializedMap(
  rows: Record<string, unknown>[],
  keyField: 'id' | 'key'
): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    const key = String(row[keyField] ?? '').trim();
    if (key) map.set(key, JSON.stringify(row));
  }
  return map;
}

function hasPendingCaseMedia(c: BeneficiaryCase): boolean {
  if (isPendingMediaUri(c.voiceNoteUrl)) return true;
  if (Array.isArray(c.attachments) && c.attachments.some((a) => isPendingMediaUri(a.url))) {
    return true;
  }
  const survey = c.surveyAnswers?.mobileSurvey;
  if (!survey) return false;
  const maps = [
    survey.section1.attachmentMeta,
    survey.section2.attachmentMeta,
    survey.section2.medical.attachmentMeta,
    ...survey.section3.children.flatMap((ch) => [ch.attachmentMeta, ch.medical.attachmentMeta]),
    ...survey.section4.relatives.flatMap((rl) => [rl.attachmentMeta, rl.medical.attachmentMeta]),
  ];
  return maps.some((m) => m && Object.values(m).some((item) => isPendingMediaUri(item?.url)));
}

async function prepareMediaForCloudSync(state: SyncableAppState): Promise<SyncableAppState> {
  const needsCases = state.cases.some(hasPendingCaseMedia);
  const needsVisits = state.visits.some((v) => isPendingMediaUri(v.voiceNoteUrl));
  if (!needsCases && !needsVisits) return state;

  const [cases, visits] = await Promise.all([
    needsCases
      ? Promise.all(state.cases.map((c) => (hasPendingCaseMedia(c) ? uploadPendingMediaInCase(c) : c)))
      : Promise.resolve(state.cases),
    needsVisits
      ? Promise.all(
          state.visits.map(async (v) => {
            if (!v.voiceNoteUrl || !isPendingMediaUri(v.voiceNoteUrl)) return v;
            const voiceNoteUrl = await uploadCaseMediaFile(
              v.caseId,
              v.voiceNoteUrl,
              'voice',
              'visit-voice.webm'
            );
            return voiceNoteUrl !== v.voiceNoteUrl ? { ...v, voiceNoteUrl } : v;
          })
        )
      : Promise.resolve(state.visits),
  ]);
  return { ...state, cases, visits };
}

function buildTableBundles(state: SyncableAppState): Record<SyncTableName, TableRowBundle> {
  const allocationsList = Object.values(state.allocations);
  return {
    researchers: makeBundle(state.researcherProfiles.map(researcherToDb)),
    cases: makeBundle(state.cases.map(caseToDb)),
    donations: makeBundle(state.donations.map(donationToDb)),
    chronic_diseases: makeBundle(state.chronicDiseases.map(chronicDiseaseToDb), true),
    need_reasons: makeBundle(state.needReasons.map(needReasonToDb), true),
    referral_sources: makeBundle(state.referralSources.map(referralSourceToDb), true),
    app_settings: makeBundle(
      [scoringRulesToDb(state.scoringConfig), organizationBrandingToDb(state.organizationBranding)],
      false,
      'key'
    ),
    monthly_allocations: makeBundle(allocationsList.map(monthlyAllocationToDb)),
    allocation_items: makeBundle(allocationsList.flatMap(monthlyAllocationItemsToDb), true),
    field_visits: makeBundle(state.visits.map(fieldVisitToDb)),
    case_research_reports: makeBundle(state.researchReports.map(caseResearchReportToDb)),
    case_notes: makeBundle(state.caseNotes.map(caseNoteToDb), true),
    audit_logs: makeBundle(state.auditLogs.slice(0, MAX_AUDIT_LOGS_SYNCED).map(auditLogToDb)),
  };
}

export function buildSyncSnapshotFromAppState(state: SyncableAppState): SyncSnapshot {
  const bundles = buildTableBundles(state);
  const snapshot = {} as SyncSnapshot;
  for (const table of ALL_SYNC_TABLES) {
    snapshot[table] = toSerializedMap(bundles[table].rows, bundles[table].keyField);
  }
  return snapshot;
}

function cloneSnapshot(snapshot: SyncSnapshot): SyncSnapshot {
  const copy = {} as SyncSnapshot;
  for (const table of ALL_SYNC_TABLES) copy[table] = new Map(snapshot[table]);
  return copy;
}

async function syncSingleTableDiff(
  supabase: SupabaseClient,
  table: SyncTableName,
  bundle: TableRowBundle,
  prevMap: Map<string, string>
): Promise<TableSyncOutcome> {
  const nextMap = new Map(prevMap);
  const currentEntries = new Map<string, { row: Record<string, unknown>; serialized: string }>();

  for (const row of bundle.rows) {
    const key = String(row[bundle.keyField] ?? '').trim();
    if (key) currentEntries.set(key, { row, serialized: JSON.stringify(row) });
  }

  const toUpsert: Array<{ key: string; row: Record<string, unknown>; serialized: string }> = [];
  for (const [key, entry] of currentEntries.entries()) {
    if (prevMap.get(key) !== entry.serialized) {
      toUpsert.push({ key, row: entry.row, serialized: entry.serialized });
    }
  }

  const toDeleteIds: string[] = [];
  if (bundle.allowDelete) {
    for (const prevKey of prevMap.keys()) {
      if (!currentEntries.has(prevKey)) toDeleteIds.push(prevKey);
    }
  }

  if (toUpsert.length === 0 && toDeleteIds.length === 0) {
    return { table, hadChanges: false, ok: true, networkError: false, nextMap };
  }

  let ok = true;
  let networkError = false;

  if (toUpsert.length > 0) {
    try {
      const { error } = await supabase
        .from(table)
        .upsert(
          toUpsert.map((e) => e.row),
          { onConflict: bundle.keyField }
        );
      if (error) {
        ok = false;
        networkError = isLikelyNetworkError(error);
        if (!networkError) logWriteWarning(table, 'Upsert', error);
      } else {
        for (const e of toUpsert) nextMap.set(e.key, e.serialized);
      }
    } catch (err) {
      ok = false;
      networkError = isBrowserOffline() || isLikelyNetworkError(err);
      if (!networkError) console.warn(`[Supabase WriteSync] Upsert exception on ${table}:`, err);
    }
  }

  if (bundle.allowDelete && toDeleteIds.length > 0 && !networkError) {
    try {
      const { error } = await supabase.from(table).delete().in(bundle.keyField, toDeleteIds);
      if (error) {
        ok = false;
        networkError = isLikelyNetworkError(error);
        if (!networkError) logWriteWarning(table, 'Delete', error);
      } else {
        for (const id of toDeleteIds) nextMap.delete(id);
      }
    } catch (err) {
      ok = false;
      networkError = isBrowserOffline() || isLikelyNetworkError(err);
      if (!networkError) console.warn(`[Supabase WriteSync] Delete exception on ${table}:`, err);
    }
  }

  return { table, hadChanges: true, ok, networkError, nextMap };
}

/**
 * Computes row-level diffs against `lastSyncedSnapshot` and writes only changed/deleted rows
 * to Supabase in strict Foreign Key dependency order.
 * Snapshot maps update per-table ONLY after each operation succeeds so failed/offline writes retry.
 */
export async function syncAppStateDiffToSupabase(
  state: SyncableAppState,
  lastSyncedSnapshot: SyncSnapshot
): Promise<SyncDiffResult> {
  const nextSnapshot = cloneSnapshot(lastSyncedSnapshot);
  const emptyResult = (status: SyncDiffResult['status']): SyncDiffResult => ({
    status,
    nextSnapshot,
    syncedTables: [],
    failedTables: [],
  });

  if (!isSupabaseConfigured()) return emptyResult('not_configured');
  if (isBrowserOffline()) return emptyResult('offline');

  const supabase = getSupabaseBrowserClient();
  if (!supabase) return emptyResult('not_configured');

  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) return emptyResult(isLikelyNetworkError(error) ? 'offline' : 'unauthenticated');
    if (!data.session) return emptyResult('unauthenticated');
  } catch (err) {
    return emptyResult(
      isBrowserOffline() || isLikelyNetworkError(err) ? 'offline' : 'unauthenticated'
    );
  }

  const preparedState = await prepareMediaForCloudSync(state);
  const bundles = buildTableBundles(preparedState);
  const syncedTables: SyncTableName[] = [];
  const failedTables: SyncTableName[] = [];

  const recordOutcome = (outcome: TableSyncOutcome) => {
    nextSnapshot[outcome.table] = outcome.nextMap;
    if (!outcome.hadChanges) return;
    if (outcome.ok) syncedTables.push(outcome.table);
    else failedTables.push(outcome.table);
  };

  // Batch 1: parent & reference tables in parallel
  const batch1Outcomes = await Promise.all(
    BATCH_1_TABLES.map((table) =>
      syncSingleTableDiff(supabase, table, bundles[table], nextSnapshot[table])
    )
  );
  batch1Outcomes.forEach(recordOutcome);

  if (batch1Outcomes.some((o) => o.networkError)) {
    return { status: 'offline', nextSnapshot, syncedTables, failedTables };
  }

  // Batch 2: monthly_allocations -> allocation_items, plus case children & audit_logs
  const syncAllocationsChain = async (): Promise<TableSyncOutcome[]> => {
    const header = await syncSingleTableDiff(
      supabase,
      'monthly_allocations',
      bundles.monthly_allocations,
      nextSnapshot.monthly_allocations
    );
    if (!header.ok && header.hadChanges) return [header];
    const items = await syncSingleTableDiff(
      supabase,
      'allocation_items',
      bundles.allocation_items,
      nextSnapshot.allocation_items
    );
    return [header, items];
  };

  const [allocOutcomes, visitsOut, reportsOut, notesOut, auditOut] = await Promise.all([
    syncAllocationsChain(),
    syncSingleTableDiff(supabase, 'field_visits', bundles.field_visits, nextSnapshot.field_visits),
    syncSingleTableDiff(
      supabase,
      'case_research_reports',
      bundles.case_research_reports,
      nextSnapshot.case_research_reports
    ),
    syncSingleTableDiff(supabase, 'case_notes', bundles.case_notes, nextSnapshot.case_notes),
    syncSingleTableDiff(supabase, 'audit_logs', bundles.audit_logs, nextSnapshot.audit_logs),
  ]);

  const batch2Outcomes = [...allocOutcomes, visitsOut, reportsOut, notesOut, auditOut];
  batch2Outcomes.forEach(recordOutcome);

  if (batch2Outcomes.some((o) => o.networkError)) {
    return { status: 'offline', nextSnapshot, syncedTables, failedTables };
  }
  if (syncedTables.length === 0 && failedTables.length === 0) {
    return { status: 'noop', nextSnapshot, syncedTables, failedTables };
  }
  if (failedTables.length > 0) {
    return { status: 'partial_error', nextSnapshot, syncedTables, failedTables };
  }
  return { status: 'synced', nextSnapshot, syncedTables, failedTables };
}
