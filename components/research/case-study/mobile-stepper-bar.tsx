'use client';

import React from 'react';
import { Check } from 'lucide-react';
import type { UnifiedMobileSurveyData } from '@/types';
import { SURVEY_STEP_ITEMS, TOTAL_QUESTIONS, type SurveyStepNumber } from './types';
import { isSurveySectionCompleted } from './utils/validation';

interface MobileStepperBarProps {
  currentStep: number;
  visitedSteps: Set<number>;
  survey: UnifiedMobileSurveyData;
  onSelectStep: (step: SurveyStepNumber) => void;
}

export function MobileStepperBar({
  currentStep,
  visitedSteps,
  survey,
  onSelectStep,
}: MobileStepperBarProps) {
  const activeStep =
    SURVEY_STEP_ITEMS.find((s) => s.id === currentStep) || SURVEY_STEP_ITEMS[0];
  const progressPercent = Math.round((currentStep / TOTAL_QUESTIONS) * 100);

  return (
    <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2 shrink-0 space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-800 truncate">{activeStep.shortTitle}</span>
        <span className="text-[11px] font-semibold text-[var(--brand-primary)] tabular-nums shrink-0">
          القسم {currentStep} من {TOTAL_QUESTIONS}
        </span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-[var(--brand-primary)] rounded-full transition-all duration-200"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="grid grid-cols-6 gap-1 pt-0.5">
        {SURVEY_STEP_ITEMS.map((item) => {
          const active = currentStep === item.id;
          const isCompleted =
            visitedSteps.has(item.id) && isSurveySectionCompleted(item.id, survey);

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectStep(item.id)}
              aria-label={item.shortTitle}
              className={`h-7 rounded-md text-[11px] font-bold tabular-nums border transition-colors cursor-pointer flex items-center justify-center gap-0.5 ${
                active
                  ? 'bg-[var(--brand-tint)] border-[var(--brand-primary)] text-[var(--brand-primary)]'
                  : isCompleted
                    ? 'bg-slate-50 border-[var(--brand-primary)]/40 text-[var(--brand-primary)]'
                    : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
              }`}
            >
              {isCompleted && !active ? <Check size={11} /> : <span>{item.id}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
