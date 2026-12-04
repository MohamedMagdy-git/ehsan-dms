'use client';

import React, { useMemo } from 'react';
import type {
  SurveySection2Breadwinner,
  SurveySection3Children,
  SurveySection4Relatives,
  SurveySection5HousingFinancials,
} from '@/types';
import { computeSurveyFinancialSummary } from '../utils/validation';
import { Step5HousingBlock } from './step-5-housing-block';
import { Step5IncomeExpatBlock } from './step-5-income-expat-block';
import { Step5ExpensesCards } from './step-5-expenses-cards';
import { Step5DebtsAssetsBlock } from './step-5-debts-assets-block';
import { Step5FinancialSummaryCard } from './step-5-financial-summary-card';

export interface Step5HousingFinanceProps {
  section5: SurveySection5HousingFinancials;
  onChange: (next: SurveySection5HousingFinancials) => void;
  section2: SurveySection2Breadwinner;
  section3: SurveySection3Children;
  section4: SurveySection4Relatives;
  isCapturingGps: boolean;
  onCaptureGps: () => void;
  onClearGps: () => void;
}

export function Step5HousingFinance({
  section5,
  onChange,
  section2,
  section3,
  section4,
  isCapturingGps,
  onCaptureGps,
  onClearGps,
}: Step5HousingFinanceProps) {
  const financialSummary = useMemo(
    () =>
      computeSurveyFinancialSummary({
        section2,
        section3,
        section4,
        section5,
      }),
    [section2, section3, section4, section5]
  );

  return (
    <div className="space-y-4">
      <Step5HousingBlock
        section5={section5}
        onChange={onChange}
        isCapturingGps={isCapturingGps}
        onCaptureGps={onCaptureGps}
        onClearGps={onClearGps}
      />

      <Step5IncomeExpatBlock
        section5={section5}
        onChange={onChange}
        section2={section2}
        section3={section3}
        section4={section4}
      />

      <Step5ExpensesCards
        section5={section5}
        section2={section2}
        section3={section3}
        section4={section4}
        onChange={onChange}
      />

      <Step5DebtsAssetsBlock section5={section5} onChange={onChange} />

      <Step5FinancialSummaryCard
        totalIncome={financialSummary.totalIncome}
        totalExpenses={financialSummary.totalExpenses}
        netFinancialGap={financialSummary.netFinancialGap}
      />
    </div>
  );
}
