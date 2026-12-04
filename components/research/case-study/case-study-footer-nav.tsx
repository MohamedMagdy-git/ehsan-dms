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

  return (
    <div className="bg-slate-50 px-4 sm:px-5 py-3 border-t border-slate-200 shrink-0 flex flex-wrap items-center justify-between gap-2.5">
      {currentQuestion > 1 ? (
        <button
          type="button"
          onClick={onPrev}
          className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <ArrowRight size={15} />
          <span>السابق</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onRequestClose}
          className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
        >
          إلغاء
        </button>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        {typeof netFinancialGap === 'number' && (
          <span className="inline-flex lg:hidden items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-600 tabular-nums">
            <span>{SURVEY_TERM_LABELS.monthlyDeficit}:</span>
            <strong className="text-[var(--brand-primary)] font-bold">
              {netFinancialGap.toLocaleString('en-US')} ج.م
            </strong>
          </span>
        )}
        {!isEdit && (
          <button
            type="button"
            onClick={onSaveDraft}
            className="px-3.5 sm:px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Save size={14} className="text-[var(--brand-primary)]" />
            <span>حفظ كمسودة</span>
          </button>
        )}

        {isEdit && !isLastStep && (
          <button
            type="button"
            onClick={onFinalSubmit}
            className="px-4 py-2.5 bg-white border border-[var(--brand-primary)]/40 hover:bg-[var(--brand-tint)] text-[var(--brand-primary)] rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Save size={14} />
            <span>حفظ التعديلات</span>
          </button>
        )}

        {!isLastStep ? (
          <button
            type="button"
            onClick={onNext}
            className="px-5 sm:px-6 py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] active:scale-[0.98] text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <span>حفظ ومتابعة</span>
            <ArrowLeft size={15} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onFinalSubmit}
            className="px-5 sm:px-6 py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] active:scale-[0.98] text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 size={15} />
            <span>{isEdit ? 'حفظ التعديلات' : 'إرسال للمراجعة'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
