'use client';

import React from 'react';
import { Save } from 'lucide-react';
import { useResearcherOverlayHistory } from './researcher-history';

export interface CloseConfirmModalProps {
  isOpen: boolean;
  currentStep: number;
  totalSteps: number;
  onSaveAndExit: () => void;
  onContinue: () => void;
  onDiscardAndExit: () => void;
}

export function CloseConfirmModal({
  isOpen,
  currentStep,
  totalSteps,
  onSaveAndExit,
  onContinue,
  onDiscardAndExit,
}: CloseConfirmModalProps) {
  useResearcherOverlayHistory('intake-close-confirm', isOpen, onContinue);

  if (!isOpen) return null;

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="researcher-close-confirm-title"
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
      onClick={onContinue}
    >
      <div
        className="bg-white rounded-3xl p-6 max-w-sm w-full border border-slate-200/80 relative overflow-hidden text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_top,rgba(0,87,86,0.14)_0%,rgba(0,87,86,0.04)_48%,transparent_75%)]"
        />

        <div className="relative z-10 mx-auto w-14 h-14 rounded-full bg-white shadow-[0_8px_24px_rgba(15,23,42,0.06)] border border-slate-100/80 flex items-center justify-center mb-4">
          <Save className="w-6 h-6 text-[#005756]" />
        </div>

        <h4
          id="researcher-close-confirm-title"
          className="relative z-10 font-bold text-slate-800 text-base mb-1.5"
        >
          هل تريد حفظ المسودة قبل الإغلاق؟
        </h4>
        <p className="relative z-10 text-xs text-slate-500 leading-relaxed px-2 mb-5 tabular-nums">
          وصلت إلى الخطوة {currentStep} من {totalSteps}. عند الإغلاق سيتم الاحتفاظ ببياناتك تلقائياً لاستكمالها لاحقاً.
        </p>

        <div className="relative z-10 space-y-2.5">
          <button
            type="button"
            onClick={onSaveAndExit}
            className="w-full h-12 rounded-2xl bg-[#005756] hover:bg-[#004746] text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save size={16} />
            <span>حفظ المسودة والخروج</span>
          </button>

          <button
            type="button"
            onClick={onContinue}
            className="w-full h-11 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium text-sm transition-colors cursor-pointer flex items-center justify-center"
          >
            <span>متابعة الاستمارة</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onDiscardAndExit}
          className="relative z-10 text-xs text-slate-500 hover:text-slate-800 transition-colors py-1.5 cursor-pointer font-medium mt-3 inline-block"
        >
          حذف المسودة والخروج
        </button>
      </div>
    </div>
  );
}
