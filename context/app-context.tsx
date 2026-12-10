'use client';

import React, { createContext, useContext, useState, useMemo, useCallback } from 'react';
import {
  BeneficiaryCase,
  Donation,
  FieldVisit,
  CaseResearchReport,
  MonthlyAllocation,
  ScoringRulesConfig,
  AuditLog,
  AppUserRole,
  ChronicDiseaseConfig,
  NeedReasonConfig,
  ReferralSourceConfig,
  CaseNote,
  ResearcherProfile,
  OrganizationBrandingInfo,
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
  INITIAL_CASES,
  INITIAL_VISITS,
  INITIAL_RESEARCH_REPORTS,
  INITIAL_AUDIT_LOGS,
  DEFAULT_CHRONIC_DISEASES,
  INITIAL_CASE_NOTES,
} from '@/data/initial-mock-data';
import { DEFAULT_SCORING_CONFIG } from '@/services/scoring-engine';
import { useAuth } from '@/context/auth-context';
import {
  normalizeReportResearcher,
  normalizeVisitResearcher,
} from '@/lib/researcher-relations';
import type {
  CaseDetailsTab,
  ResearchTargetTab,
  AppContextType,
} from '@/context/app-context.types';
import {
  normalizeCaseWithLifecycle,
  ROLE_PROFILES,
  STORAGE_KEYS,
  DEFAULT_RESEARCHERS,
  DEFAULT_ORGANIZATION_BRANDING,
  buildInitialResearcherProfiles,
  buildUnifiedSeedFinancials,
} from '@/context/app-context.helpers';
import { useAppPersistence } from '@/context/use-app-persistence';
import { useDashboardSelectors } from '@/context/slices/use-dashboard-selectors';
import { useSettingsActions } from '@/context/slices/use-settings-actions';
import { useResearchTeamActions } from '@/context/slices/use-research-team-actions';
import { useAllocationActions } from '@/context/slices/use-allocation-actions';
import { useTreasuryCustodyActions } from '@/context/slices/use-treasury-custody-actions';
import { useCasesActions } from '@/context/slices/use-cases-actions';
import { useOfflineSync } from '@/context/slices/use-offline-sync';

export type { CaseDetailsTab, ResearchTargetTab, AppContextType };
export {
  normalizeCaseWithLifecycle,
  ROLE_PROFILES,
  STORAGE_KEYS,
  DEFAULT_RESEARCHERS,
  buildInitialResearcherProfiles,
  buildUnifiedSeedFinancials,
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { user: authUser, switchDemoUser } = useAuth();

  const [activeSection, setActiveSection] = useState<string>('dashboard');
  const [reportsTargetPeriod, setReportsTargetPeriod] = useState<string | null>(null);
  const [casesTargetFilter, setCasesTargetFilter] = useState<string | null>(null);
  const [researchTargetTab, setResearchTargetTab] = useState<ResearchTargetTab | null>(null);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [selectedCaseTab, setSelectedCaseTab] = useState<CaseDetailsTab>('profile');
  const [editingCase, setEditingCase] = useState<BeneficiaryCase | null>(null);

  const openCaseDetails = useCallback((caseId: string, defaultTab: CaseDetailsTab = 'profile') => {
    setSelectedCaseTab(defaultTab);
    setSelectedCaseId(caseId);
  }, []);
  const [currentUserRole, setCurrentUserRole] = useState<AppUserRole>('admin');

  const [activeDonorId, setActiveDonorId] = useState<string>('donor-ahmed-hossam');
  const [currentPeriod, setCurrentPeriod] = useState<string>('2026-11');
  const [isNewCaseModalOpen, setIsNewCaseModalOpen] = useState<boolean>(false);
  const [isNewDonationModalOpen, setIsNewDonationModalOpen] = useState<boolean>(false);
  const [isFieldSurveyModalOpen, setIsFieldSurveyModalOpen] = useState<boolean>(false);
  const [surveyTargetCaseId, setSurveyTargetCaseId] = useState<string | null>(null);

  const openFieldSurvey = (caseId?: string) => {
    setSurveyTargetCaseId(caseId || null);
    setIsFieldSurveyModalOpen(true);
  };

  // Consistent initial state between SSR and Client (normalized with canonical status & researcherId)
  const initialNormalizedCases = useMemo(
    () => INITIAL_CASES.map((c) => normalizeCaseWithLifecycle(c, DEFAULT_SCORING_CONFIG)),
    []
  );
  const initialFinancialSeed = useMemo(
    () => buildUnifiedSeedFinancials(initialNormalizedCases, DEFAULT_SCORING_CONFIG),
    [initialNormalizedCases]
  );

  const [cases, setCases] = useState<BeneficiaryCase[]>(() => initialNormalizedCases);
  const [donations, setDonations] = useState<Donation[]>(() => initialFinancialSeed.seededDonations);
  const [visits, setVisits] = useState<FieldVisit[]>(() =>
    INITIAL_VISITS.map(normalizeVisitResearcher)
  );
  const [researchReports, setResearchReports] = useState<CaseResearchReport[]>(() =>
    INITIAL_RESEARCH_REPORTS.map(normalizeReportResearcher)
  );
  const [scoringConfig, setScoringConfig] = useState<ScoringRulesConfig>(DEFAULT_SCORING_CONFIG);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(INITIAL_AUDIT_LOGS);
  const [chronicDiseases, setChronicDiseases] = useState<ChronicDiseaseConfig[]>(DEFAULT_CHRONIC_DISEASES);
  const [needReasons, setNeedReasons] = useState<NeedReasonConfig[]>(DEFAULT_NEED_REASON_CONFIGS);
  const [referralSources, setReferralSources] = useState<ReferralSourceConfig[]>(DEFAULT_REFERRAL_SOURCE_CONFIGS);
  const [deliveredCustodyIds, setDeliveredCustodyIds] = useState<string[]>(
    () => INITIAL_SEED_DELIVERED_CUSTODY_IDS
  );
  const [deliveredDates, setDeliveredDates] = useState<Record<string, string>>(
    () => INITIAL_SEED_DELIVERED_DATES
  );
  const [caseNotes, setCaseNotes] = useState<CaseNote[]>(INITIAL_CASE_NOTES);
  const [researcherProfiles, setResearcherProfiles] = useState<ResearcherProfile[]>(() =>
    buildInitialResearcherProfiles()
  );
  const researchers = useMemo<string[]>(
    () =>
      researcherProfiles
        .filter((r) => r.status !== 'inactive')
        .map((r) => r.name.trim())
        .filter(Boolean),
    [researcherProfiles]
  );
  const [allocations, setAllocations] = useState<Record<string, MonthlyAllocation>>(
    () => initialFinancialSeed.seededAllocations
  );
  const [organizationBranding, setOrganizationBranding] = useState<OrganizationBrandingInfo>(
    DEFAULT_ORGANIZATION_BRANDING
  );
  const updateOrganizationBranding = useCallback(
    (updates: Partial<OrganizationBrandingInfo>) => {
      setOrganizationBranding((prev) => ({
        ...prev,
        ...updates,
      }));
    },
    []
  );
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  useAppPersistence({
    cases,
    setCases,
    donations,
    setDonations,
    visits,
    setVisits,
    allocations,
    setAllocations,
    scoringConfig,
    setScoringConfig,
    auditLogs,
    setAuditLogs,
    chronicDiseases,
    setChronicDiseases,
    needReasons,
    setNeedReasons,
    referralSources,
    setReferralSources,
    caseNotes,
    setCaseNotes,
    researcherProfiles,
    setResearcherProfiles,
    researchers,
    deliveredCustodyIds,
    setDeliveredCustodyIds,
    deliveredDates,
    setDeliveredDates,
    organizationBranding,
    setOrganizationBranding,
    isHydrated,
    setIsHydrated,
  });

  const resetToSeedData = () => {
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

    // نحافظ على مفتاح الدور النشط (ehsan_auth_demo_role_v1) سليماً دون كسر جلسة الدور الحالي
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.CASES);
      localStorage.removeItem(STORAGE_KEYS.DONATIONS);
      localStorage.removeItem(STORAGE_KEYS.VISITS);
      localStorage.removeItem(STORAGE_KEYS.ALLOCATIONS);
      localStorage.removeItem(STORAGE_KEYS.AUDIT);
      localStorage.removeItem(STORAGE_KEYS.SCORING);
      localStorage.removeItem(STORAGE_KEYS.CHRONIC_DISEASES);
      localStorage.removeItem(STORAGE_KEYS.NEED_REASONS);
      localStorage.removeItem(STORAGE_KEYS.REFERRAL_SOURCES);
      localStorage.removeItem(STORAGE_KEYS.CASE_NOTES);
      localStorage.removeItem(STORAGE_KEYS.RESEARCHERS);
      localStorage.removeItem(STORAGE_KEYS.RESEARCHER_PROFILES);
      localStorage.removeItem(STORAGE_KEYS.DELIVERED_CUSTODY);
      localStorage.removeItem(STORAGE_KEYS.DELIVERY_DATES);
      localStorage.removeItem('ehsan_delivery_proofs_v1');
      localStorage.removeItem(STORAGE_KEYS.ORGANIZATION_BRANDING);
    }
    setOrganizationBranding(DEFAULT_ORGANIZATION_BRANDING);

    // ضمان بقاء التبويب النشط ضمن صلاحيات الدور الحالي بعد الاستعادة
    const activeProfile = ROLE_PROFILES[currentUserRole];
    if (activeProfile && !activeProfile.allowedTabs.includes(activeSection)) {
      setActiveSection(activeProfile.defaultTab);
    }
  };

  const addAuditLog = useCallback((action: string, details: string) => {
    if (action === 'توليد مقترح تخصيص للصرف' || action.includes('توليد مقترح تخصيص')) {
      return;
    }
    const normalizeDigits = (val: string) =>
      String(val || '')
        .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
        .replace(/٬/g, ',')
        .replace(/٫/g, '.');
    const profile = ROLE_PROFILES[currentUserRole];
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const newLog: AuditLog = {
      id: `audit-${uniqueSuffix}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      action: normalizeDigits(action),
      user: profile ? `${profile.name} (${profile.badgeLabel})` : 'مستخدم النظام',
      details: normalizeDigits(details),
    };
    setAuditLogs((prev) => [newLog, ...prev].slice(0, 50));
  }, [currentUserRole]);

  const {
    syncDraftAllocationsWithCases,
    syncDraftAllocations,
    generateOrRefreshAllocation,
    createAllocationCycle,
    updateAllocationBatchConfig,
    updateAllocationItem,
    toggleExcludeItem,
    addDirectDeductionItem,
    removeDirectDeductionItem,
    approveAllocation,
    unlockAllocation,
  } = useAllocationActions({
    cases,
    setCases,
    donations,
    setDonations,
    allocations,
    setAllocations,
    scoringConfig,
    addAuditLog,
  });

  const {
    addCase,
    updateCase,
    addCaseAttachment,
    changeCaseStatus,
    approveCaseReview,
    returnCaseForRevision,
    rejectCaseReview,
    approveCaseException,
    reassignResearcher,
    addCaseNote,
    deleteCaseNote,
  } = useCasesActions({
    cases,
    setCases,
    setCaseNotes,
    scoringConfig,
    currentUserRole,
    authUser,
    addAuditLog,
    syncDraftAllocationsWithCases,
  });

  const {
    addNeedReason,
    updateNeedReason,
    toggleNeedReason,
    deleteNeedReason,
    addReferralSource,
    updateReferralSource,
    toggleReferralSource,
    deleteReferralSource,
    addChronicDisease,
    updateChronicDisease,
    toggleChronicDisease,
    deleteChronicDisease,
    updateScoringConfig,
  } = useSettingsActions({
    chronicDiseases,
    setChronicDiseases,
    needReasons,
    setNeedReasons,
    referralSources,
    setReferralSources,
    scoringConfig,
    setScoringConfig,
    cases,
    setCases,
    allocations,
    setAllocations,
    donations,
    currentPeriod,
    addAuditLog,
    syncDraftAllocationsWithCases,
  });

  const {
    addVisit,
    addResearcher,
    updateResearcher,
    toggleResearcherStatus,
    addCustomResearcher,
    submitCaseStudyReport,
  } = useResearchTeamActions({
    cases,
    setCases,
    setVisits,
    setResearchReports,
    setCaseNotes,
    researcherProfiles,
    setResearcherProfiles,
    scoringConfig,
    authUser,
    addAuditLog,
    syncDraftAllocationsWithCases,
  });

  const {
    isSyncing,
    syncSuccessMessage,
    setSyncSuccessMessage,
    triggerSync,
  } = useOfflineSync({
    updateCase,
    addVisit,
    addCase,
    addAuditLog,
  });

  const {
    dashboardCycle,
    currentAllocation,
    metrics,
    permissions,
    currentSessionProfile,
  } = useDashboardSelectors({
    cases,
    donations,
    allocations,
    currentUserRole,
  });

  const handleSetCurrentUserRole = (_role: AppUserRole) => {
    switchDemoUser('admin');
    setCurrentUserRole('admin');
    const profile = ROLE_PROFILES.admin;
    if (profile && !profile.allowedTabs.includes(activeSection)) {
      setActiveSection(profile.defaultTab);
    }
  };

  const {
    addDonation,
    getDeliveredDate,
    confirmCustodyItemDelivered,
    revertCustodyItemDelivery,
  } = useTreasuryCustodyActions({
    donations,
    setDonations,
    allocations,
    setAllocations,
    setDeliveredCustodyIds,
    deliveredDates,
    setDeliveredDates,
    authUser,
    addAuditLog,
  });

  return (
    <AppContext.Provider
      value={{
        activeSection,
        setActiveSection,
        reportsTargetPeriod,
        setReportsTargetPeriod,
        casesTargetFilter,
        setCasesTargetFilter,
        researchTargetTab,
        setResearchTargetTab,
        selectedCaseId,
        setSelectedCaseId,
        selectedCaseTab,
        setSelectedCaseTab,
        openCaseDetails,
        editingCase,
        setEditingCase,
        isNewCaseModalOpen,
        setIsNewCaseModalOpen,
        isNewDonationModalOpen,
        setIsNewDonationModalOpen,
        isFieldSurveyModalOpen,
        setIsFieldSurveyModalOpen,
        surveyTargetCaseId,
        setSurveyTargetCaseId,
        openFieldSurvey,
        isHydrated,
        currentUserRole,
        setCurrentUserRole: handleSetCurrentUserRole,
        currentSessionProfile,
        allSessionProfiles: ROLE_PROFILES,
        activeDonorId,
        setActiveDonorId,
        currentPeriod,
        setCurrentPeriod,
        permissions,
        cases,
        donations,
        visits,
        researchReports,
        allocations,
        scoringConfig,
        auditLogs,
        currentAllocation,
        dashboardCycle,
        metrics,
        chronicDiseases,
        needReasons,
        referralSources,
        deliveredCustodyIds,
        deliveredDates,
        getDeliveredDate,
        caseNotes,
        researchers,
        researcherProfiles,
        organizationBranding,
        updateOrganizationBranding,
        addCaseNote,
        deleteCaseNote,
        addCustomResearcher,
        addResearcher,
        updateResearcher,
        toggleResearcherStatus,
        submitCaseStudyReport,
        addCase,
        updateCase,
        changeCaseStatus,
        approveCaseReview,
        returnCaseForRevision,
        rejectCaseReview,
        approveCaseException,
        addCaseAttachment,
        addDonation,
        addChronicDisease,
        updateChronicDisease,
        toggleChronicDisease,
        deleteChronicDisease,
        addNeedReason,
        updateNeedReason,
        toggleNeedReason,
        deleteNeedReason,
        addReferralSource,
        updateReferralSource,
        toggleReferralSource,
        deleteReferralSource,
        addVisit,
        reassignResearcher,
        generateOrRefreshAllocation,
        createAllocationCycle,
        syncDraftAllocations,
        updateAllocationBatchConfig,
        updateAllocationItem,
        toggleExcludeItem,
        addDirectDeductionItem,
        removeDirectDeductionItem,
        approveAllocation,
        unlockAllocation,
        confirmCustodyItemDelivered,
        revertCustodyItemDelivery,
        updateScoringConfig,
        addAuditLog,
        resetToSeedData,
        isSyncing,
        syncSuccessMessage,
        setSyncSuccessMessage,
        triggerSync,
      }}
    >
      {syncSuccessMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-80 bg-emerald-800 text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2.5 text-xs font-bold animate-in fade-in slide-in-from-top-4 border border-emerald-600"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>{syncSuccessMessage}</span>
          <button
            type="button"
            onClick={() => setSyncSuccessMessage(null)}
            className="mr-2 text-emerald-200 hover:text-white text-xs font-bold p-1 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
