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
  ShariaDonationCategory,
  ChronicDiseaseConfig,
  CaseNote,
  CaseStudyReport,
  FastTrackDisbursementOrder,
  CustodyDeliveryItem,
  DeliveryProof,
  ResearcherProfile,
} from '@/types';

export type CaseDetailsTab = 'profile' | 'financials' | 'visits' | 'documents' | 'notes';

export interface AppContextType {
  // Navigation & State
  activeSection: string;
  setActiveSection: (sec: string) => void;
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
  shariaCategories: ShariaDonationCategory[];
  chronicDiseases: ChronicDiseaseConfig[];
  fastTrackOrders: FastTrackDisbursementOrder[];
  deliveredCustodyIds: string[];
  deliveryProofs: Record<string, DeliveryProof>;
  getDeliveryProof: (caseId: string, period?: string, custodyItemId?: string) => DeliveryProof | undefined;
  caseNotes: CaseNote[];
  researchers: string[];
  researcherProfiles: ResearcherProfile[];

  // New Modal triggers for universal access
  isNewCaseModalOpen: boolean;
  setIsNewCaseModalOpen: (open: boolean) => void;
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
  metrics: {
    totalCases: number;
    eligibleCases: number;
    activeEligibleStandardCases: number;
    approvedExceptionCases: number;
    fundedCasesCount: number;
    underInvestigationCases: number;
    temporarilyExcludedCases: number;
    closedCases: number;
    excludedOrClosedCases: number;
    urgentReviewCases: number;
    overdueVisitsCases: number;
    incompleteDocsCases: number;
    receivedDonationsTotal: number;
    unrestrictedDonationsBalance: number;
    restrictedDonationsBalance: number;
    restrictedPurposeBalance: number;
    restrictedCaseBalance: number;
    restrictedPurposeInbound: number;
    restrictedCaseInbound: number;
    restrictedDisbursedTotal: number;
    totalAvailableLiquidity: number;
    pledgedDonationsTotal: number;
    approvedAssistanceTotal: number;
    approvedCyclesCount: number;
    approvedCyclesDisbursedTotal: number;
    fastTrackDeliveredTotal: number;
    fastTrackPendingTotal: number;
    activeFastTrackTotal: number;
    disbursedAssistanceTotal: number;
    unrestrictedAvailableBalance: number;
    totalDisbursedOrAllocated: number;
    netTreasuryBalance: number;
    treasuryStatus: 'surplus' | 'deficit';
    totalFamiliesNeedGap: number;
    isAllocationApproved: boolean;
  };

  // Actions
  addCase: (caseData: Omit<BeneficiaryCase, 'id' | 'code' | 'historicalAssistanceTotal' | 'isVisitOverdue'>) => { success: boolean; error?: string; caseId?: string };
  updateCase: (id: string, updates: Partial<BeneficiaryCase>) => void;
  changeCaseStatus: (id: string, status: CaseStatus, reason?: string) => void;
  approveCaseReview: (id: string, notes?: string) => void;
  returnCaseForRevision: (id: string, revisionReason: string) => void;
  rejectCaseReview: (id: string, rejectionReason: string) => void;
  approveCaseException: (id: string, approvedBy: string, reason: string) => void;
  addCaseAttachment: (caseId: string, attachment: Omit<MockAttachment, 'id'>) => void;
  addDonation: (donationData: Omit<Donation, 'id' | 'allocatedAmount' | 'remainingAmount'>) => void;
  addShariaCategory: (categoryData: Omit<ShariaDonationCategory, 'id'>) => void;
  updateShariaCategory: (id: string, updates: Partial<ShariaDonationCategory>) => void;
  toggleShariaCategory: (id: string) => void;
  addChronicDisease: (diseaseData: Omit<ChronicDiseaseConfig, 'id'>) => void;
  updateChronicDisease: (id: string, updates: Partial<ChronicDiseaseConfig>) => void;
  toggleChronicDisease: (id: string) => void;
  deleteChronicDisease: (id: string) => void;
  addVisit: (visitData: Omit<FieldVisit, 'id'>) => void;
  reassignResearcher: (caseId: string, newResearcher: string, reason?: string) => void;
  generateOrRefreshAllocation: (
    period: string,
    customBudget?: number,
    overrideConfig?: ScoringRulesConfig,
    overrideCases?: BeneficiaryCase[],
    batchOptions?: {
      batchTitle?: string;
      cycleType?: AllocationCycleType;
      periodDate?: string;
      executionDate?: string;
      coverageMonths?: number;
      strategy?: 'priority_first' | 'proportional';
      exceptionalDistributionMode?: ExceptionalDistributionMode;
      flatAmountPerCase?: number;
    }
  ) => MonthlyAllocation;
  createAllocationCycle: (data: {
    batchTitle: string;
    cycleType: AllocationCycleType;
    periodDate: string;
    totalBudget: number;
    coverageMonths?: number;
    allocationStrategy?: 'priority_first' | 'proportional';
    exceptionalDistributionMode?: ExceptionalDistributionMode;
    flatAmountPerCase?: number;
  }) => MonthlyAllocation;
  syncDraftAllocations: (period?: string) => void;
  updateAllocationBatchConfig: (
    period: string,
    updates: {
      batchTitle?: string;
      cycleType?: AllocationCycleType;
      periodDate?: string;
      executionDate?: string;
      coverageMonths?: number;
      allocationStrategy?: 'priority_first' | 'proportional';
      exceptionalDistributionMode?: ExceptionalDistributionMode;
      flatAmountPerCase?: number;
      totalBudget?: number;
    }
  ) => void;
  updateAllocationItem: (period: string, itemId: string, updates: Partial<AllocationItem>) => void;
  toggleExcludeItem: (period: string, itemId: string, isExcluded: boolean, reason?: string) => void;
  approveAllocation: (period: string, approvedBy: string) => void;
  unlockAllocation: (period: string, unlockedBy: string, reason: string) => void;
  issueFastTrackDisbursement: (data: {
    caseId: string;
    shariaCategoryId: string;
    amount: number;
    assignedResearcher: string;
    dueDeadlineDate: string;
    purposeNote: string;
    issuedBy?: string;
  }) => { success: boolean; error?: string; order?: FastTrackDisbursementOrder };
  markFastTrackOrderDelivered: (
    orderId: string,
    deliveryData?: {
      deliveryReceiptNo?: string;
      deliveryMethod?: string;
      deliveryNotes?: string;
    }
  ) => void;
  confirmCustodyItemDelivered: (item: CustodyDeliveryItem, proof?: DeliveryProof) => void;
  fastTrackTriggerData: {
    caseId: string;
    suggestedAmount?: number;
    donorName?: string;
    donationNote?: string;
  } | null;
  setFastTrackTriggerData: (
    data: {
      caseId: string;
      suggestedAmount?: number;
      donorName?: string;
      donationNote?: string;
    } | null
  ) => void;
  cancelFastTrackOrder: (orderId: string, reason?: string) => void;
  getRestrictedFundBalances: () => Record<string, { inbound: number; disbursed: number; available: number }>;
  updateScoringConfig: (config: Partial<ScoringRulesConfig>) => void;
  addAuditLog: (action: string, details: string) => void;
  resetToSeedData: () => void;
  addCaseNote: (noteData: {
    caseId: string;
    content: string;
    isPrivate: boolean;
    category?: 'general' | 'followup' | 'warning' | 'urgent';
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
    }
  ) => ResearcherProfile;
  updateResearcher: (
    id: string,
    updates: Partial<
      Pick<
        ResearcherProfile,
        'name' | 'roleTitle' | 'phone' | 'email' | 'assignedDistricts' | 'bio' | 'status'
      >
    >
  ) => void;
  toggleResearcherStatus: (id: string) => void;
  submitCaseStudyReport: (report: CaseStudyReport) => void;

  // PWA Offline Sync Engine
  isSyncing: boolean;
  syncSuccessMessage: string | null;
  setSyncSuccessMessage: (msg: string | null) => void;
  triggerSync: () => Promise<void>;
}
