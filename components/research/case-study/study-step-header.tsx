'use client';

import React from 'react';
import { ArrowRight, WifiOff, X } from 'lucide-react';

export interface StudyStepHeaderProps {
  currentStep: number;
  totalSteps: number;
  sectionTitle: string;
  isSuccessSubmitted: boolean;
  isOnline?: boolean;
  lastSavedTime?: string | null;
  onBack: () => void;
  onRequestClose: () => void;
}

export function StudyStepHeader({
  currentStep,
  totalSteps,
  sectionTitle,
  isSuccessSubmitted,
  isOnline = true,
  lastSavedTime,
  onBack,
  onRequestClose,
}: StudyStepHeaderProps) {
  const safeTotal = Math.max(1, totalSteps);
  const clampedStep = Math.min(safeTotal, Math.max(1, currentStep));
  const progressPercent = isSuccessSubmitted
    ? 100
    : Math.round((clampedStep / safeTotal) * 100);
  const showBackArrow = !isSuccessSubmitted && clampedStep > 1;

  return (
    <header className="bg-white border-b border-slate-100 shrink-0 select-none" dir="rtl">
      <div className="px-4 pt-3 pb-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={showBackArrow ? onBack : onRequestClose}
          aria-label={showBackArrow ? 'العودة للخطوة السابقة' : 'إغلاق الاستمارة'}
          title={showBackArrow ? 'الخطوة السابقة' : 'إغلاق'}
          className="w-9 h-9 rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
        >
          {showBackArrow ? <ArrowRight size={17} /> : <X size={17} />}
        </button>

        <div className="min-w-0 flex flex-col items-center justify-center text-center">
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {isSuccessSubmitted
              ? 'اكتملت الاستمارة'
              : `الخطوة ${clampedStep} من ${safeTotal}`}
          </span>

          {!isSuccessSubmitted && (!isOnline || lastSavedTime) && (
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 tabular-nums mt-0.5">
              {!isOnline ? (
                <>
                  <WifiOff size={11} className="text-slate-400 shrink-0" />
                  <span>دون اتصال · الحفظ محلياً</span>
                </>
              ) : (
                <span>حُفظ تلقائياً {lastSavedTime}</span>
              )}
            </span>
          )}
        </div>

        <span className="rounded-full bg-[#005756]/[0.08] text-[#005756] text-xs font-semibold px-3 py-1 truncate max-w-[140px] sm:max-w-[200px] shrink-0">
          {isSuccessSubmitted ? 'تم الحفظ' : sectionTitle}
        </span>
      </div>

      <div className="px-4 pb-2.5">
        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="نسبة التقدم في الاستمارة"
          className="h-1 w-full bg-slate-100 rounded-full overflow-hidden"
        >
          <div
            className="h-full bg-[#005756] rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </header>
  );
}
