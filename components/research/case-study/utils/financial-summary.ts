import type { UnifiedMobileSurveyData } from '@/types';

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
