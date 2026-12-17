import {
  BeneficiaryCase,
  Donation,
  FieldVisit,
  CaseResearchReport,
  MonthlyAllocation,
  AllocationItem,
  AllocationCycleType,
  ExceptionalDistributionMode,
  ScoringRulesConfig,
  AuditLog,
  AppUserRole,
  UserSessionProfile,
  CaseStatus,
  MockAttachment,
  ChronicDiseaseConfig,
  NeedReasonConfig,
  ReferralSourceConfig,
  OptionOrigin,
  CaseNote,
  CaseNoteCategory,
  CaseStudyReport,
  CustodyDeliveryItem,
  ResearcherProfile,
  OrganizationBrandingInfo,
} from '@/types';
import type { IntakeOptionActionResult } from '@/context/slices/use-intake-options-actions';
import type {
  AppContextMetrics,
  AllocationBatchOptions,
  AllocationCreatePayload,
  AllocationBatchUpdatePayload,
} from '@/context/app-context.metrics.types';

export type CaseDetailsTab =
  | 'profile'
  | 'survey_qa'
  | 'members'
  | 'health'
  | 'financials'
  | 'documents'
  | 'checklist'
  | 'visits'
  | 'notes';

export type ResearchTargetTab = 'first_visit' | 'revision' | 'overdue' | 'all';

export interface AppContextType {
  // Navigation & State
  activeSection: string;
  setActiveSection: (sec: string) => void;
  reportsTargetPeriod: string | null;
  setReportsTargetPeriod: (period: string | null) => void;
  casesTargetFilter: string | null;
  setCasesTargetFilter: (filter: string | null) => void;
  researchTargetTab: ResearchTargetTab | null;
  setResearchTargetTab: (tab: ResearchTargetTab | null) => void;
  selectedCaseId: string | null;
  setSelectedCaseId: (id: string | null) => void;
  selectedCaseTab: CaseDetailsTab;
  setSelectedCaseTab: (tab: CaseDetailsTab) => void;
  openCaseDetails: (caseId: string, defaultTab?: CaseDetailsTab) => void;
  currentUserRole: AppUserRole;
  setCurrentUserRole: (role: AppUserRole) => void;
  currentSessionProfile: UserSessionProfile;
  allSessionProfiles: Record<AppUserRole, UserSessionProfile>;
  activeDonorId: string;
  setActiveDonorId: (id: string) => void;
  currentPeriod: string;
  setCurrentPeriod: (period: string) => void;

  // Editing Case modal target
  editingCase: BeneficiaryCase | null;
  setEditingCase: (c: BeneficiaryCase | null) => void;
  isHydrated: boolean;
  isSupabaseHydrated: boolean;
  refreshFromSupabase?: () => Promise<boolean>;

  // Permissions
  permissions: {
    canApproveBudget: boolean;
    canEditAllocation: boolean;
    canManageCases: boolean;
    canConfigureSettings: boolean;
    canViewBeneficiaryPII: boolean;
    canViewFinancialTreasury: boolean;
  };

  // Data
  cases: BeneficiaryCase[];
  donations: Donation[];
  visits: FieldVisit[];
  researchReports: CaseResearchReport[];
  allocations: Record<string, MonthlyAllocation>;
  scoringConfig: ScoringRulesConfig;
  auditLogs: AuditLog[];
  chronicDiseases: ChronicDiseaseConfig[];
  needReasons: NeedReasonConfig[];
  referralSources: ReferralSourceConfig[];
  deliveredCustodyIds: string[];
  deliveredDates: Record<string, string>;
  getDeliveredDate: (caseId: string, period?: string, custodyItemId?: string) => string | undefined;
  caseNotes: CaseNote[];
  researchers: string[];
  researcherProfiles: ResearcherProfile[];
  organizationBranding: OrganizationBrandingInfo;
  updateOrganizationBranding: (updates: Partial<OrganizationBrandingInfo>) => void;

  // New Modal triggers for universal access
  isNewCaseModalOpen: boolean;
  setIsNewCaseModalOpen: (open: boolean) => void;
  newCaseDefaultResearcher: string | null;
  setNewCaseDefaultResearcher: (name: string | null) => void;
  openNewCaseModal: (defaultResearcher?: string) => void;
  isNewDonationModalOpen: boolean;
  setIsNewDonationModalOpen: (open: boolean) => void;
  isFieldSurveyModalOpen: boolean;
  setIsFieldSurveyModalOpen: (open: boolean) => void;
  surveyTargetCaseId: string | null;
  setSurveyTargetCaseId: (id: string | null) => void;
  openFieldSurvey: (caseId?: string) => void;

  // Helpers & Derived
  currentAllocation: MonthlyAllocation | undefined;
  dashboardCycle: MonthlyAllocation | undefined;
  metrics: AppContextMetrics;

  // Actions
  addCase: (caseData: Omit<BeneficiaryCase, 'id' | 'code' | 'historicalAssistanceTotal' | 'isVisitOverdue'>) => { success: boolean; error?: string; caseId?: string; caseCode?: string };
  updateCase: (id: string, updates: Partial<BeneficiaryCase>) => void;
  changeCaseStatus: (id: string, status: CaseStatus, reason?: string) => void;
  approveCaseReview: (id: string, notes?: string) => void;
  returnCaseForRevision: (id: string, revisionReason: string) => void;
  rejectCaseReview: (id: string, rejectionReason: string) => void;
  approveCaseException: (id: string, approvedBy: string, reason: string) => void;
  addCaseAttachment: (caseId: string, attachment: Omit<MockAttachment, 'id'>) => void;
  addDonation: (donationData: Omit<Donation, 'id' | 'allocatedAmount' | 'remainingAmount'>) => void;
  addChronicDisease: (diseaseData: Omit<ChronicDiseaseConfig, 'id'>) => void;
  updateChronicDisease: (id: string, updates: Partial<ChronicDiseaseConfig>) => void;
  toggleChronicDisease: (id: string) => void;
  deleteChronicDisease: (id: string) => void;
  addNeedReason: (data: { label: string; description?: string; origin?: OptionOrigin }) => IntakeOptionActionResult<NeedReasonConfig>;
  updateNeedReason: (id: string, updates: Partial<Pick<NeedReasonConfig, 'label' | 'description' | 'isActive'>>) => IntakeOptionActionResult<NeedReasonConfig>;
  toggleNeedReason: (id: string) => void;
  deleteNeedReason: (id: string) => IntakeOptionActionResult<NeedReasonConfig>;
  addReferralSource: (data: { label: string; origin?: OptionOrigin }) => IntakeOptionActionResult<ReferralSourceConfig>;
  updateReferralSource: (id: string, updates: Partial<Pick<ReferralSourceConfig, 'label' | 'isActive'>>) => IntakeOptionActionResult<ReferralSourceConfig>;
  toggleReferralSource: (id: string) => void;
  deleteReferralSource: (id: string) => IntakeOptionActionResult<ReferralSourceConfig>;
  addVisit: (visitData: Omit<FieldVisit, 'id'>) => void;
  reassignResearcher: (caseId: string, newResearcher: string, reason?: string) => void;
  generateOrRefreshAllocation: (
    period: string,
    customBudget?: number,
    overrideConfig?: ScoringRulesConfig,
    overrideCases?: BeneficiaryCase[],
    batchOptions?: AllocationBatchOptions
  ) => MonthlyAllocation;
  createAllocationCycle: (data: AllocationCreatePayload) => MonthlyAllocation;
  syncDraftAllocations: (period?: string) => void;
  updateAllocationBatchConfig: (period: string, updates: AllocationBatchUpdatePayload) => void;
  updateAllocationItem: (period: string, itemId: string, updates: Partial<AllocationItem>) => void;
  updateAllocationItemDeliveryNote: (
    period: string,
    itemId: string,
    deliveryNote: string | undefined
  ) => void;
  toggleExcludeItem: (period: string, itemId: string, isExcluded: boolean, reason?: string) => void;
  addDirectDeductionItem: (
    period: string,
    payload: {
      caseId: string;
      itemNature: 'one_time_emergency' | 'manual_exception';
      amount: number;
      deductionReason: string;
    }
  ) => { success: boolean; error?: string };
  removeDirectDeductionItem: (period: string, itemId: string) => void;
  approveAllocation: (
    period: string,
    approvedBy: string,
    generalApprovalNote?: string
  ) => { success: boolean; error?: string };
  unlockAllocation: (period: string, unlockedBy: string, reason: string) => void;
  confirmCustodyItemDelivered: (item: CustodyDeliveryItem, deliveredDate?: string) => void;
  revertCustodyItemDelivery: (item: CustodyDeliveryItem) => void;
  updateScoringConfig: (config: Partial<ScoringRulesConfig>) => void;
  addAuditLog: (action: string, details: string) => void;
  resetToSeedData: () => void;
  addCaseNote: (noteData: {
    caseId: string;
    content: string;
    isPrivate: boolean;
    category?: CaseNoteCategory;
    authorName?: string;
    authorRole?: string;
  }) => CaseNote;
  deleteCaseNote: (noteId: string) => void;
  addCustomResearcher: (name: string) => string;
  addResearcher: (
    data: {
      name: string;
      roleTitle: string;
      phone: string;
      email?: string;
      assignedDistricts: string[];
      bio?: string;
      status?: 'active' | 'inactive';
      loginPassword?: string;
      passwordHash?: string;
      passwordUpdatedAt?: string;
    }
  ) => Promise<{ success: boolean; researcher?: ResearcherProfile; error?: string }>;
  updateResearcher: (
    id: string,
    updates: Partial<
      Pick<
        ResearcherProfile,
        | 'name'
        | 'roleTitle'
        | 'phone'
        | 'email'
        | 'assignedDistricts'
        | 'bio'
        | 'status'
        | 'loginPassword'
        | 'passwordHash'
        | 'passwordUpdatedAt'
      >
    >,
    options?: { skipAdminApi?: boolean }
  ) => Promise<{ success: boolean; researcher?: ResearcherProfile; error?: string }>;
  toggleResearcherStatus: (
    id: string
  ) => Promise<{ success: boolean; researcher?: ResearcherProfile; error?: string }>;
  submitCaseStudyReport: (report: CaseStudyReport) => void;

  // PWA Offline Sync Engine
  isSyncing: boolean;
  syncSuccessMessage: string | null;
  setSyncSuccessMessage: (msg: string | null) => void;
  triggerSync: () => Promise<void>;
}
