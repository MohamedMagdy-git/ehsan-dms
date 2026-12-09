import type { PriorityLevel } from './case';

export type DonationChannel = 'bank_transfer' | 'instapay' | 'vodafone_cash' | 'cash_hand' | 'cheque';
export type DonationRestriction = 'unrestricted' | 'restricted_purpose' | 'restricted_case';
export type DonationPurpose = 'medical' | 'food' | 'housing_repair' | 'orphan_sponsorship' | 'general_aid';

export type ShariaCategoryColor = 'emerald' | 'purple' | 'rose' | 'teal' | 'amber' | 'cyan' | 'indigo';

export interface ShariaDonationCategory {
  id: string;
  name: string;
  description: string;
  color: ShariaCategoryColor;
  iconName?: string;
  isActive: boolean;
  isSystemDefault?: boolean;
}

export interface ChronicDiseaseConfig {
  id: string;
  name: string;
  defaultMonthlyCost: number;
  isActive: boolean;
}

export type OptionOrigin = 'system' | 'field';

export interface NeedReasonConfig {
  id: string;
  label: string;
  description?: string;
  isActive: boolean;
  origin: OptionOrigin;
}

export interface ReferralSourceConfig {
  id: string;
  label: string;
  isActive: boolean;
  origin: OptionOrigin;
}

export interface Donation {
  id: string;
  donorId: string;
  donorName: string;
  donorReference: string;
  donorPhone?: string;
  amount: number;
  receivedDate: string;
  channel: DonationChannel;
  status: 'received' | 'pledged';
  restrictionType: DonationRestriction;
  designatedPurpose?: DonationPurpose;
  shariaCategoryId?: string;
  shariaCategoryName?: string;
  designatedCaseId?: string;
  designatedCaseName?: string;
  allocatedAmount: number;
  remainingAmount: number;
  manualReceiptNo?: string;
  notes?: string;
}

export interface DeliveryProof {
  imageDataUrl: string;
  capturedAt: string;
  location?: {
    lat: number;
    lng: number;
  };
  deliveryNote?: string;
}

export type AllocationItemNature =
  | 'recurring_regular'
  | 'one_time_emergency'
  | 'manual_exception';

export interface AllocationItem {
  id: string;
  caseId: string;
  caseCode: string;
  caseName: string;
  priority: PriorityLevel;
  score: number;
  financialGap: number;
  proposedAmount: number;
  approvedAmount: number;
  fundSource: 'unrestricted_pool' | 'restricted_case' | 'restricted_purpose';
  fundSourceName: string;
  reasoning: string;
  itemNature?: AllocationItemNature;
  deductionReason?: string;
  isExcluded: boolean;
  exclusionReason?: string;
  isManuallyAdjusted: boolean;
  adjustmentReason?: string;
  isVisitOverdue?: boolean;
  overdueMonthsElapsed?: number;
  deliveryProof?: DeliveryProof;
}

export type AllocationCycleType = 'regular' | 'exceptional';
export type ExceptionalDistributionMode = 'flat_per_case' | 'split_budget';

export interface BudgetIncrementEntry {
  amountDelta: number;
  addedAt: string;
  addedBy: string;
  reason?: string;
}

export interface MonthlyAllocation {
  id: string;
  period: string;
  periodLabel: string;
  batchTitle?: string;
  cycleType?: AllocationCycleType;
  periodDate?: string;
  executionDate?: string;
  coverageMonths?: number;
  allocationStrategy?: 'priority_first' | 'proportional';
  exceptionalDistributionMode?: ExceptionalDistributionMode;
  flatAmountPerCase?: number;
  totalBudget: number;
  unrestrictedBudget: number;
  restrictedBudget: number;
  status: 'draft' | 'approved' | 'closed';
  generatedDate: string;
  approvedDate?: string;
  approvedBy?: string;
  generalApprovalNote?: string;
  budgetIncrements?: BudgetIncrementEntry[];
  sessionMinutesNumber?: string;
  sessionMinutesDate?: string;
  treasuryDeduction?: {
    approvedUnrestricted: number;
    approvedRestricted: number;
    totalDeducted: number;
    carriedOverSurplus: number;
    nextPeriod?: string;
    nextPeriodLabel?: string;
  };
  carriedOverFromPreviousPeriod?: {
    previousPeriod: string;
    previousPeriodLabel: string;
    carriedOverAmount: number;
  };
  unlockedDate?: string;
  unlockedBy?: string;
  unlockReason?: string;
  isExceptionallyUnlocked?: boolean;
  items: AllocationItem[];
  summary: {
    totalAllocated: number;
    unallocatedBalance: number;
    totalAssessedNeed: number;
    unmetNeed: number;
    totalOverdueSuspendedNeed?: number;
    overdueSuspendedCasesCount?: number;
    eligibleCasesCount: number;
    excludedCasesCount: number;
    fundedCasesCount: number;
    directDeductionsTotal?: number;
    oneTimeEmergencyTotal?: number;
    manualExceptionsTotal?: number;
    netDistributablePool?: number;
    regularAllocatedTotal?: number;
  };
}

export interface AssessmentFactorBreakdown {
  financialGapScore: number;
  medicalUrgencyScore: number;
  orphanDependentsScore: number;
  housingInsecurityScore: number;
  workCapacityPenalty: number;
  confidenceMultiplier: number;
  totalScore: number;
  explanation: string[];
}

export interface ScoringRulesConfig {
  financialGapWeight: number;
  medicalUrgencyWeight: number;
  orphanDependentsWeight: number;
  housingConditionWeight: number;
  workCapacityWeight: number;
  overdueVisitMonths: number;
  dataUpdateIntervalDays?: number;
  maxAssistanceCap: number;
  minAssistanceFloor: number;
}
