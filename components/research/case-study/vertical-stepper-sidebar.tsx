'use client';

import React from 'react';
import type { UnifiedMobileSurveyData } from '@/types';
import { SURVEY_TERM_LABELS } from '@/lib/survey-constants';
import { CalmStepIndicator } from '@/components/ui/calm-step-indicator';
import { SURVEY_STEP_ITEMS, type SurveyStepNumber } from './types';
import { isSurveySectionCompleted } from './utils/validation';
import type { LiveStudyEvaluation } from './utils/study-validation';

interface VerticalStepperSidebarProps {
  currentStep: number;
  visitedSteps: Set<number>;
  survey: UnifiedMobileSurveyData;
  liveEvaluation: LiveStudyEvaluation;
  onSelectStep: (step: SurveyStepNumber) => void;
}

export function VerticalStepperSidebar({
  currentStep,
  visitedSteps,
  survey,
  liveEvaluation,
  onSelectStep,
}: VerticalStepperSidebarProps) {
  const isStepVerifiedComplete = (stepId: SurveyStepNumber) =>
    visitedSteps.has(stepId) && isSurveySectionCompleted(stepId, survey);

  const completedCount = SURVEY_STEP_ITEMS.filter((item) =>
    isStepVerifiedComplete(item.id)
  ).length;

  return (
    <aside className="hidden md:flex md:w-64 shrink-0 border-l border-slate-200 bg-slate-50/70 flex-col justify-between p-4 select-none">
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-200/70">
          <span className="text-xs font-bold text-slate-800">أقسام الاستمارة</span>
          <span className="text-[11px] font-semibold text-[var(--brand-primary)] tabular-nums">
            {completedCount} / {SURVEY_STEP_ITEMS.length}
          </span>
        </div>

        <nav className="space-y-1.5 pt-1" aria-label="أقسام البحث الميداني">
          {SURVEY_STEP_ITEMS.map((item) => {
            const isActive = currentStep === item.id;
            const isCompleted = isStepVerifiedComplete(item.id);

            const stateClass = isActive
              ? 'text-[#005756] font-semibold bg-[#005756]/5'
              : isCompleted
                ? 'text-slate-500 font-medium hover:text-slate-700'
                : 'text-slate-600 hover:bg-slate-50';

            return (
              <button
                key={item.id}
                type="button"
                dir="rtl"
                onClick={() => onSelectStep(item.id)}
                className={`flex items-center gap-3 px-3 py-2 w-full text-right transition-all rounded-lg cursor-pointer ${stateClass}`}
              >
                <CalmStepIndicator
                  isCompleted={isCompleted}
                  isActive={isActive}
                  stepNumber={item.id}
                />

                <span className="text-xs leading-snug truncate">{item.shortTitle}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="hidden lg:block p-3 rounded-xl bg-white border border-slate-200 space-y-2.5">
        <div className="space-y-0.5">
          <span className="text-[11px] text-slate-500 block">
            {SURVEY_TERM_LABELS.monthlyDeficit}
          </span>
          <span className="text-sm font-bold text-[#005756] tabular-nums block">
            {liveEvaluation.netFinancialGap.toLocaleString('en-US')} ج.م / شهرياً
          </span>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-500">الأولوية المبدئية</span>
          <span className="text-xs font-bold text-slate-800 tabular-nums">
            {liveEvaluation.totalScore} / 100
          </span>
        </div>

        <div>
          <span className={liveEvaluation.priorityMeta.badgeClassName}>
            <span className={liveEvaluation.priorityMeta.dotClassName} />
            <span>{liveEvaluation.priorityMeta.badgeText}</span>
          </span>
        </div>
      </div>
    </aside>
  );
}
