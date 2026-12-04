'use client';

import React from 'react';
import { Check, Circle } from 'lucide-react';
import type { UnifiedMobileSurveyData } from '@/types';
import { SURVEY_TERM_LABELS } from '@/lib/survey-constants';
import { SURVEY_STEP_ITEMS, type SurveyStepNumber } from './types';
import { isSurveySectionCompleted } from './utils/validation';

interface VerticalStepperSidebarProps {
  currentStep: number;
  visitedSteps: Set<number>;
  survey: UnifiedMobileSurveyData;
  netFinancialGap: number;
  onSelectStep: (step: SurveyStepNumber) => void;
}

export function VerticalStepperSidebar({
  currentStep,
  visitedSteps,
  survey,
  netFinancialGap,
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

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectStep(item.id)}
                className={`w-full px-3 py-2.5 rounded-xl border text-right transition-colors cursor-pointer flex items-center gap-2.5 ${
                  isActive
                    ? 'bg-[var(--brand-tint)] border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold'
                    : 'bg-white border-slate-200/80 text-slate-700 hover:bg-slate-100/80 font-medium'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-[10px] ${
                    isActive
                      ? 'bg-[var(--brand-primary)] text-white'
                      : isCompleted
                        ? 'bg-[var(--brand-tint)] border border-[var(--brand-primary)]/40 text-[var(--brand-primary)]'
                        : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {isCompleted && !isActive ? (
                    <Check size={11} />
                  ) : isActive ? (
                    <span className="w-2 h-2 rounded-full bg-white" />
                  ) : (
                    <Circle size={9} />
                  )}
                </span>

                <span className="text-xs leading-snug truncate">{item.shortTitle}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="hidden lg:block p-3 rounded-xl bg-white border border-slate-200 space-y-1">
        <span className="text-[11px] text-slate-500 block">
          {SURVEY_TERM_LABELS.monthlyDeficit}
        </span>
        <span className="text-sm font-bold text-[var(--brand-primary)] tabular-nums block">
          {netFinancialGap.toLocaleString('en-US')} ج.م / شهرياً
        </span>
      </div>
    </aside>
  );
}
