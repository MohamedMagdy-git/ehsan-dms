'use client';

import React from 'react';
import type {
  SurveyPriorityRating,
  SurveySection1AdminReasons,
  SurveySection6Evaluation,
} from '@/types';
import type { SurveyCompletenessResult } from '@/lib/survey-completeness';
import type { SurveyStepNumber } from '../types';
import { VoiceDictationField } from './voice-dictation-field';
import { Step6CompletenessCard } from './step-6-completeness-card';
import { Step6PriorityScale } from './step-6-priority-scale';
import { Step6SupportCards } from './step-6-support-cards';

export interface Step6AssessmentProps {
  section6: SurveySection6Evaluation;
  onChange: (next: SurveySection6Evaluation) => void;
  section1: SurveySection1AdminReasons;
  netFinancialGap: number;
  completeness: SurveyCompletenessResult;
  onJumpToStep: (step: SurveyStepNumber, fieldId?: string) => void;
}

export function Step6Assessment({
  section6,
  onChange,
  section1,
  netFinancialGap,
  completeness,
  onJumpToStep,
}: Step6AssessmentProps) {
  const isOrphan = section1.needReasons.includes('أيتام');
  const isSick = section1.needReasons.includes('أمراض');
  const suggestedPriority: SurveyPriorityRating =
    isOrphan && isSick
      ? 5
      : isOrphan || (isSick && netFinancialGap >= 1500)
        ? 5
        : netFinancialGap >= 1200 || isSick
          ? 4
          : netFinancialGap >= 600
            ? 3
            : 2;

  return (
    <div className="space-y-4">
      <Step6SupportCards
        section6={section6}
        onChange={onChange}
        netFinancialGap={netFinancialGap}
      />

      <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3.5">
        <VoiceDictationField
          fieldKey="step6_caseSummary"
          fieldId="field-s6-case-summary"
          label="ملخص وصف الحالة"
          required
          multiline
          rows={3}
          value={section6.caseSummaryDescription}
          onChange={(val) => onChange({ ...section6, caseSummaryDescription: val })}
          placeholder="اكتب ملخص المعاينة الميدانية وظروف الأسرة المعيشية والصحية..."
        />

        <VoiceDictationField
          fieldKey="step6_additionalNotes"
          fieldId="field-s6-additional-notes"
          label="ملاحظات وتفاصيل إضافية"
          optionalTag
          multiline
          rows={2}
          value={section6.additionalNotes}
          onChange={(val) => onChange({ ...section6, additionalNotes: val })}
          placeholder="أي ملاحظات أو توصيات إضافية..."
        />
      </div>

      <Step6PriorityScale
        priorityRating={section6.priorityRating}
        suggestedPriority={suggestedPriority}
        needReasons={section1.needReasons}
        onChange={(rating) => onChange({ ...section6, priorityRating: rating })}
      />

      <Step6CompletenessCard completeness={completeness} onJumpToStep={onJumpToStep} />
    </div>
  );
}
