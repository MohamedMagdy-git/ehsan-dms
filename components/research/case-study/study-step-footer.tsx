'use client';

import React from 'react';
import { ArrowLeft } from 'lucide-react';
import type { UnifiedSurveyMode } from './types';

export interface StudyStepFooterProps {
  mode: UnifiedSurveyMode;
  isSuccessSubmitted: boolean;
  currentStep: number;
  totalSteps: number;
  isStepOptional: boolean;
  isStepReady: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSkip: () => void;
  onBlockedAttempt?: () => void;
  onFinalSubmit: (e: React.FormEvent) => void;
}

export function StudyStepFooter({
  mode,
  isSuccessSubmitted,
  currentStep,
  totalSteps,
  isStepOptional,
  isStepReady,
  onPrev,
  onNext,
  onSkip,
  onBlockedAttempt,
  onFinalSubmit,
}: StudyStepFooterProps) {
  if (isSuccessSubmitted) return null;

  const isEdit = mode === 'edit';
  const isLastStep = currentStep >= totalSteps;
  const canProceed = isEdit || isStepOptional || isStepReady;

  const showSkipButton = !isLastStep && isStepOptional;
  const showPrevButton = !showSkipButton && currentStep > 1;

  const handlePrimaryClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!canProceed) {
      e.preventDefault();
      onBlockedAttempt?.();
      return;
    }
    if (isLastStep) {
      onFinalSubmit(e);
      return;
    }
    onNext();
  };

  const primaryLabel = isLastStep
    ? isEdit
      ? 'حفظ التعديلات'
      : 'إرسال الدراسة للمراجعة'
    : 'حفظ ومتابعة';

  return (
    <footer
      dir="rtl"
      className="sticky bottom-0 bg-white border-t border-slate-100 px-4 py-3 flex items-center gap-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shrink-0 z-10"
    >
      <button
        type="button"
        onClick={handlePrimaryClick}
        aria-disabled={!canProceed}
        className={`flex-1 h-12 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
          canProceed
            ? 'bg-[#005756] hover:bg-[#004746] text-white cursor-pointer'
            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
        }`}
      >
        <span>{primaryLabel}</span>
        {!isLastStep && <ArrowLeft size={17} className="shrink-0" />}
      </button>

      {showSkipButton && (
        <button
          type="button"
          onClick={onSkip}
          className="h-12 px-5 rounded-2xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-sm font-medium shrink-0 transition-colors cursor-pointer"
        >
          تخطي
        </button>
      )}

      {showPrevButton && (
        <button
          type="button"
          onClick={onPrev}
          className="h-12 px-5 rounded-2xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-sm font-medium shrink-0 transition-colors cursor-pointer"
        >
          السابق
        </button>
      )}
    </footer>
  );
}
