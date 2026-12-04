import React from 'react';
import { GraduationCap, HeartPulse, Home, Receipt, Zap } from 'lucide-react';
import type {
  MonthlyExpenseKind,
  SurveyExpenseEntry,
  SurveySection2Breadwinner,
  SurveySection3Children,
  SurveySection4Relatives,
  SurveySection5HousingFinancials,
} from '@/types';

export const EXPENSE_CARD_META: Array<{
  kind: MonthlyExpenseKind;
  description: string;
  icon: React.ReactNode;
}> = [
  {
    kind: 'إيجار السكن الشهري',
    description: 'قيمة الإيجار الشهري الموثق للوحدة السكنية',
    icon: <Home size={17} />,
  },
  {
    kind: 'تكلفة العلاج والأدوية',
    description: 'الأدوية الشهرية والفحوصات الدورية للأسرة',
    icon: <HeartPulse size={17} />,
  },
  {
    kind: 'أقساط وديون معيشية',
    description: 'أقساط شهرية واجبة السداد أو متأخرات',
    icon: <Receipt size={17} />,
  },
  {
    kind: 'مصاريف تعليم ومدارس',
    description: 'اشتراكات ومصاريف دراسية للأبناء',
    icon: <GraduationCap size={17} />,
  },
  {
    kind: 'فواتير ومصاريف معيشة',
    description: 'كهرباء، مياه، غاز، واحتياجات يومية',
    icon: <Zap size={17} />,
  },
];

export function computeHouseholdMedicalCosts(
  section2: SurveySection2Breadwinner,
  section3: SurveySection3Children,
  section4: SurveySection4Relatives
): { breadwinnerCost: number; totalMedical: number } {
  const breadwinnerCost = section2.medical.hasIllness
    ? Math.max(0, Number(section2.medical.monthlyTreatmentCost) || 0)
    : 0;
  const childrenCost = section3.hasChildren
    ? section3.children.reduce(
        (acc, c) =>
          acc + (c.medical.hasIllness ? Math.max(0, Number(c.medical.monthlyTreatmentCost) || 0) : 0),
        0
      )
    : 0;
  const relativesCost = section4.hasOtherRelatives
    ? section4.relatives.reduce(
        (acc, r) =>
          acc + (r.medical.hasIllness ? Math.max(0, Number(r.medical.monthlyTreatmentCost) || 0) : 0),
        0
      )
    : 0;
  return { breadwinnerCost, totalMedical: breadwinnerCost + childrenCost + relativesCost };
}

export function syncExpensesToSection5(
  section5: SurveySection5HousingFinancials,
  nextItems: SurveyExpenseEntry[],
  touchedKind: MonthlyExpenseKind
): SurveySection5HousingFinancials {
  const updated: SurveySection5HousingFinancials = {
    ...section5,
    expenseItems: nextItems,
  };
  if (touchedKind === 'إيجار السكن الشهري') {
    const rentEntry = nextItems.find((e) => e.kind === 'إيجار السكن الشهري');
    updated.monthlyRentAmount = rentEntry ? rentEntry.monthlyAmount : 0;
  }
  if (touchedKind === 'أقساط وديون معيشية') {
    const debtsEntry = nextItems.find((e) => e.kind === 'أقساط وديون معيشية');
    updated.monthlyDebtsAmount = debtsEntry ? debtsEntry.monthlyAmount : 0;
  }
  return updated;
}
