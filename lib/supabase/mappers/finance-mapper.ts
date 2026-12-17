import type {
  AllocationCycleType,
  AllocationItem,
  AllocationItemNature,
  BudgetIncrementEntry,
  Donation,
  DonationChannel,
  DonationRestriction,
  ExceptionalDistributionMode,
  MonthlyAllocation,
  PriorityLevel,
} from '@/types';
import {
  type NumericLike,
  toBoolean,
  toNullableNumber,
  toNullableString,
  toNumber,
  toOptionalNumber,
  toOptionalString,
} from './shared';

export interface DonationRow {
  id: string;
  donor_id: string;
  donor_name: string;
  donor_reference: string;
  donor_phone: string | null;
  amount: NumericLike;
  received_date: string;
  channel: DonationChannel;
  status: Donation['status'];
  restriction_type: DonationRestriction;
  allocated_amount: NumericLike;
  remaining_amount: NumericLike;
  manual_receipt_no: string | null;
  notes: string | null;
}

export interface AllocationItemRow {
  id: string;
  allocation_id: string;
  case_id: string;
  case_code: string;
  case_name: string;
  priority: PriorityLevel;
  score: NumericLike;
  financial_gap: NumericLike;
  proposed_amount: NumericLike;
  approved_amount: NumericLike;
  fund_source: AllocationItem['fundSource'];
  fund_source_name: string;
  reasoning: string;
  item_nature: AllocationItemNature | null;
  deduction_reason: string | null;
  is_excluded: boolean;
  exclusion_reason: string | null;
  is_manually_adjusted: boolean;
  adjustment_reason: string | null;
  is_visit_overdue: boolean | null;
  overdue_months_elapsed: NumericLike;
  delivered_date: string | null;
  delivery_note: string | null;
}

export interface MonthlyAllocationRow {
  id: string;
  period: string;
  period_label: string;
  batch_title: string | null;
  cycle_type: AllocationCycleType | null;
  period_date: string | null;
  execution_date: string | null;
  coverage_months: NumericLike;
  allocation_strategy: MonthlyAllocation['allocationStrategy'] | null;
  exceptional_distribution_mode: ExceptionalDistributionMode | null;
  flat_amount_per_case: NumericLike;
  total_budget: NumericLike;
  unrestricted_budget: NumericLike;
  restricted_budget: NumericLike;
  status: MonthlyAllocation['status'];
  generated_date: string;
  approved_date: string | null;
  approved_by: string | null;
  general_approval_note: string | null;
  session_minutes_number: string | null;
  session_minutes_date: string | null;
  unlocked_date: string | null;
  unlocked_by: string | null;
  unlock_reason: string | null;
  is_exceptionally_unlocked: boolean | null;
  budget_increments: BudgetIncrementEntry[] | null;
  treasury_deduction: MonthlyAllocation['treasuryDeduction'] | null;
  carried_over_from_previous_period: MonthlyAllocation['carriedOverFromPreviousPeriod'] | null;
  summary: Partial<MonthlyAllocation['summary']> | null;
}

export function donationFromDb(row: DonationRow): Donation {
  return {
    id: row.id,
    donorId: row.donor_id,
    donorName: row.donor_name,
    donorReference: row.donor_reference,
    donorPhone: toOptionalString(row.donor_phone),
    amount: toNumber(row.amount, 0),
    receivedDate: row.received_date,
    channel: row.channel,
    status: row.status,
    restrictionType: row.restriction_type,
    allocatedAmount: toNumber(row.allocated_amount, 0),
    remainingAmount: toNumber(row.remaining_amount, 0),
    manualReceiptNo: toOptionalString(row.manual_receipt_no),
    notes: toOptionalString(row.notes),
  };
}

export function donationToDb(donation: Donation): DonationRow {
  return {
    id: donation.id,
    donor_id: donation.donorId,
    donor_name: donation.donorName,
    donor_reference: donation.donorReference,
    donor_phone: toNullableString(donation.donorPhone),
    amount: toNumber(donation.amount, 0),
    received_date: donation.receivedDate,
    channel: donation.channel,
    status: donation.status,
    restriction_type: donation.restrictionType,
    allocated_amount: toNumber(donation.allocatedAmount, 0),
    remaining_amount: toNumber(donation.remainingAmount, 0),
    manual_receipt_no: toNullableString(donation.manualReceiptNo),
    notes: toNullableString(donation.notes),
  };
}

export function allocationItemFromDb(row: AllocationItemRow): AllocationItem {
  return {
    id: row.id,
    caseId: row.case_id,
    caseCode: row.case_code,
    caseName: row.case_name,
    priority: row.priority,
    score: toNumber(row.score, 0),
    financialGap: toNumber(row.financial_gap, 0),
    proposedAmount: toNumber(row.proposed_amount, 0),
    approvedAmount: toNumber(row.approved_amount, 0),
    fundSource: row.fund_source,
    fundSourceName: row.fund_source_name,
    reasoning: row.reasoning ?? '',
    itemNature: row.item_nature ?? undefined,
    deductionReason: toOptionalString(row.deduction_reason),
    isExcluded: toBoolean(row.is_excluded, false),
    exclusionReason: toOptionalString(row.exclusion_reason),
    isManuallyAdjusted: toBoolean(row.is_manually_adjusted, false),
    adjustmentReason: toOptionalString(row.adjustment_reason),
    isVisitOverdue:
      row.is_visit_overdue === null ? undefined : toBoolean(row.is_visit_overdue, false),
    overdueMonthsElapsed: toOptionalNumber(row.overdue_months_elapsed),
    deliveredDate: toOptionalString(row.delivered_date),
    deliveryNote: toOptionalString(row.delivery_note),
  };
}

export function allocationItemToDb(
  item: AllocationItem,
  allocationId: string
): AllocationItemRow {
  return {
    id: item.id,
    allocation_id: allocationId,
    case_id: item.caseId,
    case_code: item.caseCode,
    case_name: item.caseName,
    priority: item.priority,
    score: toNumber(item.score, 0),
    financial_gap: toNumber(item.financialGap, 0),
    proposed_amount: toNumber(item.proposedAmount, 0),
    approved_amount: toNumber(item.approvedAmount, 0),
    fund_source: item.fundSource,
    fund_source_name: item.fundSourceName,
    reasoning: item.reasoning ?? '',
    item_nature: item.itemNature ?? null,
    deduction_reason: toNullableString(item.deductionReason),
    is_excluded: toBoolean(item.isExcluded, false),
    exclusion_reason: toNullableString(item.exclusionReason),
    is_manually_adjusted: toBoolean(item.isManuallyAdjusted, false),
    adjustment_reason: toNullableString(item.adjustmentReason),
    is_visit_overdue:
      item.isVisitOverdue === undefined ? null : toBoolean(item.isVisitOverdue, false),
    overdue_months_elapsed: toNullableNumber(item.overdueMonthsElapsed),
    delivered_date: toNullableString(item.deliveredDate),
    delivery_note: toNullableString(item.deliveryNote),
  };
}

function normalizeSummary(
  raw: Partial<MonthlyAllocation['summary']> | null | undefined
): MonthlyAllocation['summary'] {
  return {
    totalAllocated: toNumber(raw?.totalAllocated, 0),
    unallocatedBalance: toNumber(raw?.unallocatedBalance, 0),
    totalAssessedNeed: toNumber(raw?.totalAssessedNeed, 0),
    unmetNeed: toNumber(raw?.unmetNeed, 0),
    totalOverdueSuspendedNeed: toOptionalNumber(raw?.totalOverdueSuspendedNeed),
    overdueSuspendedCasesCount: toOptionalNumber(raw?.overdueSuspendedCasesCount),
    eligibleCasesCount: toNumber(raw?.eligibleCasesCount, 0),
    excludedCasesCount: toNumber(raw?.excludedCasesCount, 0),
    fundedCasesCount: toNumber(raw?.fundedCasesCount, 0),
    directDeductionsTotal: toOptionalNumber(raw?.directDeductionsTotal),
    oneTimeEmergencyTotal: toOptionalNumber(raw?.oneTimeEmergencyTotal),
    manualExceptionsTotal: toOptionalNumber(raw?.manualExceptionsTotal),
    netDistributablePool: toOptionalNumber(raw?.netDistributablePool),
    regularAllocatedTotal: toOptionalNumber(raw?.regularAllocatedTotal),
  };
}

function isAllocationItemRow(
  item: AllocationItem | AllocationItemRow
): item is AllocationItemRow {
  return 'allocation_id' in item || 'case_id' in item;
}

export function monthlyAllocationFromDb(
  row: MonthlyAllocationRow,
  items: Array<AllocationItem | AllocationItemRow> = []
): MonthlyAllocation {
  const mappedItems: AllocationItem[] = items.map((entry) =>
    isAllocationItemRow(entry) ? allocationItemFromDb(entry) : entry
  );

  const normalizedIncrements = Array.isArray(row.budget_increments)
    ? row.budget_increments.map((entry) => ({
        ...entry,
        amountDelta: toNumber(entry.amountDelta, 0),
      }))
    : undefined;

  const treasuryDeduction = row.treasury_deduction
    ? {
        ...row.treasury_deduction,
        approvedUnrestricted: toNumber(row.treasury_deduction.approvedUnrestricted, 0),
        approvedRestricted: toNumber(row.treasury_deduction.approvedRestricted, 0),
        totalDeducted: toNumber(row.treasury_deduction.totalDeducted, 0),
        carriedOverSurplus: toNumber(row.treasury_deduction.carriedOverSurplus, 0),
      }
    : undefined;

  const carriedOverFromPreviousPeriod = row.carried_over_from_previous_period
    ? {
        ...row.carried_over_from_previous_period,
        carriedOverAmount: toNumber(
          row.carried_over_from_previous_period.carriedOverAmount,
          0
        ),
      }
    : undefined;

  return {
    id: row.id,
    period: row.period,
    periodLabel: row.period_label,
    batchTitle: toOptionalString(row.batch_title),
    cycleType: row.cycle_type ?? undefined,
    periodDate: toOptionalString(row.period_date),
    executionDate: toOptionalString(row.execution_date),
    coverageMonths: toOptionalNumber(row.coverage_months),
    allocationStrategy: row.allocation_strategy ?? undefined,
    exceptionalDistributionMode: row.exceptional_distribution_mode ?? undefined,
    flatAmountPerCase: toOptionalNumber(row.flat_amount_per_case),
    totalBudget: toNumber(row.total_budget, 0),
    unrestrictedBudget: toNumber(row.unrestricted_budget, 0),
    restrictedBudget: toNumber(row.restricted_budget, 0),
    status: row.status,
    generatedDate: row.generated_date,
    approvedDate: toOptionalString(row.approved_date),
    approvedBy: toOptionalString(row.approved_by),
    generalApprovalNote: toOptionalString(row.general_approval_note),
    budgetIncrements: normalizedIncrements,
    sessionMinutesNumber: toOptionalString(row.session_minutes_number),
    sessionMinutesDate: toOptionalString(row.session_minutes_date),
    treasuryDeduction,
    carriedOverFromPreviousPeriod,
    unlockedDate: toOptionalString(row.unlocked_date),
    unlockedBy: toOptionalString(row.unlocked_by),
    unlockReason: toOptionalString(row.unlock_reason),
    isExceptionallyUnlocked:
      row.is_exceptionally_unlocked === null
        ? undefined
        : toBoolean(row.is_exceptionally_unlocked, false),
    items: mappedItems,
    summary: normalizeSummary(row.summary),
  };
}

export function monthlyAllocationToDb(
  allocation: MonthlyAllocation
): MonthlyAllocationRow {
  return {
    id: allocation.id,
    period: allocation.period,
    period_label: allocation.periodLabel,
    batch_title: toNullableString(allocation.batchTitle),
    cycle_type: allocation.cycleType ?? null,
    period_date: toNullableString(allocation.periodDate),
    execution_date: toNullableString(allocation.executionDate),
    coverage_months: toNullableNumber(allocation.coverageMonths),
    allocation_strategy: allocation.allocationStrategy ?? null,
    exceptional_distribution_mode: allocation.exceptionalDistributionMode ?? null,
    flat_amount_per_case: toNullableNumber(allocation.flatAmountPerCase),
    total_budget: toNumber(allocation.totalBudget, 0),
    unrestricted_budget: toNumber(allocation.unrestrictedBudget, 0),
    restricted_budget: toNumber(allocation.restrictedBudget, 0),
    status: allocation.status,
    generated_date: allocation.generatedDate,
    approved_date: toNullableString(allocation.approvedDate),
    approved_by: toNullableString(allocation.approvedBy),
    general_approval_note: toNullableString(allocation.generalApprovalNote),
    session_minutes_number: toNullableString(allocation.sessionMinutesNumber),
    session_minutes_date: toNullableString(allocation.sessionMinutesDate),
    unlocked_date: toNullableString(allocation.unlockedDate),
    unlocked_by: toNullableString(allocation.unlockedBy),
    unlock_reason: toNullableString(allocation.unlockReason),
    is_exceptionally_unlocked:
      allocation.isExceptionallyUnlocked === undefined
        ? null
        : toBoolean(allocation.isExceptionallyUnlocked, false),
    budget_increments: allocation.budgetIncrements ?? null,
    treasury_deduction: allocation.treasuryDeduction ?? null,
    carried_over_from_previous_period:
      allocation.carriedOverFromPreviousPeriod ?? null,
    summary: allocation.summary,
  };
}

export function monthlyAllocationItemsToDb(
  allocation: MonthlyAllocation
): AllocationItemRow[] {
  return (allocation.items ?? []).map((item) =>
    allocationItemToDb(item, allocation.id)
  );
}
