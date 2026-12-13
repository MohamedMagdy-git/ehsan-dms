import type {
  AssessmentFactorBreakdown,
  BeneficiaryCase,
  HousingCondition,
  NumericPriorityLevel,
  ScoringRulesConfig,
  UnifiedMobileSurveyData,
  WorkCapacity,
} from '@/types';
import {
  normalizeNationalIdDigits,
  parseEgyptianNationalId,
} from '@/lib/national-id';
import { getPriorityMeta, type PriorityMeta } from '@/lib/priority';
import {
  calculateCaseAssessment,
  DEFAULT_SCORING_CONFIG,
  derivePriorityLevel,
  mapLegacyPriorityToNumeric,
} from '@/services/scoring-engine';
import { computeSurveyFinancialSummary } from './financial-summary';

export interface PhoneValidationResult {
  isValid: boolean;
  normalized: string;
  errorMessage?: string;
}

export interface NationalIdValidationResult {
  isValid: boolean;
  normalized: string;
  errorMessage?: string;
}

export interface DuplicateCaseMatch {
  caseId: string;
  code: string;
  caseName: string;
  matchedMemberName?: string;
  isHeadOfHousehold: boolean;
}

export interface LiveStudyEvaluation {
  totalIncome: number;
  totalExpenses: number;
  totalMedicalCosts: number;
  netFinancialGap: number;
  totalScore: number;
  priorityLevel: NumericPriorityLevel;
  priorityMeta: PriorityMeta;
  breakdown: AssessmentFactorBreakdown;
}

export function normalizeEgyptianDigits(raw: string): string {
  return String(raw || '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\s-]/g, '')
    .trim();
}

export function validateEgyptianPhone(rawPhone: string): PhoneValidationResult {
  const normalized = normalizeEgyptianDigits(rawPhone).replace(/\D/g, '');
  if (!normalized) {
    return {
      isValid: false,
      normalized,
      errorMessage: 'يرجى إدخال رقم التليفون المحمول',
    };
  }
  if (!/^01[0125]\d{8}$/.test(normalized)) {
    return {
      isValid: false,
      normalized,
      errorMessage:
        'رقم الهاتف المحمول يجب أن يتكون من 11 رقماً ويبدأ بـ 010 أو 011 أو 012 أو 015',
    };
  }
  return { isValid: true, normalized };
}

export function validateStudyNationalId(rawNid: string): NationalIdValidationResult {
  const normalized = normalizeNationalIdDigits(rawNid).replace(/\D/g, '');
  if (!normalized) {
    return { isValid: false, normalized, errorMessage: 'يرجى إدخال الرقم القومي' };
  }
  const parsed = parseEgyptianNationalId(normalized);
  if (!parsed.isValid) {
    return {
      isValid: false,
      normalized,
      errorMessage: parsed.error || 'الرقم القومي المصري غير صحيح (يجب أن يكون 14 رقماً صحيحاً)',
    };
  }
  return { isValid: true, normalized: parsed.nationalId };
}

export function findDuplicateCaseByNationalId(
  rawNid: string,
  cases: BeneficiaryCase[],
  excludeCaseId?: string | null
): DuplicateCaseMatch | null {
  const normalized = normalizeNationalIdDigits(rawNid).replace(/\D/g, '');
  if (normalized.length !== 14) return null;

  for (const item of cases) {
    if (excludeCaseId && item.id === excludeCaseId) continue;

    const caseName = item.primaryName || item.fullName;
    const primaryNid = normalizeNationalIdDigits(item.nationalId || '').replace(/\D/g, '');
    const surveyHeadNid = normalizeNationalIdDigits(
      item.surveyAnswers?.mobileSurvey?.section2?.nationalId || ''
    ).replace(/\D/g, '');

    if (primaryNid === normalized || surveyHeadNid === normalized) {
      return {
        caseId: item.id,
        code: item.code,
        caseName,
        isHeadOfHousehold: true,
      };
    }

    const matchedMember = (item.members || []).find(
      (member) =>
        normalizeNationalIdDigits(member.nationalId || '').replace(/\D/g, '') === normalized
    );
    if (matchedMember) {
      return {
        caseId: item.id,
        code: item.code,
        caseName,
        matchedMemberName: matchedMember.fullName,
        isHeadOfHousehold: false,
      };
    }
  }

  return null;
}

function mapHousingTypeToCondition(housingType: string): HousingCondition {
  if (housingType === 'ملك') return 'owned';
  if (housingType === 'إيجار قديم' || housingType === 'استضافة مجانية') return 'rent_stable';
  if (housingType === 'لا يوجد') return 'dilapidated_urgent';
  return 'rent_unstable';
}

function mapWorkAbilityToCapacity(workAbility: string): WorkCapacity {
  if (workAbility === 'قادر ويعمل بشكل دائم') return 'full';
  if (workAbility === 'قادر ويعمل بشكل غير منتظم') return 'partial';
  return 'none';
}

/**
 * حساب لحظي موحد للعجز المالي ونقاط ومستوى الأولوية باستخدام نفس محرك
 * وقواعد التقييم المعتمدة لدى المدير في إعدادات المنظومة (scoringConfig).
 */
export function computeLiveStudyEvaluation(
  survey: UnifiedMobileSurveyData,
  scoringConfig: ScoringRulesConfig = DEFAULT_SCORING_CONFIG
): LiveStudyEvaluation {
  const { totalIncome, totalExpenses, totalMedicalCosts, netFinancialGap } =
    computeSurveyFinancialSummary(survey);

  const childrenCount = survey.section3.hasChildren ? survey.section3.children.length : 0;
  const relativesCount = survey.section4.hasOtherRelatives
    ? survey.section4.relatives.length
    : 0;
  const dependentsCount = childrenCount + relativesCount;

  const isOrphanHousehold =
    survey.section1.needReasons.includes('أيتام') ||
    survey.section2.maritalStatus === 'أرمل/ة';
  const orphanCount = isOrphanHousehold ? Math.max(1, childrenCount) : 0;

  const hasSickChild =
    survey.section3.hasChildren &&
    survey.section3.children.some((c) => c.medical.hasIllness === true);
  const hasSickRelative =
    survey.section4.hasOtherRelatives &&
    survey.section4.relatives.some((r) => r.medical.hasIllness === true);
  const hasChronicIllness =
    survey.section1.needReasons.includes('أمراض') ||
    survey.section2.medical.hasIllness === true ||
    hasSickChild ||
    hasSickRelative;

  const syntheticCase = {
    financials: {
      directIncome: Math.max(0, Number(survey.section5.basicMonthlyIncome) || 0),
      indirectIncome: Math.max(0, Number(survey.section5.additionalMonthlyIncome) || 0),
      externalAid: 0,
      basicExpenses: totalExpenses - totalMedicalCosts,
      medicalExpenses: totalMedicalCosts,
      netFinancialGap,
      estimatedAssistanceNeed: netFinancialGap,
    },
    vulnerability: {
      hasChronicIllness,
      isOrphanHousehold,
      orphanCount,
      dependentsCount,
      housingCondition: mapHousingTypeToCondition(survey.section5.housingType),
      workCapacity: mapWorkAbilityToCapacity(survey.section2.workAbility),
      incompleteDocuments: false,
      confidenceScore: 100,
    },
  } as BeneficiaryCase;

  const breakdown = calculateCaseAssessment(syntheticCase, scoringConfig);
  const legacyPriority = derivePriorityLevel(breakdown.totalScore);
  const priorityLevel = mapLegacyPriorityToNumeric(legacyPriority, breakdown.totalScore);
  const priorityMeta = getPriorityMeta(priorityLevel);

  return {
    totalIncome,
    totalExpenses,
    totalMedicalCosts,
    netFinancialGap,
    totalScore: breakdown.totalScore,
    priorityLevel,
    priorityMeta,
    breakdown,
  };
}
