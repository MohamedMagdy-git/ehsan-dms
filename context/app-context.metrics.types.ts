import type { AllocationCycleType, ExceptionalDistributionMode } from '@/types';

export interface AppContextMetrics {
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
  totalAvailableLiquidity: number;
  pledgedDonationsTotal: number;
  approvedAssistanceTotal: number;
  approvedCyclesCount: number;
  approvedCyclesDisbursedTotal: number;
  disbursedAssistanceTotal: number;
  totalDisbursedOrAllocated: number;
  netTreasuryBalance: number;
  treasuryStatus: 'surplus' | 'deficit';
  totalFamiliesNeedGap: number;
  isAllocationApproved: boolean;
}

export interface AllocationBatchOptions {
  batchTitle?: string;
  cycleType?: AllocationCycleType;
  periodDate?: string;
  executionDate?: string;
  coverageMonths?: number;
  strategy?: 'priority_first' | 'proportional';
  exceptionalDistributionMode?: ExceptionalDistributionMode;
  flatAmountPerCase?: number;
}

export interface AllocationCreatePayload {
  batchTitle: string;
  cycleType: AllocationCycleType;
  periodDate: string;
  totalBudget: number;
  coverageMonths?: number;
  allocationStrategy?: 'priority_first' | 'proportional';
  exceptionalDistributionMode?: ExceptionalDistributionMode;
  flatAmountPerCase?: number;
}

export interface AllocationBatchUpdatePayload {
  batchTitle?: string;
  cycleType?: AllocationCycleType;
  periodDate?: string;
  executionDate?: string;
  coverageMonths?: number;
  allocationStrategy?: 'priority_first' | 'proportional';
  exceptionalDistributionMode?: ExceptionalDistributionMode;
  flatAmountPerCase?: number;
  totalBudget?: number;
  preserveManualEdits?: boolean;
}
