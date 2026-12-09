import {
  AllocationItem,
  AllocationItemNature,
  BeneficiaryCase,
  MonthlyAllocation,
  PriorityLevel,
  ScoringRulesConfig,
} from '@/types';
import {
  calculateCaseAssessment,
  checkVisitOverdueStatus,
  DEFAULT_SCORING_CONFIG,
  derivePriorityLevel,
} from '@/services/scoring-engine';
import { normalizeCaseStatus } from '@/lib/case-status';

export function isDirectDeductionItem(item: Pick<AllocationItem, 'itemNature'>): boolean {
  return (
    item.itemNature === 'one_time_emergency' ||
    item.itemNature === 'manual_exception'
  );
}

export function formatAllocationItemNatureLabel(nature?: AllocationItemNature): string {
  switch (nature) {
    case 'one_time_emergency':
      return 'طارئ مقطوع (مرة واحدة)';
    case 'manual_exception':
      return 'استثناء يدوي مباشر';
    case 'recurring_regular':
    default:
      return 'دعم دوري منتظم';
  }
}

export function isOneTimeEmergencyRecommendation(c: BeneficiaryCase): boolean {
  if (c.assessment?.cashFrequency === 'مرة واحدة') return true;
  if (c.surveyAnswers?.mobileSurvey?.section6?.financialAidFrequency === 'مرة واحدة') {
    return true;
  }
  const typeText = String(c.recommendedAssistanceType || '');
  const recText = String(c.researcherRecommendation || '');
  return typeText.includes('مرة واحدة') || recText.includes('مرة واحدة');
}

export function isStrictRegularEligible(
  c: BeneficiaryCase,
  intervalDays = 180
): boolean {
  const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
  if (canonical !== 'approved') return false;
  if (c.vulnerability?.incompleteDocuments) return false;

  const visitCheck = c.lastVisitDate
    ? checkVisitOverdueStatus(c.lastVisitDate, intervalDays)
    : { isOverdue: false };
  if (c.isVisitOverdue || visitCheck.isOverdue) return false;

  if (isOneTimeEmergencyRecommendation(c)) return false;

  return true;
}

export function getCaseSuggestedLumpSum(c: BeneficiaryCase): number {
  const recAmount = Number(c.recommendedMonthlyAmount) || 0;
  if (recAmount > 0) return recAmount;

  const surveyAmount = Number(
    c.surveyAnswers?.mobileSurvey?.section6?.proposedFinancialAmount
  ) || 0;
  if (surveyAmount > 0) return surveyAmount;

  const assessmentAmount = Number(c.assessment?.estimatedAmount) || 0;
  if (assessmentAmount > 0) return assessmentAmount;

  const estimatedNeed = Number(c.financials?.estimatedAssistanceNeed) || 0;
  if (estimatedNeed > 0) return estimatedNeed;

  return Math.max(0, Number(c.financials?.netFinancialGap) || 0);
}

export interface PendingOneTimeProposal {
  caseItem: BeneficiaryCase;
  suggestedAmount: number;
  justification: string;
  priority: PriorityLevel;
  score: number;
}

export function getPendingOneTimeProposals(
  cases: BeneficiaryCase[],
  existingItems: AllocationItem[] = [],
  scoringConfig: ScoringRulesConfig = DEFAULT_SCORING_CONFIG
): PendingOneTimeProposal[] {
  const activeDirectCaseIds = new Set(
    existingItems
      .filter((item) => !item.isExcluded && isDirectDeductionItem(item))
      .map((item) => item.caseId)
  );

  const proposals: PendingOneTimeProposal[] = [];

  for (const c of cases) {
    if (activeDirectCaseIds.has(c.id)) continue;
    if (c.oneTimeAidFulfilledCycleId) continue;

    const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
    const isApprovedOrException =
      canonical === 'approved' ||
      (String(c.status) === 'pending_exception' && Boolean(c.vulnerability?.exceptionApproved));
    if (!isApprovedOrException) continue;
    if (!isOneTimeEmergencyRecommendation(c)) continue;

    const assessment = calculateCaseAssessment(c, scoringConfig);
    const priority = derivePriorityLevel(assessment.totalScore);
    const suggestedAmount = getCaseSuggestedLumpSum(c);
    const justification =
      c.researcherJustification?.trim() ||
      c.assessment?.needDescription?.trim() ||
      c.researcherRecommendation?.trim() ||
      'توصية الباحث الميداني بصرف مبلغ مقطوع لمرة واحدة';

    proposals.push({
      caseItem: c,
      suggestedAmount,
      justification,
      priority,
      score: assessment.totalScore,
    });
  }

  return proposals.sort((a, b) => b.score - a.score || b.suggestedAmount - a.suggestedAmount);
}

export interface ManualExceptionCandidate {
  caseItem: BeneficiaryCase;
  statusLabel: string;
  reasonSummary: string;
  suggestedAmount: number;
  isIncompleteDocs: boolean;
  isVisitOverdue: boolean;
}

export function getManualExceptionCandidates(
  cases: BeneficiaryCase[],
  existingItems: AllocationItem[] = [],
  intervalDays = 180
): ManualExceptionCandidate[] {
  const activeAllocatedCaseIds = new Set(
    existingItems
      .filter((item) => !item.isExcluded && (isDirectDeductionItem(item) || item.approvedAmount > 0))
      .map((item) => item.caseId)
  );

  const candidates: ManualExceptionCandidate[] = [];

  for (const c of cases) {
    if (activeAllocatedCaseIds.has(c.id)) continue;

    const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
    if (canonical === 'deleted' || canonical === 'draft') continue;

    if (isStrictRegularEligible(c, intervalDays)) continue;

    if (
      canonical === 'approved' &&
      isOneTimeEmergencyRecommendation(c) &&
      !c.oneTimeAidFulfilledCycleId
    ) {
      continue;
    }

    const visitOverdue =
      canonical === 'needs_update' ||
      Boolean(c.isVisitOverdue) ||
      Boolean(c.lastVisitDate && checkVisitOverdueStatus(c.lastVisitDate, intervalDays).isOverdue);
    const incompleteDocs = Boolean(c.vulnerability?.incompleteDocuments);

    const statusReasons: string[] = [];
    if (incompleteDocs) statusReasons.push('نقص مستندات');
    if (visitOverdue) statusReasons.push('تجاوز موعد التحديث الدوري');
    if (canonical === 'needs_revision') statusReasons.push('بانتظار استكمال البيانات');
    if (canonical === 'pending_review') statusReasons.push('قيد المراجعة الإدارية');
    if (c.oneTimeAidFulfilledCycleId) statusReasons.push('سبق صرف المبلغ المقطوع');

    const statusLabel = statusReasons.join(' · ') || 'خارج التوزيع التلقائي';
    const reasonSummary =
      c.vulnerability?.exceptionReason?.trim() ||
      c.notes?.split('\n')[0]?.trim() ||
      statusLabel;

    candidates.push({
      caseItem: c,
      statusLabel,
      reasonSummary,
      suggestedAmount: Math.max(
        500,
        Math.min(getCaseSuggestedLumpSum(c) || 1500, 5000)
      ),
      isIncompleteDocs: incompleteDocs,
      isVisitOverdue: visitOverdue,
    });
  }

  return candidates;
}

export function calculateWaterfallSummary(
  items: AllocationItem[],
  totalBudget: number
): MonthlyAllocation['summary'] {
  let totalAllocated = 0;
  let oneTimeEmergencyTotal = 0;
  let manualExceptionsTotal = 0;
  let regularAllocatedTotal = 0;
  let totalAssessedNeed = 0;
  let unmetNeed = 0;
  let totalOverdueSuspendedNeed = 0;
  let overdueSuspendedCasesCount = 0;
  let eligibleCasesCount = 0;
  let excludedCasesCount = 0;
  let fundedCasesCount = 0;

  for (const item of items) {
    if (item.isExcluded) {
      excludedCasesCount++;
      continue;
    }

    eligibleCasesCount++;
    const amount = Math.max(0, Number(item.approvedAmount) || 0);
    totalAllocated += amount;

    if (amount > 0) {
      fundedCasesCount++;
    }

    if (item.itemNature === 'one_time_emergency') {
      oneTimeEmergencyTotal += amount;
    } else if (item.itemNature === 'manual_exception') {
      manualExceptionsTotal += amount;
    } else {
      regularAllocatedTotal += amount;
    }

    if (item.isVisitOverdue && !isDirectDeductionItem(item)) {
      overdueSuspendedCasesCount++;
      totalOverdueSuspendedNeed += Math.max(0, (item.financialGap || 0) - amount);
    } else {
      totalAssessedNeed += Math.max(0, item.financialGap || 0);
      unmetNeed += Math.max(0, (item.financialGap || 0) - amount);
    }
  }

  const directDeductionsTotal = oneTimeEmergencyTotal + manualExceptionsTotal;
  const netDistributablePool = totalBudget - directDeductionsTotal;
  const unallocatedBalance = Math.max(0, totalBudget - totalAllocated);

  return {
    totalAllocated,
    unallocatedBalance,
    totalAssessedNeed,
    unmetNeed,
    totalOverdueSuspendedNeed,
    overdueSuspendedCasesCount,
    eligibleCasesCount,
    excludedCasesCount,
    fundedCasesCount,
    directDeductionsTotal,
    oneTimeEmergencyTotal,
    manualExceptionsTotal,
    netDistributablePool,
    regularAllocatedTotal,
  };
}

export interface WaterfallValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  directDeductionsTotal: number;
  netDistributablePool: number;
  totalAllocated: number;
}

export function validateAllocationBeforeApproval(
  allocation: MonthlyAllocation,
  availableTreasuryBalance?: number
): WaterfallValidationResult {
  const summary = calculateWaterfallSummary(allocation.items, allocation.totalBudget);
  const directDeductionsTotal = summary.directDeductionsTotal ?? 0;
  const netDistributablePool =
    summary.netDistributablePool ?? allocation.totalBudget - directDeductionsTotal;
  const totalAllocated = summary.totalAllocated;

  const errors: string[] = [];
  const warnings: string[] = [];

  if (directDeductionsTotal > allocation.totalBudget) {
    errors.push(
      `إجمالي الاستقطاعات المباشرة (${directDeductionsTotal.toLocaleString('en-US')} ج.م) يتجاوز مبلغ الصرف المقرر (${allocation.totalBudget.toLocaleString('en-US')} ج.م). يرجى زيادة الميزانية أو تعديل الاستقطاعات.`
    );
  }

  if (totalAllocated > allocation.totalBudget) {
    errors.push(
      `إجمالي المبالغ المخصصة (${totalAllocated.toLocaleString('en-US')} ج.م) يتجاوز سقف الصرف المقرر (${allocation.totalBudget.toLocaleString('en-US')} ج.م).`
    );
  }

  if (totalAllocated <= 0) {
    errors.push('لا توجد مبالغ مخصصة للصرف في هذه الدورة حتى الآن.');
  }

  if (
    availableTreasuryBalance !== undefined &&
    totalAllocated > availableTreasuryBalance
  ) {
    errors.push(
      `إجمالي الصرف المطلوب (${totalAllocated.toLocaleString('en-US')} ج.م) يتجاوز الرصيد المتاح بالخزينة الموحدة (${availableTreasuryBalance.toLocaleString('en-US')} ج.م).`
    );
  }

  const missingManualReasons = allocation.items.filter(
    (item) =>
      !item.isExcluded &&
      item.itemNature === 'manual_exception' &&
      !item.deductionReason?.trim()
  );
  if (missingManualReasons.length > 0) {
    warnings.push(
      `يوجد ${missingManualReasons.length} استثناء يدوي بدون تدوين مبرر صريح.`
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    directDeductionsTotal,
    netDistributablePool,
    totalAllocated,
  };
}
