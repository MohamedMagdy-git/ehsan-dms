'use client';

import React from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Save } from 'lucide-react';
import { SURVEY_TERM_LABELS } from '@/lib/survey-constants';
import type { UnifiedSurveyMode } from './types';

export interface CaseStudyFooterNavProps {
  mode: UnifiedSurveyMode;
  isSuccessSubmitted: boolean;
  currentQuestion: number;
  totalQuestions: number;
  netFinancialGap?: number;
  onPrev: () => void;
  onNext: () => void;
  onRequestClose: () => void;
  onSaveDraft: () => void;
  onFinalSubmit: (e: React.FormEvent) => void;
}

export function CaseStudyFooterNav({
  mode,
  isSuccessSubmitted,
  currentQuestion,
  totalQuestions,
  netFinancialGap,
  onPrev,
  onNext,
  onRequestClose,
  onSaveDraft,
  onFinalSubmit,
}: CaseStudyFooterNavProps) {
  if (isSuccessSubmitted) return null;

  const isEdit = mode === 'edit';
  const isLastStep = currentQuestion >= totalQuestions;
  const showFinancialGap = currentQuestion >= 5 && typeof netFinancialGap === 'number';

  return (
    <div className="sticky bottom-0 bg-white/95 backdrop-blur-sm border-t border-slate-100 p-3 sm:px-5 z-10 shrink-0">
      {showFinancialGap && (
        <div className="flex sm:hidden items-center justify-between text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200/80 mb-2">
          <span>{SURVEY_TERM_LABELS.monthlyDeficit}:</span>
          <strong className="font-bold text-[#005756] tabular-nums">
            {netFinancialGap.toLocaleString('en-US')} ج.م
          </strong>
        </div>
      )}

      <div className="flex items-center gap-2 w-full">
        {currentQuestion > 1 ? (
          <button
            type="button"
            onClick={onPrev}
            aria-label="الخطوة السابقة"
            className="h-11 sm:h-10 px-3 sm:px-4 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
          >
            <ArrowRight size={15} className="shrink-0" />
            <span className="hidden sm:inline">السابق</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onRequestClose}
            className="hidden sm:inline-flex items-center justify-center h-10 px-3.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl text-xs font-medium transition-colors cursor-pointer shrink-0"
          >
            إلغاء
          </button>
        )}

        <div className="flex items-center gap-2 flex-1 sm:flex-initial sm:ms-auto">
          {showFinancialGap && (
            <span className="hidden sm:inline-flex lg:hidden items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-600 tabular-nums shrink-0">
              <span>{SURVEY_TERM_LABELS.monthlyDeficit}:</span>
              <strong className="text-[#005756] font-bold">
                {netFinancialGap.toLocaleString('en-US')} ج.م
              </strong>
            </span>
          )}

          {!isEdit && (
            <button
              type="button"
              onClick={onSaveDraft}
              className="h-11 sm:h-10 px-3.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded-xl flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
            >
              <Save size={14} className="text-[#005756] shrink-0" />
              <span className="sm:hidden">مسودة</span>
              <span className="hidden sm:inline">حفظ كمسودة</span>
            </button>
          )}

          {isEdit && !isLastStep && (
            <button
              type="button"
              onClick={onFinalSubmit}
              className="h-11 sm:h-10 px-3.5 bg-white border border-[#005756]/40 hover:bg-[#005756]/5 text-[#005756] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
            >
              <Save size={14} className="shrink-0" />
              <span>حفظ التعديلات</span>
            </button>
          )}

          {!isLastStep ? (
            <button
              type="button"
              onClick={onNext}
              className="flex-1 sm:flex-initial sm:px-6 h-11 sm:h-10 bg-[#005756] hover:bg-[#004746] active:scale-[0.98] text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
            >
              <span>حفظ ومتابعة</span>
              <ArrowLeft size={15} className="shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onFinalSubmit}
              className="flex-1 sm:flex-initial sm:px-6 h-11 sm:h-10 bg-[#005756] hover:bg-[#004746] active:scale-[0.98] text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
            >
              <CheckCircle2 size={15} className="shrink-0" />
              <span>{isEdit ? 'حفظ التعديلات' : 'إرسال للمراجعة'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
