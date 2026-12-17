'use client';

import type React from 'react';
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
import {
  DEFAULT_NEED_REASON_CONFIGS,
  DEFAULT_REFERRAL_SOURCE_CONFIGS,
} from '@/lib/survey-constants';
import { INITIAL_SEED_DELIVERED_DATES } from '@/lib/delivery-proof-helpers';
import { INITIAL_CASES, INITIAL_DONATIONS } from '@/data/initial-mock-data';
import { DEFAULT_SCORING_CONFIG } from '@/services/scoring-engine';
import {
  calculateAllocationSummary,
  doesDraftAllocationNeedSync,
  formatPeriodLabelFromDate,
  reconcileDraftAllocationWithCases,
} from '@/services/allocation-engine';
import {
  normalizeReportResearcher,
  normalizeVisitResearcher,
} from '@/lib/researcher-relations';
import {
  DEFAULT_ORGANIZATION_BRANDING,
  STORAGE_KEYS,
  buildInitialResearcherProfiles,
  normalizeCaseWithLifecycle,
} from '@/context/app-context.helpers';

export interface LocalCacheHydratorSetters {
  setCases: React.Dispatch<React.SetStateAction<BeneficiaryCase[]>>;
  setDonations: React.Dispatch<React.SetStateAction<Donation[]>>;
  setVisits: React.Dispatch<React.SetStateAction<FieldVisit[]>>;
  setResearchReports: React.Dispatch<React.SetStateAction<CaseResearchReport[]>>;
  setAllocations: React.Dispatch<React.SetStateAction<Record<string, MonthlyAllocation>>>;
  setScoringConfig: React.Dispatch<React.SetStateAction<ScoringRulesConfig>>;
  setAuditLogs: React.Dispatch<React.SetStateAction<AuditLog[]>>;
  setChronicDiseases: React.Dispatch<React.SetStateAction<ChronicDiseaseConfig[]>>;
  setNeedReasons: React.Dispatch<React.SetStateAction<NeedReasonConfig[]>>;
  setReferralSources: React.Dispatch<React.SetStateAction<ReferralSourceConfig[]>>;
  setCaseNotes: React.Dispatch<React.SetStateAction<CaseNote[]>>;
  setResearcherProfiles: React.Dispatch<React.SetStateAction<ResearcherProfile[]>>;
  setDeliveredCustodyIds: React.Dispatch<React.SetStateAction<string[]>>;
  setDeliveredDates: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  setOrganizationBranding: React.Dispatch<React.SetStateAction<OrganizationBrandingInfo>>;
}

function normalizeAuditDigits(val: string): string {
  return String(val || '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/٬/g, ',')
    .replace(/٫/g, '.');
}

function safeParseJson<T>(raw: string | null, label: string): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch (err) {
    console.warn(`Failed to parse ${label}:`, err);
    return null;
  }
}

/**
 * Restores cached state from localStorage.
 * - In local demo mode (`isSupabaseMode = false`), preserves seed fallback and migrations.
 * - In Supabase mode (`isSupabaseMode = true`), restores only genuinely cached entries
 *   without merging mock `INITIAL_*` seed data.
 * Returns `true` if any persisted key existed in localStorage.
 */
export function hydrateFromLocalStorage(
  setters: LocalCacheHydratorSetters,
  isSupabaseMode: boolean
): boolean {
  if (typeof window === 'undefined') return false;

  let hasAnySavedKey = false;
  const readKey = (key: string): string | null => {
    const val = window.localStorage.getItem(key);
    if (val !== null) hasAnySavedKey = true;
    return val;
  };

  let hydratedScoring: ScoringRulesConfig = DEFAULT_SCORING_CONFIG;
  const parsedScoring = safeParseJson<Partial<ScoringRulesConfig>>(
    readKey(STORAGE_KEYS.SCORING),
    'scoring config'
  );
  if (parsedScoring) {
    hydratedScoring = { ...DEFAULT_SCORING_CONFIG, ...parsedScoring };
    setters.setScoringConfig(hydratedScoring);
  }

  let hydratedCases: BeneficiaryCase[] = isSupabaseMode
    ? []
    : INITIAL_CASES.map((c) => normalizeCaseWithLifecycle(c, hydratedScoring));
  let hydratedDonations: Donation[] = isSupabaseMode ? [] : INITIAL_DONATIONS;

  const savedCasesRaw = readKey(STORAGE_KEYS.CASES);
  const parsedCases = safeParseJson<BeneficiaryCase[]>(savedCasesRaw, 'cases');
  if (Array.isArray(parsedCases)) {
    const initialCaseById = isSupabaseMode
      ? null
      : new Map(INITIAL_CASES.map((ic) => [ic.id, ic]));

    hydratedCases = parsedCases.map((c) => {
      const seedCase = initialCaseById?.get(c.id);
      let nextCase = c;
      if (seedCase && c.payoutMethod === undefined && seedCase.payoutMethod !== undefined) {
        nextCase = {
          ...nextCase,
          payoutMethod: seedCase.payoutMethod,
          walletNumber: nextCase.walletNumber ?? seedCase.walletNumber,
        };
      }
      if (seedCase && !nextCase.surveyAnswers?.mobileSurvey && seedCase.surveyAnswers?.mobileSurvey) {
        nextCase = {
          ...nextCase,
          adminRevisionNote: seedCase.adminRevisionNote ?? nextCase.adminRevisionNote,
          documentsChecklist: seedCase.documentsChecklist ?? nextCase.documentsChecklist,
          surveyAnswers: {
            ...(nextCase.surveyAnswers || seedCase.surveyAnswers),
            mobileSurvey: seedCase.surveyAnswers.mobileSurvey,
          },
        };
      }
      return normalizeCaseWithLifecycle(nextCase, hydratedScoring);
    });
    setters.setCases(hydratedCases);
  }

  const parsedDonations = safeParseJson<Donation[]>(readKey(STORAGE_KEYS.DONATIONS), 'donations');
  if (Array.isArray(parsedDonations)) {
    hydratedDonations = parsedDonations.map((d) => ({
      ...d,
      restrictionType: 'unrestricted',
    }));
    setters.setDonations(hydratedDonations);
  }

  const parsedDiseases = safeParseJson<ChronicDiseaseConfig[]>(
    readKey(STORAGE_KEYS.CHRONIC_DISEASES),
    'chronic diseases'
  );
  if (Array.isArray(parsedDiseases) && parsedDiseases.length > 0) {
    setters.setChronicDiseases(parsedDiseases);
  }

  // Fixed: genuinely parse and restore saved NEED_REASONS (fallback to defaults only when missing/invalid)
  const parsedNeedReasons = safeParseJson<NeedReasonConfig[]>(
    readKey(STORAGE_KEYS.NEED_REASONS),
    'need reasons'
  );
  if (Array.isArray(parsedNeedReasons) && parsedNeedReasons.length > 0) {
    const sanitizedReasons = parsedNeedReasons
      .filter(
        (item): item is NeedReasonConfig =>
          Boolean(
            item &&
              typeof item.id === 'string' &&
              typeof item.label === 'string' &&
              item.label.trim()
          )
      )
      .map((item) => ({
        ...item,
        label: item.label.trim(),
        description: typeof item.description === 'string' ? item.description.trim() || undefined : undefined,
        isActive: typeof item.isActive === 'boolean' ? item.isActive : true,
        origin: item.origin === 'field' ? ('field' as const) : ('system' as const),
      }));
    if (sanitizedReasons.length > 0) {
      setters.setNeedReasons(sanitizedReasons);
    } else {
      setters.setNeedReasons(DEFAULT_NEED_REASON_CONFIGS);
    }
  }

  const parsedReferrals = safeParseJson<ReferralSourceConfig[]>(
    readKey(STORAGE_KEYS.REFERRAL_SOURCES),
    'referral sources'
  );
  if (Array.isArray(parsedReferrals) && parsedReferrals.length > 0) {
    const sanitized = parsedReferrals
      .filter(
        (item): item is ReferralSourceConfig =>
          Boolean(
            item &&
              typeof item.id === 'string' &&
              typeof item.label === 'string' &&
              item.label.trim()
          )
      )
      .map((item) => ({
        ...item,
        label: item.label.trim(),
        isActive: typeof item.isActive === 'boolean' ? item.isActive : true,
        origin: item.origin === 'field' ? ('field' as const) : ('system' as const),
      }));
    if (sanitized.length > 0) {
      const existingIds = new Set(sanitized.map((item) => item.id));
      const missingDefaults = DEFAULT_REFERRAL_SOURCE_CONFIGS.filter(
        (def) => !existingIds.has(def.id)
      );
      setters.setReferralSources([...missingDefaults, ...sanitized]);
    }
  }

  const parsedVisits = safeParseJson<FieldVisit[]>(readKey(STORAGE_KEYS.VISITS), 'visits');
  if (Array.isArray(parsedVisits)) {
    setters.setVisits(parsedVisits.map(normalizeVisitResearcher));
  }

  const parsedReports = safeParseJson<CaseResearchReport[]>(
    readKey(STORAGE_KEYS.RESEARCH_REPORTS),
    'research reports'
  );
  if (Array.isArray(parsedReports)) {
    setters.setResearchReports(parsedReports.map(normalizeReportResearcher));
  }

  const parsedAudit = safeParseJson<AuditLog[]>(readKey(STORAGE_KEYS.AUDIT), 'audit logs');
  if (Array.isArray(parsedAudit)) {
    const seenAuditIds = new Set<string>();
    const sanitizedAudit = parsedAudit
      .filter(
        (log) =>
          log &&
          log.action !== 'توليد مقترح تخصيص للصرف' &&
          !String(log.action || '').includes('توليد مقترح تخصيص')
      )
      .map((log, idx) => {
        let uniqueId = log.id;
        if (!uniqueId || seenAuditIds.has(uniqueId)) {
          uniqueId = `${uniqueId || 'audit'}-${idx}-${Math.random().toString(36).substring(2, 7)}`;
        }
        seenAuditIds.add(uniqueId);
        return {
          ...log,
          id: uniqueId,
          timestamp: normalizeAuditDigits(log.timestamp),
          action: normalizeAuditDigits(log.action),
          details: normalizeAuditDigits(log.details),
        };
      })
      .slice(0, 50);
    setters.setAuditLogs(sanitizedAudit);
  }

  const parsedAllocations = safeParseJson<Record<string, MonthlyAllocation>>(
    readKey(STORAGE_KEYS.ALLOCATIONS),
    'allocations'
  );
  if (parsedAllocations && typeof parsedAllocations === 'object' && !Array.isArray(parsedAllocations)) {
    const receivedTotalHydrated = hydratedDonations
      .filter((d) => d.status === 'received')
      .reduce((sum, d) => sum + d.amount, 0);
    const approvedDisbursedHydrated = Object.values(parsedAllocations)
      .filter((a) => a.status === 'approved' || a.status === 'closed')
      .reduce(
        (sum, a) => sum + (a.treasuryDeduction?.totalDeducted ?? a.summary?.totalAllocated ?? 0),
        0
      );
    const unifiedLiveRemaining = Math.max(0, receivedTotalHydrated - approvedDisbursedHydrated);

    const sanitized: Record<string, MonthlyAllocation> = {};
    for (const [k, v] of Object.entries(parsedAllocations)) {
      const sanitizedItems = (v.items || []).map((item) =>
        v.status === 'draft'
          ? {
              ...item,
              fundSource: 'unrestricted_pool' as const,
              fundSourceName: item.fundSourceName?.includes('موقوفة')
                ? item.fundSourceName
                : 'الخزينة الموحدة',
            }
          : item
      );
      const isRegularDraft = v.status === 'draft' && (v.cycleType || 'regular') === 'regular';
      const budgetVal =
        isRegularDraft && (v.totalBudget === 113000 || v.totalBudget === 188000)
          ? unifiedLiveRemaining
          : v.totalBudget;
      const inferredDate =
        v.periodDate ||
        v.executionDate ||
        (/^\d{4}-\d{2}$/.test(k) ? `${k}-15` : new Date().toISOString().split('T')[0]);
      const normalizedAlloc: MonthlyAllocation = {
        ...v,
        cycleType: v.cycleType || 'regular',
        periodDate: inferredDate,
        executionDate: v.executionDate || inferredDate,
        periodLabel: v.periodLabel || formatPeriodLabelFromDate(inferredDate, k),
        batchTitle: v.batchTitle || v.periodLabel || formatPeriodLabelFromDate(inferredDate, k),
        totalBudget: budgetVal,
        unrestrictedBudget: budgetVal,
        restrictedBudget: 0,
        items: sanitizedItems,
        summary: calculateAllocationSummary(sanitizedItems, budgetVal),
      };
      sanitized[k] =
        normalizedAlloc.status === 'draft' &&
        doesDraftAllocationNeedSync(normalizedAlloc, hydratedCases, hydratedScoring)
          ? reconcileDraftAllocationWithCases(
              normalizedAlloc,
              hydratedCases,
              hydratedDonations,
              hydratedScoring
            )
          : normalizedAlloc;
    }
    setters.setAllocations(sanitized);
  } else if (savedCasesRaw && !isSupabaseMode) {
    setters.setAllocations((prev) => {
      const updated: Record<string, MonthlyAllocation> = {};
      for (const [k, alloc] of Object.entries(prev)) {
        updated[k] =
          alloc.status === 'draft' &&
          doesDraftAllocationNeedSync(alloc, hydratedCases, hydratedScoring)
            ? reconcileDraftAllocationWithCases(
                alloc,
                hydratedCases,
                hydratedDonations,
                hydratedScoring
              )
            : alloc;
      }
      return updated;
    });
  }

  const parsedNotes = safeParseJson<CaseNote[]>(readKey(STORAGE_KEYS.CASE_NOTES), 'case notes');
  if (Array.isArray(parsedNotes)) {
    setters.setCaseNotes(parsedNotes);
  }

  const parsedProfiles = safeParseJson<ResearcherProfile[]>(
    readKey(STORAGE_KEYS.RESEARCHER_PROFILES),
    'researcher profiles'
  );
  const parsedResearchers = safeParseJson<string[]>(readKey(STORAGE_KEYS.RESEARCHERS), 'researchers');
  if (Array.isArray(parsedProfiles) && (isSupabaseMode || parsedProfiles.length > 0)) {
    const normalizedProfiles: ResearcherProfile[] = parsedProfiles.map((p) => ({
      ...p,
      status: p.status === 'inactive' ? 'inactive' : 'active',
    }));
    if (!isSupabaseMode) {
      const knownNames = new Set(normalizedProfiles.map((p) => p.name.trim()));
      buildInitialResearcherProfiles().forEach((seedProfile) => {
        if (!knownNames.has(seedProfile.name.trim())) {
          knownNames.add(seedProfile.name.trim());
          normalizedProfiles.push(seedProfile);
        }
      });
    }
    setters.setResearcherProfiles(normalizedProfiles);
  } else if (!isSupabaseMode && Array.isArray(parsedResearchers) && parsedResearchers.length > 0) {
    const baseProfiles = buildInitialResearcherProfiles();
    const knownNames = new Set(baseProfiles.map((p) => p.name.trim()));
    parsedResearchers.forEach((rawName, idx) => {
      const trimmed = (rawName || '').trim();
      if (trimmed && !knownNames.has(trimmed)) {
        knownNames.add(trimmed);
        baseProfiles.push({
          id: `res-migrated-${idx}`,
          name: trimmed,
          roleTitle: 'باحث ميداني معتمد',
          phone: 'غير مسجل',
          email: 'غير مسجل',
          assignedDistricts: ['نطاق عام'],
          joinedDate: new Date().toISOString().split('T')[0],
          totalVisitsConducted: 0,
          activeAssignedCasesCount: 0,
          pendingVisitsCount: 0,
          completionRate: 100,
          bio: 'باحث ميداني معتمد لمتابعة الأسر المستحقة وتوثيق الزيارات الدورية في منظومة إحسان.',
          status: 'active',
        });
      }
    });
    setters.setResearcherProfiles(baseProfiles);
  }

  const parsedDelivered = safeParseJson<unknown[]>(
    readKey(STORAGE_KEYS.DELIVERED_CUSTODY),
    'delivered custody IDs'
  );
  if (Array.isArray(parsedDelivered)) {
    const validIds = parsedDelivered.filter((id): id is string => typeof id === 'string');
    setters.setDeliveredCustodyIds(Array.from(new Set(validIds)));
  }

  const rawDeliveryDates = readKey(STORAGE_KEYS.DELIVERY_DATES);
  if (rawDeliveryDates !== null) {
    const parsedDates = safeParseJson<Record<string, unknown>>(rawDeliveryDates, 'delivery dates');
    if (parsedDates && typeof parsedDates === 'object' && !Array.isArray(parsedDates)) {
      const sanitized: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsedDates)) {
        if (typeof v === 'string' && v.trim()) sanitized[k] = v.trim();
      }
      setters.setDeliveredDates(sanitized);
    }
  } else if (!isSupabaseMode) {
    setters.setDeliveredDates(INITIAL_SEED_DELIVERED_DATES);
  }

  const parsedBranding = safeParseJson<Record<string, unknown>>(
    readKey(STORAGE_KEYS.ORGANIZATION_BRANDING),
    'organization branding'
  );
  if (parsedBranding && typeof parsedBranding === 'object' && !Array.isArray(parsedBranding)) {
    setters.setOrganizationBranding({
      associationName:
        typeof parsedBranding.associationName === 'string'
          ? parsedBranding.associationName
          : DEFAULT_ORGANIZATION_BRANDING.associationName,
      registrationNumber:
        typeof parsedBranding.registrationNumber === 'string'
          ? parsedBranding.registrationNumber
          : DEFAULT_ORGANIZATION_BRANDING.registrationNumber,
      governorateOrBranch:
        typeof parsedBranding.governorateOrBranch === 'string'
          ? parsedBranding.governorateOrBranch
          : DEFAULT_ORGANIZATION_BRANDING.governorateOrBranch,
    });
  }

  return hasAnySavedKey;
}
