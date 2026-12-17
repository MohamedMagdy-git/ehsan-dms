'use client';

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
import { DEFAULT_CHRONIC_DISEASES } from '@/data/initial-mock-data';
import { DEFAULT_NEED_REASON_CONFIGS, DEFAULT_REFERRAL_SOURCE_CONFIGS } from '@/lib/survey-constants';
import { DEFAULT_SCORING_CONFIG } from '@/services/scoring-engine';
import { normalizeReportResearcher, normalizeVisitResearcher } from '@/lib/researcher-relations';
import { DEFAULT_ORGANIZATION_BRANDING, normalizeCaseWithLifecycle } from '@/context/app-context.helpers';
import { getSupabaseBrowserClient } from './client';
import { isSupabaseConfigured } from './config';
import { isLikelyNetworkError } from './auth-service';
import {
  APP_SETTING_KEYS,
  auditLogFromDb,
  caseFromDb,
  caseNoteFromDb,
  caseResearchReportFromDb,
  chronicDiseaseFromDb,
  donationFromDb,
  fieldVisitFromDb,
  monthlyAllocationFromDb,
  needReasonFromDb,
  organizationBrandingFromDb,
  referralSourceFromDb,
  researcherFromDb,
  scoringRulesFromDb,
  type AllocationItemRow,
  type AppSettingRow,
  type AuditLogRow,
  type CaseNoteRow,
  type CaseResearchReportRow,
  type CaseRow,
  type ChronicDiseaseRow,
  type DonationRow,
  type FieldVisitRow,
  type MonthlyAllocationRow,
  type NeedReasonRow,
  type ReferralSourceRow,
  type ResearcherRow,
} from './mappers';

export interface SupabaseInitialAppData {
  cases: BeneficiaryCase[];
  visits: FieldVisit[];
  researchReports: CaseResearchReport[];
  caseNotes: CaseNote[];
  donations: Donation[];
  allocations: Record<string, MonthlyAllocation>;
  deliveredCustodyIds: string[];
  deliveredDates: Record<string, string>;
  researcherProfiles: ResearcherProfile[];
  chronicDiseases: ChronicDiseaseConfig[];
  needReasons: NeedReasonConfig[];
  referralSources: ReferralSourceConfig[];
  scoringConfig: ScoringRulesConfig;
  organizationBranding: OrganizationBrandingInfo;
  auditLogs: AuditLog[];
}

export type FetchInitialAppDataResult =
  | { status: 'ok'; data: SupabaseInitialAppData }
  | { status: 'not_configured' }
  | { status: 'unauthenticated' }
  | { status: 'network_error'; error?: string }
  | { status: 'error'; error: string };

interface QueryResult<T> {
  data: T[] | null;
  error: { message?: string; code?: string; status?: number } | null;
}

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && !navigator.onLine;
}

function isPermissionDeniedError(error: QueryResult<unknown>['error']): boolean {
  if (!error) return false;
  const code = String(error.code ?? '');
  const msg = String(error.message ?? '').toLowerCase();
  return (
    code === '42501' ||
    code === 'PGRST301' ||
    error.status === 401 ||
    error.status === 403 ||
    msg.includes('permission denied') ||
    msg.includes('row-level security')
  );
}

function extractRows<T>(res: QueryResult<T>, tableName: string): T[] {
  if (res.error) {
    if (!isPermissionDeniedError(res.error)) {
      console.warn(`[Supabase] Query warning on ${tableName}:`, res.error.message);
    }
    return [];
  }
  return Array.isArray(res.data) ? res.data : [];
}

function deriveCustodyDeliveries(allocations: Record<string, MonthlyAllocation>): {
  deliveredCustodyIds: string[];
  deliveredDates: Record<string, string>;
} {
  const idSet = new Set<string>();
  const deliveredDates: Record<string, string> = {};

  for (const alloc of Object.values(allocations)) {
    for (const item of alloc.items ?? []) {
      const cleanDate = item.deliveredDate?.trim();
      if (!cleanDate) continue;
      const custodyId = `cycle-${alloc.id}-${item.id}`;
      idSet.add(custodyId);
      deliveredDates[custodyId] = cleanDate;
      if (alloc.period && item.caseId) {
        deliveredDates[`${alloc.period}::${item.caseId}`] = cleanDate;
      }
    }
  }

  return { deliveredCustodyIds: Array.from(idSet), deliveredDates };
}

/**
 * Fetches all operational and reference tables in parallel from Supabase.
 * - Reference & settings tables fall back to approved defaults when empty.
 * - Operational tables remain genuinely empty when no rows exist.
 * - Offline / network failures return `{ status: 'network_error' }` quietly.
 */
export async function fetchInitialAppDataFromSupabase(): Promise<FetchInitialAppDataResult> {
  if (!isSupabaseConfigured()) return { status: 'not_configured' };
  if (isBrowserOffline()) return { status: 'network_error' };

  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { status: 'not_configured' };

  try {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) {
      return isLikelyNetworkError(sessionError)
        ? { status: 'network_error', error: sessionError.message }
        : { status: 'unauthenticated' };
    }
    if (!sessionData.session) return { status: 'unauthenticated' };

    const [
      casesRes,
      visitsRes,
      reportsRes,
      notesRes,
      donationsRes,
      allocationsRes,
      allocationItemsRes,
      researchersRes,
      chronicDiseasesRes,
      needReasonsRes,
      referralSourcesRes,
      appSettingsRes,
      auditLogsRes,
    ] = await Promise.all([
      supabase.from('cases').select('*'),
      supabase.from('field_visits').select('*'),
      supabase.from('case_research_reports').select('*'),
      supabase.from('case_notes').select('*').order('timestamp', { ascending: false }),
      supabase.from('donations').select('*'),
      supabase.from('monthly_allocations').select('*'),
      supabase.from('allocation_items').select('*'),
      supabase.from('researchers').select('*'),
      supabase.from('chronic_diseases').select('*'),
      supabase.from('need_reasons').select('*'),
      supabase.from('referral_sources').select('*'),
      supabase
        .from('app_settings')
        .select('key, value')
        .in('key', [APP_SETTING_KEYS.SCORING_RULES, APP_SETTING_KEYS.ORGANIZATION_BRANDING]),
      supabase.from('audit_logs').select('*').order('timestamp', { ascending: false }).limit(50),
    ]);

    const allResults: QueryResult<unknown>[] = [
      casesRes, visitsRes, reportsRes, notesRes, donationsRes,
      allocationsRes, allocationItemsRes, researchersRes,
      chronicDiseasesRes, needReasonsRes, referralSourcesRes,
      appSettingsRes, auditLogsRes,
    ];

    const networkFailure = allResults.find((r) => r.error && isLikelyNetworkError(r.error));
    if (networkFailure) {
      return { status: 'network_error', error: networkFailure.error?.message };
    }
    if (casesRes.error && !isPermissionDeniedError(casesRes.error)) {
      return { status: 'error', error: casesRes.error.message || 'تعذر تحميل البيانات من الخادم' };
    }

    const settingsRows = extractRows<AppSettingRow>(appSettingsRes, 'app_settings');
    const scoringRow = settingsRows.find((r) => r.key === APP_SETTING_KEYS.SCORING_RULES);
    const brandingRow = settingsRows.find((r) => r.key === APP_SETTING_KEYS.ORGANIZATION_BRANDING);

    const scoringConfig = scoringRow
      ? scoringRulesFromDb(
          scoringRow as AppSettingRow<Partial<ScoringRulesConfig>>,
          DEFAULT_SCORING_CONFIG
        )
      : DEFAULT_SCORING_CONFIG;

    const organizationBranding = brandingRow
      ? organizationBrandingFromDb(
          brandingRow as AppSettingRow<Partial<OrganizationBrandingInfo>>,
          DEFAULT_ORGANIZATION_BRANDING
        )
      : DEFAULT_ORGANIZATION_BRANDING;

    const rawDiseases = extractRows<ChronicDiseaseRow>(chronicDiseasesRes, 'chronic_diseases');
    const chronicDiseases =
      rawDiseases.length > 0 ? rawDiseases.map(chronicDiseaseFromDb) : DEFAULT_CHRONIC_DISEASES;

    const rawNeedReasons = extractRows<NeedReasonRow>(needReasonsRes, 'need_reasons');
    const needReasons =
      rawNeedReasons.length > 0
        ? rawNeedReasons.map(needReasonFromDb)
        : DEFAULT_NEED_REASON_CONFIGS;

    const rawReferralSources = extractRows<ReferralSourceRow>(referralSourcesRes, 'referral_sources');
    const referralSources =
      rawReferralSources.length > 0
        ? rawReferralSources.map(referralSourceFromDb)
        : DEFAULT_REFERRAL_SOURCE_CONFIGS;

    const cases = extractRows<CaseRow>(casesRes, 'cases').map((row) =>
      normalizeCaseWithLifecycle(caseFromDb(row), scoringConfig)
    );
    const visits = extractRows<FieldVisitRow>(visitsRes, 'field_visits').map((row) =>
      normalizeVisitResearcher(fieldVisitFromDb(row))
    );
    const researchReports = extractRows<CaseResearchReportRow>(
      reportsRes,
      'case_research_reports'
    ).map((row) => normalizeReportResearcher(caseResearchReportFromDb(row)));
    const caseNotes = extractRows<CaseNoteRow>(notesRes, 'case_notes')
      .map(caseNoteFromDb)
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    const donations = extractRows<DonationRow>(donationsRes, 'donations').map(donationFromDb);
    const researcherProfiles = extractRows<ResearcherRow>(researchersRes, 'researchers').map(
      researcherFromDb
    );

    const itemsByAllocationId = new Map<string, AllocationItemRow[]>();
    for (const itemRow of extractRows<AllocationItemRow>(allocationItemsRes, 'allocation_items')) {
      const bucket = itemsByAllocationId.get(itemRow.allocation_id);
      if (bucket) bucket.push(itemRow);
      else itemsByAllocationId.set(itemRow.allocation_id, [itemRow]);
    }

    const allocations: Record<string, MonthlyAllocation> = {};
    for (const allocRow of extractRows<MonthlyAllocationRow>(allocationsRes, 'monthly_allocations')) {
      const mapped = monthlyAllocationFromDb(allocRow, itemsByAllocationId.get(allocRow.id) ?? []);
      allocations[mapped.period] = mapped;
    }

    const { deliveredCustodyIds, deliveredDates } = deriveCustodyDeliveries(allocations);
    const auditLogs = extractRows<AuditLogRow>(auditLogsRes, 'audit_logs')
      .map(auditLogFromDb)
      .slice(0, 50);

    return {
      status: 'ok',
      data: {
        cases,
        visits,
        researchReports,
        caseNotes,
        donations,
        allocations,
        deliveredCustodyIds,
        deliveredDates,
        researcherProfiles,
        chronicDiseases,
        needReasons,
        referralSources,
        scoringConfig,
        organizationBranding,
        auditLogs,
      },
    };
  } catch (err) {
    if (isBrowserOffline() || isLikelyNetworkError(err)) {
      return { status: 'network_error' };
    }
    return {
      status: 'error',
      error: err instanceof Error ? err.message : 'تعذر تحميل البيانات من Supabase',
    };
  }
}
