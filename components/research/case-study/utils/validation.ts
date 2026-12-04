import type { UnifiedMobileSurveyData } from '@/types';
import type { SurveyStepNumber } from '@/lib/survey-constants';

export function isSectionStepValid(
  stepIndex: number,
  survey: UnifiedMobileSurveyData
): { valid: boolean; message?: string } {
  switch (stepIndex) {
    case 1: {
      if (survey.section1.needReasons.length === 0) {
        return { valid: false, message: 'يرجى اختيار سبب واحد على الأقل من أسباب احتياج الأسرة' };
      }
      if (!survey.section1.caseManagerName.trim()) {
        return { valid: false, message: 'يرجى تحديد مسؤول الحالة' };
      }
      if (!survey.section1.visitDate.trim()) {
        return { valid: false, message: 'يرجى تحديد تاريخ الزيارة' };
      }
      if (!survey.section1.referralMethod.trim()) {
        return { valid: false, message: 'يرجى تحديد طريقة وصول الحالة' };
      }
      return { valid: true };
    }
    case 2: {
      if (!survey.section2.fullName.trim()) {
        return { valid: false, message: 'يرجى إدخال اسم عائل الأسرة' };
      }
      if (!survey.section2.phone.trim()) {
        return { valid: false, message: 'يرجى إدخال رقم التليفون للتواصل' };
      }
      if (!survey.section2.maritalStatus.trim()) {
        return { valid: false, message: 'يرجى اختيار الحالة الاجتماعية لعائل الأسرة' };
      }
      return { valid: true };
    }
    case 3:
    case 4:
      return { valid: true };
    case 5: {
      if (!survey.section5.detailedAddress.trim()) {
        return { valid: false, message: 'يرجى كتابة العنوان بالتفصيل' };
      }
      if (!survey.section5.housingType.trim()) {
        return { valid: false, message: 'يرجى تحديد نوع السكن' };
      }
      return { valid: true };
    }
    case 6: {
      if (!survey.section6.caseSummaryDescription.trim()) {
        return { valid: false, message: 'يرجى كتابة ملخص وصف الحالة قبل الحفظ' };
      }
      return { valid: true };
    }
    default:
      return { valid: true };
  }
}

export function isSurveySectionCompleted(
  step: SurveyStepNumber,
  survey: UnifiedMobileSurveyData
): boolean {
  switch (step) {
    case 1:
      return (
        survey.section1.needReasons.length > 0 &&
        Boolean(survey.section1.caseManagerName.trim()) &&
        Boolean(survey.section1.visitDate.trim()) &&
        Boolean(survey.section1.referralMethod.trim())
      );
    case 2:
      return (
        Boolean(survey.section2.fullName.trim()) &&
        Boolean(survey.section2.phone.trim()) &&
        Boolean(survey.section2.maritalStatus.trim())
      );
    case 3:
      return (
        !survey.section3.hasChildren ||
        survey.section3.children.some((c) => Boolean(c.name.trim()))
      );
    case 4:
      return (
        !survey.section4.hasOtherRelatives ||
        survey.section4.relatives.some((r) => Boolean(r.fullNameQuad.trim()))
      );
    case 5:
      return (
        Boolean(survey.section5.detailedAddress.trim()) &&
        Boolean(survey.section5.housingType.trim())
      );
    case 6:
      return Boolean(survey.section6.caseSummaryDescription.trim());
    default:
      return false;
  }
}

export function computeSurveyFinancialSummary(
  survey: Pick<UnifiedMobileSurveyData, 'section2' | 'section3' | 'section4' | 'section5'>
): {
  totalIncome: number;
  totalExpenses: number;
  totalMedicalCosts: number;
  netFinancialGap: number;
} {
  const memberMedicalCosts =
    (survey.section2.medical.hasIllness
      ? Number(survey.section2.medical.monthlyTreatmentCost) || 0
      : 0) +
    (survey.section3.hasChildren
      ? survey.section3.children.reduce(
          (acc, c) =>
            acc + (c.medical.hasIllness ? Number(c.medical.monthlyTreatmentCost) || 0 : 0),
          0
        )
      : 0) +
    (survey.section4.hasOtherRelatives
      ? survey.section4.relatives.reduce(
          (acc, r) =>
            acc + (r.medical.hasIllness ? Number(r.medical.monthlyTreatmentCost) || 0 : 0),
          0
        )
      : 0);

  const incomeItems = survey.section5.incomeSourceItems;
  const totalIncome =
    Array.isArray(incomeItems) && incomeItems.length > 0
      ? incomeItems.reduce((sum, item) => sum + Math.max(0, Number(item.monthlyAmount) || 0), 0)
      : Math.max(0, Number(survey.section5.basicMonthlyIncome) || 0) +
        Math.max(0, Number(survey.section5.additionalMonthlyIncome) || 0);

  const isRentHousing =
    survey.section5.housingType === 'إيجار قديم' ||
    survey.section5.housingType === 'إيجار جديد';
  const expenseItems = survey.section5.expenseItems;
  const findExpense = (kind: string) =>
    Array.isArray(expenseItems) ? expenseItems.find((item) => item.kind === kind) : undefined;

  const rentEntry = findExpense('إيجار السكن الشهري');
  const medEntry = findExpense('تكلفة العلاج والأدوية');
  const debtsEntry = findExpense('أقساط وديون معيشية');
  const eduEntry = findExpense('مصاريف تعليم ومدارس');
  const livingEntry = findExpense('فواتير ومصاريف معيشة');

  const rentExpense = rentEntry
    ? Math.max(0, Number(rentEntry.monthlyAmount) || 0)
    : isRentHousing
      ? Math.max(0, Number(survey.section5.monthlyRentAmount) || 0)
      : 0;
  const totalMedicalCosts = medEntry
    ? Math.max(0, Number(medEntry.monthlyAmount) || 0)
    : memberMedicalCosts;
  const debtsExpense = debtsEntry
    ? Math.max(0, Number(debtsEntry.monthlyAmount) || 0)
    : Math.max(0, Number(survey.section5.monthlyDebtsAmount) || 0);
  const eduExpense = Math.max(0, Number(eduEntry?.monthlyAmount) || 0);
  const livingExpense = Math.max(0, Number(livingEntry?.monthlyAmount) || 0);

  const totalExpenses =
    rentExpense + totalMedicalCosts + debtsExpense + eduExpense + livingExpense;

  return {
    totalIncome,
    totalExpenses,
    totalMedicalCosts,
    netFinancialGap: Math.max(0, totalExpenses - totalIncome),
  };
}

export function computeSurveyMedicalAndGap(survey: UnifiedMobileSurveyData): {
  totalMedicalCosts: number;
  netFinancialGap: number;
} {
  const { totalMedicalCosts, netFinancialGap } = computeSurveyFinancialSummary(survey);
  return { totalMedicalCosts, netFinancialGap };
}
