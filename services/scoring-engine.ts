import {
  BeneficiaryCase,
  AssessmentFactorBreakdown,
  PriorityLevel,
  NumericPriorityLevel,
  ScoringRulesConfig,
} from '@/types';
import { CASE_STATUS_META, normalizeCaseStatus } from '@/lib/case-status';

export const PRIORITY_1_TO_5_LABELS: Record<NumericPriorityLevel, string> = {
  5: 'حرجة جداً',
  4: 'عالية',
  3: 'متوسطة',
  2: 'منخفضة',
  1: 'مستقرة',
};

export function getNumericPriorityLabel(level: NumericPriorityLevel): string {
  return PRIORITY_1_TO_5_LABELS[level] || 'متوسطة';
}

export function mapNumericPriorityToLegacy(level: NumericPriorityLevel): PriorityLevel {
  switch (level) {
    case 5:
      return 'critical';
    case 4:
      return 'high';
    case 3:
      return 'medium';
    case 2:
    case 1:
    default:
      return 'low';
  }
}

export function mapLegacyPriorityToNumeric(
  priority: PriorityLevel,
  score?: number
): NumericPriorityLevel {
  switch (priority) {
    case 'critical':
      return 5;
    case 'high':
      return 4;
    case 'medium':
      return 3;
    case 'low':
    default:
      return typeof score === 'number' && score < 20 ? 1 : 2;
  }
}

export interface EffectiveCasePriorityInfo {
  priorityLevel: NumericPriorityLevel;
  suggestedPriorityLevel: NumericPriorityLevel;
  label: string;
  badgeText: string;
  headerBadgeText: string;
  suggestionStatusText: string;
  isModifiedFromSuggested: boolean;
  capsuleClassName: string;
  tableTextClassName: string;
}

export function getEffectiveCasePriorityInfo(
  caseItem: BeneficiaryCase
): EffectiveCasePriorityInfo {
  const priorityLevel: NumericPriorityLevel =
    caseItem.assessment?.priorityLevel ??
    mapLegacyPriorityToNumeric(caseItem.priority, caseItem.priorityScore);
  const suggestedPriorityLevel: NumericPriorityLevel =
    caseItem.assessment?.suggestedPriorityLevel ??
    calculateSuggestedPriority(caseItem);
  const label = PRIORITY_1_TO_5_LABELS[priorityLevel] || 'متوسطة';
  const isModifiedFromSuggested = priorityLevel !== suggestedPriorityLevel;
  const suggestionStatusText = isModifiedFromSuggested
    ? `معدّلة عن المقترح (${suggestedPriorityLevel})`
    : 'مطابقة للمقترح آلياً';

  const capsuleClassName =
    priorityLevel === 5
      ? 'bg-rose-50/80 text-rose-700 border border-rose-200/80'
      : priorityLevel === 4
        ? 'bg-amber-50/70 text-amber-800 border border-amber-200/70'
        : 'bg-slate-100 text-slate-700 border border-slate-200';

  const tableTextClassName =
    priorityLevel === 5
      ? 'text-rose-600 font-semibold'
      : priorityLevel === 4
        ? 'text-slate-700 font-semibold'
        : priorityLevel === 3
          ? 'text-slate-600 font-medium'
          : 'text-slate-500 font-normal';

  return {
    priorityLevel,
    suggestedPriorityLevel,
    label,
    badgeText: `أولوية ${priorityLevel} • ${label}`,
    headerBadgeText: `أولوية ${priorityLevel} — ${label}`,
    suggestionStatusText,
    isModifiedFromSuggested,
    capsuleClassName,
    tableTextClassName,
  };
}

export const UNIFIED_PRIORITY_FILTER_OPTIONS = [
  { value: 'all', label: 'كل الأولويات' },
  { value: '5', label: 'أولوية 5 • حرجة جداً' },
  { value: '4', label: 'أولوية 4 • عالية' },
  { value: '3', label: 'أولوية 3 • متوسطة' },
  { value: '2', label: 'أولوية 2 • منخفضة' },
  { value: '1', label: 'أولوية 1 • مستقرة' },
];

export function matchesPriorityFilter(
  caseItem: BeneficiaryCase,
  filterValue: string
): boolean {
  if (!filterValue || filterValue === 'all') return true;
  const info = getEffectiveCasePriorityInfo(caseItem);
  if (/^[1-5]$/.test(filterValue)) {
    return String(info.priorityLevel) === filterValue;
  }
  return caseItem.priority === filterValue;
}

/**
 * حساب الأولوية المقترحة آلياً (من 1 = مستقرة إلى 5 = حرجة جداً)
 * بناءً على أسباب المساعدة (أيتام / أمراض / فقراء) والفجوة المالية الشهرية
 * (إجمالي العلاج + الإيجار + الديون + تكلفة المعيشة الأساسية مقابل الدخل الأساسي + الإضافي)
 */
export function calculateSuggestedPriority(
  caseData: Partial<BeneficiaryCase>
): NumericPriorityLevel {
  const members = caseData.members || [];
  const hf = caseData.housingAndFinance;
  const reasons = caseData.assistanceReasons || [];

  const totalMembersTreatmentCost =
    members.length > 0
      ? members.reduce(
          (sum, m) =>
            sum + (m.medical?.hasDisease ? m.medical.monthlyTreatmentCost || 0 : 0),
          0
        )
      : caseData.financials?.medicalExpenses || 0;

  const monthlyRent = hf?.monthlyRent ?? 0;
  const monthlyDebts = hf?.monthlyDebtsAndInstallments ?? 0;
  const familySize = Math.max(
    1,
    members.length || caseData.householdMembers?.length || 1
  );
  // تكلفة المعيشة الأساسية (تُستخدم المصروفات الأساسية بدون الإيجار أو التقدير المعياري لعدد الأفراد)
  const basicLivingCost =
    caseData.financials?.basicExpenses !== undefined &&
    caseData.financials.basicExpenses > monthlyRent
      ? caseData.financials.basicExpenses - monthlyRent
      : familySize * 650;

  const baseIncome =
    hf?.baseMonthlyIncome ?? caseData.financials?.directIncome ?? 0;
  const additionalIncome =
    hf?.additionalMonthlyIncome ??
    (caseData.financials?.indirectIncome || 0) +
      (caseData.financials?.externalAid || 0);

  const totalMonthlyOutflow =
    totalMembersTreatmentCost + monthlyRent + monthlyDebts + basicLivingCost;
  const totalMonthlyInflow = baseIncome + additionalIncome;
  const computedFinancialGap =
    caseData.financials?.netFinancialGap !== undefined && !hf
      ? caseData.financials.netFinancialGap
      : Math.max(0, totalMonthlyOutflow - totalMonthlyInflow);

  let points = 0;

  // 1. أثر الفجوة المالية الشهرية (0 - 50 نقطة)
  if (computedFinancialGap >= 3000) {
    points += 50;
  } else if (computedFinancialGap >= 1800) {
    points += 38;
  } else if (computedFinancialGap >= 1000) {
    points += 25;
  } else if (computedFinancialGap > 0) {
    points += 12;
  }

  // 2. أثر أسباب المساعدة والحالة الصحية والأيتام (0 - 50 نقطة)
  const hasOrphansReason =
    reasons.includes('أيتام') || Boolean(caseData.vulnerability?.isOrphanHousehold);
  const hasIllnessReason =
    reasons.includes('أمراض') ||
    Boolean(caseData.vulnerability?.hasChronicIllness) ||
    members.some((m) => m.medical?.hasDisease);
  const hasPovertyReason = reasons.includes('فقراء') || computedFinancialGap >= 1500;

  if (hasOrphansReason) points += 18;
  if (hasIllnessReason) {
    points += totalMembersTreatmentCost >= 1500 ? 22 : 14;
  }
  if (hasPovertyReason) points += 10;

  if (points >= 72) return 5;
  if (points >= 52) return 4;
  if (points >= 32) return 3;
  if (points >= 15) return 2;
  return 1;
}

export const DEFAULT_SCORING_CONFIG: ScoringRulesConfig = {
  financialGapWeight: 35,
  medicalUrgencyWeight: 25,
  orphanDependentsWeight: 20,
  housingConditionWeight: 10,
  workCapacityWeight: 10,
  overdueVisitMonths: 6,
  dataUpdateIntervalDays: 180,
  maxAssistanceCap: 4500,
  minAssistanceFloor: 500,
};

export function getDataUpdateIntervalDays(config?: Partial<ScoringRulesConfig>): number {
  if (typeof config?.dataUpdateIntervalDays === 'number' && config.dataUpdateIntervalDays > 0) {
    return Math.round(config.dataUpdateIntervalDays);
  }
  if (typeof config?.overdueVisitMonths === 'number' && config.overdueVisitMonths > 0) {
    return Math.round(config.overdueVisitMonths * 30);
  }
  return 180;
}

/**
 * محرك التقييم الحسابي الشفاف
 * يحسب درجة الاحتياج (0-100) ويوضح الأسباب بدقة دون الاعتماد على نماذج لغوية عشوائية
 */
export function calculateCaseAssessment(
  caseItem: BeneficiaryCase,
  config: ScoringRulesConfig = DEFAULT_SCORING_CONFIG
): AssessmentFactorBreakdown {
  const explanation: string[] = [];

  // 1. حساب عجز الدخل والمصروفات (الحد الأقصى 35 نقطة)
  const gap = caseItem.financials.netFinancialGap;
  let financialGapScore = 0;
  if (gap > 4500) {
    financialGapScore = config.financialGapWeight;
    explanation.push(`عجز شهري كبير جداً (${gap.toLocaleString('en-US')} ج.م) يتجاوز 4,500 ج.م شهرياً`);
  } else if (gap > 2500) {
    financialGapScore = Math.round(config.financialGapWeight * 0.75);
    explanation.push(`عجز شهري كبير (${gap.toLocaleString('en-US')} ج.م) بين الدخل والمصروفات`);
  } else if (gap > 1000) {
    financialGapScore = Math.round(config.financialGapWeight * 0.5);
    explanation.push(`عجز شهري متوسط (${gap.toLocaleString('en-US')} ج.م)`);
  } else if (gap > 0) {
    financialGapScore = Math.round(config.financialGapWeight * 0.25);
    explanation.push(`عجز شهري بسيط (${gap.toLocaleString('en-US')} ج.م)`);
  } else {
    financialGapScore = 0;
    explanation.push('الدخل الحالي يغطي المصروفات الأساسية');
  }

  // 2. المحور الطبي والأمراض المزمنة (الحد الأقصى 25 نقطة)
  let medicalUrgencyScore = 0;
  if (caseItem.vulnerability.hasChronicIllness) {
    const medExp = caseItem.financials.medicalExpenses;
    if (medExp > 2000) {
      medicalUrgencyScore = config.medicalUrgencyWeight;
      explanation.push(`حالة صحية حرجة وتكلفة علاج شهرية كبيرة (${medExp.toLocaleString('en-US')} ج.م)`);
    } else if (medExp > 800) {
      medicalUrgencyScore = Math.round(config.medicalUrgencyWeight * 0.7);
      explanation.push(`أمراض مزمنة تحتاج علاج شهري مستمر (${medExp.toLocaleString('en-US')} ج.م)`);
    } else {
      medicalUrgencyScore = Math.round(config.medicalUrgencyWeight * 0.4);
      explanation.push('أمراض مزمنة تحتاج علاج شهري');
    }
  }

  // 3. محور الأيتام وعدد الأفراد (الحد الأقصى 20 نقطة)
  let orphanDependentsScore = 0;
  if (caseItem.vulnerability.isOrphanHousehold) {
    orphanDependentsScore += 12;
    explanation.push(`أسرة أيتام (${caseItem.vulnerability.orphanCount} أيتام)`);
  }
  const depCount = caseItem.vulnerability.dependentsCount;
  if (depCount >= 5) {
    orphanDependentsScore += 8;
    explanation.push(`تتكفل برعاية عدد كبير من الأفراد (${depCount} أفراد)`);
  } else if (depCount >= 3) {
    orphanDependentsScore += 5;
    explanation.push(`تتكفل برعاية ${depCount} أفراد`);
  } else if (depCount > 0) {
    orphanDependentsScore += 2;
  }
  orphanDependentsScore = Math.min(config.orphanDependentsWeight, orphanDependentsScore);

  // 4. ظروف السكن والأمان المعيشي (الحد الأقصى 10 نقاط)
  let housingInsecurityScore = 0;
  switch (caseItem.vulnerability.housingCondition) {
    case 'dilapidated_urgent':
      housingInsecurityScore = config.housingConditionWeight;
      explanation.push('سكن غير آمن أو آيل للسقوط ويحتاج تدخل عاجل');
      break;
    case 'rent_unstable':
      housingInsecurityScore = Math.round(config.housingConditionWeight * 0.7);
      explanation.push('سكن إيجار غير مستقر وعليهم متأخرات إيجار');
      break;
    case 'rent_stable':
      housingInsecurityScore = Math.round(config.housingConditionWeight * 0.3);
      break;
    case 'owned':
      housingInsecurityScore = 0;
      break;
  }

  // 5. القدرة على العمل (خصم إذا كان هناك أفراد قادرين على الشغل)
  let workCapacityPenalty = 0;
  if (caseItem.vulnerability.workCapacity === 'full') {
    workCapacityPenalty = 8;
    explanation.push('يوجد أفراد بالأسرة قادرين على العمل (خصم 8 نقاط)');
  } else if (caseItem.vulnerability.workCapacity === 'partial') {
    workCapacityPenalty = 3;
    explanation.push('عمل يومية غير منتظم (دخل غير ثابت)');
  } else {
    explanation.push('لا يوجد مصدر دخل ثابت (عجز / مرض / أرملة ترعى أطفال)');
  }

  // معامل نسبة ثقة الباحث الميداني
  const confidenceMultiplier = Math.max(0.75, Math.min(1.0, (caseItem.vulnerability.confidenceScore || 100) / 100));
  if (caseItem.vulnerability.confidenceScore < 100) {
    explanation.push(`تم اعتماد تقييم الباحث الميداني (${caseItem.vulnerability.confidenceScore}%) لحين استكمال الأوراق`);
  }

  const rawScore = (financialGapScore + medicalUrgencyScore + orphanDependentsScore + housingInsecurityScore) - workCapacityPenalty;
  const totalScore = Math.max(5, Math.min(100, Math.round(rawScore * confidenceMultiplier)));

  return {
    financialGapScore,
    medicalUrgencyScore,
    orphanDependentsScore,
    housingInsecurityScore,
    workCapacityPenalty,
    confidenceMultiplier,
    totalScore,
    explanation,
  };
}

export function derivePriorityLevel(score: number): PriorityLevel {
  if (score >= 75) return 'critical';
  if (score >= 55) return 'high';
  if (score >= 35) return 'medium';
  return 'low';
}

export function getPriorityLabel(priority: PriorityLevel): string {
  switch (priority) {
    case 'critical': return 'أولوية قصوى / حالة حرجة';
    case 'high': return 'أولوية عالية';
    case 'medium': return 'أولوية متوسطة';
    case 'low': return 'أولوية عادية';
  }
}

export function getStatusLabel(status: string, isVisitOverdue?: boolean): string {
  return CASE_STATUS_META[normalizeCaseStatus(status, isVisitOverdue)].label;
}

/**
 * التحقق الحسابي الديناميكي من تأخر الزيارة الميدانية / موعد تحديث البيانات الدوري
 * يعتمد على الفرق بالأيام مقارنةً بمدة التحديث الدوري (الافتراضي 180 يوماً) مع دعم تمرير الشهور للتوافق
 */
export function checkVisitOverdueStatus(
  lastVisitDate?: string,
  maxMonthsOrDays: number = 180,
  referenceDateStr: string = '2026-10-18',
  explicitMaxDays?: number
): { isOverdue: boolean; monthsElapsed: number; daysOverdue: number; daysElapsed: number } {
  if (!lastVisitDate) {
    return { isOverdue: false, monthsElapsed: 0, daysOverdue: 0, daysElapsed: 0 };
  }

  const visit = new Date(lastVisitDate);
  const ref = new Date(referenceDateStr);

  if (isNaN(visit.getTime()) || isNaN(ref.getTime())) {
    return { isOverdue: false, monthsElapsed: 0, daysOverdue: 0, daysElapsed: 0 };
  }

  const diffTime = ref.getTime() - visit.getTime();
  const diffDays = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
  const monthsElapsed = Math.round((diffDays / 30.4375) * 10) / 10;

  const thresholdDays =
    typeof explicitMaxDays === 'number' && explicitMaxDays > 0
      ? Math.round(explicitMaxDays)
      : maxMonthsOrDays >= 30
        ? Math.round(maxMonthsOrDays)
        : Math.round(maxMonthsOrDays * 30);

  const isOverdue = diffDays > thresholdDays;
  const daysOverdue = isOverdue ? Math.max(0, diffDays - thresholdDays) : 0;

  return { isOverdue, monthsElapsed, daysOverdue, daysElapsed: diffDays };
}


