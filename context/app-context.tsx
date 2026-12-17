'use client';

import React, { createContext, useContext, useState, useMemo, useCallback } from 'react';
import type {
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
import { isSupabaseConfigured } from '@/lib/supabase/config';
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
import { useDeliveryCrossTabSync } from '@/context/use-delivery-cross-tab-sync';
import { useDashboardSelectors } from '@/context/slices/use-dashboard-selectors';
import { useSettingsActions } from '@/context/slices/use-settings-actions';
import { useResearchTeamActions } from '@/context/slices/use-research-team-actions';
import { useAllocationActions } from '@/context/slices/use-allocation-actions';
import { useTreasuryCustodyActions } from '@/context/slices/use-treasury-custody-actions';
import { useCasesActions } from '@/context/slices/use-cases-actions';
import { useOfflineSync } from '@/context/slices/use-offline-sync';
import { useAppReset } from '@/context/slices/use-app-reset';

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

const ADMIN_ACTIVE_TAB_STORAGE_KEY = 'ehsan_admin_active_tab_v1';

const ALL_KNOWN_TABS = new Set(
  Object.values(ROLE_PROFILES).flatMap((profile) => profile.allowedTabs)
);

function readSavedActiveSection(): string {
  if (typeof window === 'undefined') return 'dashboard';
  try {
    const saved = window.sessionStorage.getItem(ADMIN_ACTIVE_TAB_STORAGE_KEY);
    if (saved && ALL_KNOWN_TABS.has(saved)) {
      return saved;
    }
  } catch {
    // Ignore sessionStorage access restrictions
  }
  return 'dashboard';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { user: authUser, isAuthenticated, isDemoMode, switchDemoUser } = useAuth();
  const isSupabaseMode = isSupabaseConfigured();

  const [activeSection, setActiveSectionState] = useState<string>(readSavedActiveSection);

  const setActiveSection = useCallback((nextSection: string) => {
    setActiveSectionState(nextSection);
    if (typeof window === 'undefined') return;
    try {
      if (ALL_KNOWN_TABS.has(nextSection)) {
        window.sessionStorage.setItem(ADMIN_ACTIVE_TAB_STORAGE_KEY, nextSection);
      }
    } catch {
      // Ignore sessionStorage access restrictions
    }
  }, []);
  const [reportsTargetPeriod, setReportsTargetPeriod] = useState<string | null>(null);
  const [casesTargetFilter, setCasesTargetFilter] = useState<string | null>(null);
  const [researchTargetTab, setResearchTargetTab] = useState<ResearchTargetTab | null>(null);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [selectedCaseTab, setSelectedCaseTab] = useState<CaseDetailsTab>('profile');
  const [editingCase, setEditingCase] = useState<BeneficiaryCase | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<AppUserRole>('admin');
  const effectiveUserRole: AppUserRole =
    authUser.role === 'researcher' ? 'researcher' : currentUserRole;
  const [activeDonorId, setActiveDonorId] = useState<string>('donor-ahmed-hossam');
  const [currentPeriod, setCurrentPeriod] = useState<string>('2026-11');
  const [isNewCaseModalOpen, setIsNewCaseModalOpenState] = useState<boolean>(false);
  const [newCaseDefaultResearcher, setNewCaseDefaultResearcher] = useState<string | null>(null);
  const [isNewDonationModalOpen, setIsNewDonationModalOpen] = useState<boolean>(false);
  const [isFieldSurveyModalOpen, setIsFieldSurveyModalOpen] = useState<boolean>(false);
  const [surveyTargetCaseId, setSurveyTargetCaseId] = useState<string | null>(null);

  const setIsNewCaseModalOpen = useCallback((open: boolean) => {
    setIsNewCaseModalOpenState(open);
    if (!open) {
      setNewCaseDefaultResearcher(null);
    }
  }, []);

  const openNewCaseModal = useCallback((defaultResearcher?: string) => {
    const cleanName = defaultResearcher?.trim() || null;
    setNewCaseDefaultResearcher(cleanName);
    setIsNewCaseModalOpenState(true);
  }, []);

  const openCaseDetails = useCallback((caseId: string, defaultTab: CaseDetailsTab = 'profile') => {
    setSelectedCaseTab(defaultTab);
    setSelectedCaseId(caseId);
  }, []);

  const openFieldSurvey = useCallback((caseId?: string) => {
    setSurveyTargetCaseId(caseId || null);
    setIsFieldSurveyModalOpen(true);
  }, []);

  const initialNormalizedCases = useMemo(
    () =>
      isSupabaseMode
        ? []
        : INITIAL_CASES.map((c) => normalizeCaseWithLifecycle(c, DEFAULT_SCORING_CONFIG)),
    [isSupabaseMode]
  );
  const initialFinancialSeed = useMemo(
    () =>
      isSupabaseMode
        ? { seededDonations: [] as Donation[], seededAllocations: {} as Record<string, MonthlyAllocation> }
        : buildUnifiedSeedFinancials(initialNormalizedCases, DEFAULT_SCORING_CONFIG),
    [initialNormalizedCases, isSupabaseMode]
  );

  const [cases, setCases] = useState<BeneficiaryCase[]>(() => initialNormalizedCases);
  const [donations, setDonations] = useState<Donation[]>(() => initialFinancialSeed.seededDonations);
  const [visits, setVisits] = useState<FieldVisit[]>(() =>
    isSupabaseMode ? [] : INITIAL_VISITS.map(normalizeVisitResearcher)
  );
  const [researchReports, setResearchReports] = useState<CaseResearchReport[]>(() =>
    isSupabaseMode ? [] : INITIAL_RESEARCH_REPORTS.map(normalizeReportResearcher)
  );
  const [scoringConfig, setScoringConfig] = useState<ScoringRulesConfig>(DEFAULT_SCORING_CONFIG);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() =>
    isSupabaseMode ? [] : INITIAL_AUDIT_LOGS
  );
  const [chronicDiseases, setChronicDiseases] = useState<ChronicDiseaseConfig[]>(
    DEFAULT_CHRONIC_DISEASES
  );
  const [needReasons, setNeedReasons] = useState<NeedReasonConfig[]>(DEFAULT_NEED_REASON_CONFIGS);
  const [referralSources, setReferralSources] = useState<ReferralSourceConfig[]>(
    DEFAULT_REFERRAL_SOURCE_CONFIGS
  );
  const [deliveredCustodyIds, setDeliveredCustodyIds] = useState<string[]>(() =>
    isSupabaseMode ? [] : INITIAL_SEED_DELIVERED_CUSTODY_IDS
  );
  const [deliveredDates, setDeliveredDates] = useState<Record<string, string>>(() =>
    isSupabaseMode ? {} : INITIAL_SEED_DELIVERED_DATES
  );
  const [caseNotes, setCaseNotes] = useState<CaseNote[]>(() =>
    isSupabaseMode ? [] : INITIAL_CASE_NOTES
  );
  const [researcherProfiles, setResearcherProfiles] = useState<ResearcherProfile[]>(() =>
    isSupabaseMode ? [] : buildInitialResearcherProfiles()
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
    (updates: Partial<OrganizationBrandingInfo>) =>
      setOrganizationBranding((prev) => ({ ...prev, ...updates })),
    []
  );
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  const { isSupabaseHydrated, refreshFromSupabase, markResearcherSyncedInSnapshot } =
    useAppPersistence({
    isAuthenticated,
    authUserId: authUser.id,
    cases, setCases, donations, setDonations, visits, setVisits,
    researchReports, setResearchReports,
    allocations, setAllocations, scoringConfig, setScoringConfig,
    auditLogs, setAuditLogs, chronicDiseases, setChronicDiseases,
    needReasons, setNeedReasons, referralSources, setReferralSources,
    caseNotes, setCaseNotes, researcherProfiles, setResearcherProfiles,
    researchers, deliveredCustodyIds, setDeliveredCustodyIds,
    deliveredDates, setDeliveredDates, organizationBranding,
    setOrganizationBranding, isHydrated, setIsHydrated,
  });

  useDeliveryCrossTabSync({
    setAllocations,
    setDeliveredCustodyIds,
    setDeliveredDates,
  });

  const resetToSeedData = useAppReset({
    currentUserRole: effectiveUserRole, activeSection, setActiveSection, setCases, setDonations,
    setVisits, setResearchReports, setScoringConfig, setAuditLogs,
    setChronicDiseases, setNeedReasons, setReferralSources,
    setDeliveredCustodyIds, setDeliveredDates, setCaseNotes,
    setResearcherProfiles, setSelectedCaseId, setEditingCase,
    setAllocations, setCurrentPeriod, setOrganizationBranding,
  });

  const addAuditLog = useCallback((action: string, details: string) => {
    if (action === 'توليد مقترح تخصيص للصرف' || action.includes('توليد مقترح تخصيص')) return;
    const normalizeDigits = (val: string) =>
      String(val || '')
        .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
        .replace(/٬/g, ',')
        .replace(/٫/g, '.');
    const profile = ROLE_PROFILES[effectiveUserRole];
    const actorLabel =
      authUser.role === 'researcher'
        ? `${authUser.name} (${authUser.badgeLabel})`
        : profile
        ? `${profile.name} (${profile.badgeLabel})`
        : 'مستخدم النظام';
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const newLog: AuditLog = {
      id: `audit-${uniqueSuffix}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      action: normalizeDigits(action),
      user: actorLabel,
      details: normalizeDigits(details),
    };
    setAuditLogs((prev) => [newLog, ...prev].slice(0, 50));
  }, [authUser.badgeLabel, authUser.name, authUser.role, effectiveUserRole]);

  const allocationActions = useAllocationActions({
    cases, setCases, donations, setDonations, allocations, setAllocations,
    scoringConfig, addAuditLog,
  });

  const casesActions = useCasesActions({
    cases, setCases, setCaseNotes, scoringConfig, currentUserRole: effectiveUserRole,
    authUser, addAuditLog, syncDraftAllocationsWithCases: allocationActions.syncDraftAllocationsWithCases,
  });

  const settingsActions = useSettingsActions({
    chronicDiseases, setChronicDiseases, needReasons, setNeedReasons,
    referralSources, setReferralSources, scoringConfig, setScoringConfig,
    cases, setCases, allocations, setAllocations, donations, currentPeriod,
    addAuditLog, syncDraftAllocationsWithCases: allocationActions.syncDraftAllocationsWithCases,
  });

  const researchTeamActions = useResearchTeamActions({
    cases, setCases, setVisits, setResearchReports, setCaseNotes,
    researcherProfiles, setResearcherProfiles, scoringConfig, authUser,
    addAuditLog, syncDraftAllocationsWithCases: allocationActions.syncDraftAllocationsWithCases,
    isDemoMode, markResearcherSyncedInSnapshot,
  });

  const offlineSync = useOfflineSync({
    updateCase: casesActions.updateCase,
    addVisit: researchTeamActions.addVisit,
    addCase: casesActions.addCase,
    submitCaseStudyReport: researchTeamActions.submitCaseStudyReport,
    addAuditLog,
  });

  const dashboardSelectors = useDashboardSelectors({
    cases, donations, allocations, currentUserRole: effectiveUserRole,
  });

  const treasuryActions = useTreasuryCustodyActions({
    donations, setDonations, allocations, setAllocations,
    setDeliveredCustodyIds, deliveredDates, setDeliveredDates,
    authUser, addAuditLog,
  });

  const handleSetCurrentUserRole = (nextRole: AppUserRole) => {
    const resolvedAuthRole = nextRole === 'researcher' ? 'researcher' : 'admin';
    switchDemoUser(resolvedAuthRole);
    setCurrentUserRole(nextRole);
    const profile = ROLE_PROFILES[nextRole] || ROLE_PROFILES.admin;
    if (profile && !profile.allowedTabs.includes(activeSection)) {
      setActiveSection(profile.defaultTab);
    }
  };

  return (
    <AppContext.Provider
      value={{
        activeSection, setActiveSection, reportsTargetPeriod, setReportsTargetPeriod,
        casesTargetFilter, setCasesTargetFilter, researchTargetTab, setResearchTargetTab,
        selectedCaseId, setSelectedCaseId, selectedCaseTab, setSelectedCaseTab,
        openCaseDetails, editingCase, setEditingCase, isNewCaseModalOpen, setIsNewCaseModalOpen,
        newCaseDefaultResearcher, setNewCaseDefaultResearcher, openNewCaseModal,
        isNewDonationModalOpen, setIsNewDonationModalOpen, isFieldSurveyModalOpen,
        setIsFieldSurveyModalOpen, surveyTargetCaseId, setSurveyTargetCaseId, openFieldSurvey,
        isHydrated, isSupabaseHydrated, refreshFromSupabase,
        currentUserRole: effectiveUserRole, setCurrentUserRole: handleSetCurrentUserRole,
        allSessionProfiles: ROLE_PROFILES, activeDonorId, setActiveDonorId,
        currentPeriod, setCurrentPeriod, cases, donations, visits, researchReports,
        allocations, scoringConfig, auditLogs, chronicDiseases, needReasons,
        referralSources, deliveredCustodyIds, deliveredDates, caseNotes, researchers,
        researcherProfiles, organizationBranding, updateOrganizationBranding,
        addAuditLog, resetToSeedData,
        ...dashboardSelectors,
        ...casesActions,
        ...settingsActions,
        ...researchTeamActions,
        ...allocationActions,
        ...treasuryActions,
        ...offlineSync,
      }}
    >
      {offlineSync.syncSuccessMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-80 bg-[#005756] text-white px-4 py-2.5 rounded-xl flex items-center gap-2.5 text-xs font-bold border border-[#004746]"
        >
          <span className="w-2 h-2 rounded-full bg-white animate-ping motion-reduce:animate-none" />
          <span>{offlineSync.syncSuccessMessage}</span>
          <button
            type="button"
            onClick={() => offlineSync.setSyncSuccessMessage(null)}
            className="mr-2 text-white/80 hover:text-white text-xs font-bold p-1 cursor-pointer"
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
