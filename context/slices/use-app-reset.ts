import { useCallback } from 'react';
import type {
  AppUserRole,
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
import {
  INITIAL_SEED_DELIVERED_CUSTODY_IDS,
  INITIAL_SEED_DELIVERED_DATES,
} from '@/lib/delivery-proof-helpers';
import {
  DEFAULT_CHRONIC_DISEASES,
  INITIAL_AUDIT_LOGS,
  INITIAL_CASES,
  INITIAL_CASE_NOTES,
  INITIAL_RESEARCH_REPORTS,
  INITIAL_VISITS,
} from '@/data/initial-mock-data';
import { DEFAULT_SCORING_CONFIG } from '@/services/scoring-engine';
import {
  normalizeReportResearcher,
  normalizeVisitResearcher,
} from '@/lib/researcher-relations';
import {
  DEFAULT_ORGANIZATION_BRANDING,
  ROLE_PROFILES,
  STORAGE_KEYS,
  buildInitialResearcherProfiles,
  buildUnifiedSeedFinancials,
  normalizeCaseWithLifecycle,
} from '@/context/app-context.helpers';

export interface UseAppResetParams {
  currentUserRole: AppUserRole;
  activeSection: string;
  setActiveSection: (s: string) => void;
  setCases: (v: BeneficiaryCase[]) => void;
  setDonations: (v: Donation[]) => void;
  setVisits: (v: FieldVisit[]) => void;
  setResearchReports: (v: CaseResearchReport[]) => void;
  setScoringConfig: (v: ScoringRulesConfig) => void;
  setAuditLogs: (v: AuditLog[]) => void;
  setChronicDiseases: (v: ChronicDiseaseConfig[]) => void;
  setNeedReasons: (v: NeedReasonConfig[]) => void;
  setReferralSources: (v: ReferralSourceConfig[]) => void;
  setDeliveredCustodyIds: (v: string[]) => void;
  setDeliveredDates: (v: Record<string, string>) => void;
  setCaseNotes: (v: CaseNote[]) => void;
  setResearcherProfiles: (v: ResearcherProfile[]) => void;
  setSelectedCaseId: (v: string | null) => void;
  setEditingCase: (v: BeneficiaryCase | null) => void;
  setAllocations: (v: Record<string, MonthlyAllocation>) => void;
  setCurrentPeriod: (v: string) => void;
  setOrganizationBranding: (v: OrganizationBrandingInfo) => void;
}

export function useAppReset(params: UseAppResetParams) {
  const {
    currentUserRole,
    activeSection,
    setActiveSection,
    setCases,
    setDonations,
    setVisits,
    setResearchReports,
    setScoringConfig,
    setAuditLogs,
    setChronicDiseases,
    setNeedReasons,
    setReferralSources,
    setDeliveredCustodyIds,
    setDeliveredDates,
    setCaseNotes,
    setResearcherProfiles,
    setSelectedCaseId,
    setEditingCase,
    setAllocations,
    setCurrentPeriod,
    setOrganizationBranding,
  } = params;

  return useCallback(() => {
    const seededCases = INITIAL_CASES.map((c) =>
      normalizeCaseWithLifecycle(c, DEFAULT_SCORING_CONFIG)
    );
    const { seededDonations, seededAllocations } = buildUnifiedSeedFinancials(
      seededCases,
      DEFAULT_SCORING_CONFIG
    );

    setCases(seededCases);
    setDonations(seededDonations);
    setVisits(INITIAL_VISITS.map(normalizeVisitResearcher));
    setResearchReports(INITIAL_RESEARCH_REPORTS.map(normalizeReportResearcher));
    setScoringConfig(DEFAULT_SCORING_CONFIG);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setChronicDiseases(DEFAULT_CHRONIC_DISEASES);
    setNeedReasons(DEFAULT_NEED_REASON_CONFIGS);
    setReferralSources(DEFAULT_REFERRAL_SOURCE_CONFIGS);
    setDeliveredCustodyIds(INITIAL_SEED_DELIVERED_CUSTODY_IDS);
    setDeliveredDates(INITIAL_SEED_DELIVERED_DATES);
    setCaseNotes(INITIAL_CASE_NOTES);
    setResearcherProfiles(buildInitialResearcherProfiles());
    setSelectedCaseId(null);
    setEditingCase(null);
    setAllocations(seededAllocations);
    setCurrentPeriod('2026-11');
    setOrganizationBranding(DEFAULT_ORGANIZATION_BRANDING);

    if (typeof window !== 'undefined') {
      Object.values(STORAGE_KEYS).forEach((key) => window.localStorage.removeItem(key));
      window.localStorage.removeItem('ehsan_delivery_proofs_v1');
    }

    const activeProfile = ROLE_PROFILES[currentUserRole];
    if (activeProfile && !activeProfile.allowedTabs.includes(activeSection)) {
      setActiveSection(activeProfile.defaultTab);
    }
  }, [
    currentUserRole,
    activeSection,
    setActiveSection,
    setCases,
    setDonations,
    setVisits,
    setResearchReports,
    setScoringConfig,
    setAuditLogs,
    setChronicDiseases,
    setNeedReasons,
    setReferralSources,
    setDeliveredCustodyIds,
    setDeliveredDates,
    setCaseNotes,
    setResearcherProfiles,
    setSelectedCaseId,
    setEditingCase,
    setAllocations,
    setCurrentPeriod,
    setOrganizationBranding,
  ]);
}
