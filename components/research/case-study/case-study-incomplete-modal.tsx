'use client';

import React, { useMemo } from 'react';
import { AlertCircle, ArrowLeft, Save, Send } from 'lucide-react';
import type { SurveyCompletenessResult } from '@/lib/survey-completeness';
import type { SurveyStepNumber } from './types';
import { extractMissingSurveyEntries } from './utils/live-completeness';

export interface CaseStudyIncompleteModalProps {
  isOpen: boolean;
  completeness: SurveyCompletenessResult;
  onJumpToField?: (step: SurveyStepNumber, fieldId?: string) => void;
  onSaveAsDraft: () => void;
  onSubmitWithMissing: () => void;
  onCancel: () => void;
}

export function CaseStudyIncompleteModal({
  isOpen,
  completeness,
  onJumpToField,
  onSaveAsDraft,
  onSubmitWithMissing,
  onCancel,
}: CaseStudyIncompleteModalProps) {
  const missingEntries = useMemo(
    () => extractMissingSurveyEntries(completeness),
    [completeness]
  );

  if (!isOpen) return null;

  return (
    <div
      className="absolute inset-0 z-30 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-4 text-right">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <AlertCircle size={18} />
          </div>
          <div className="space-y-1 min-w-0">
            <h4 className="text-sm font-bold text-slate-900">
              توجد نواقص في الاستمارة ({completeness.completenessPercentage}%)
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              يمكنك حفظ العمل كمسودة لاستكماله لاحقاً، أو الانتقال مباشرةً لأي بند ناقص، أو الإرسال الآن مع تثبيت قائمة النواقص:
            </p>
          </div>
        </div>

        <ul className="max-h-44 overflow-y-auto divide-y divide-slate-200/70 border-t border-b border-slate-100 text-xs text-slate-700">
          {missingEntries.map((item) => (
            <li key={item.id} className="py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0" />
                <span className="leading-snug truncate">{item.label}</span>
              </div>
              {onJumpToField && (
                <button
                  type="button"
                  onClick={() => onJumpToField(item.stepNumber, item.fieldId)}
                  className="px-2 py-1 text-[11px] font-semibold text-[var(--brand-primary)] hover:bg-[var(--brand-tint)]/70 rounded-lg inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                >
                  <span>استكمال</span>
                  <ArrowLeft size={11} />
                </button>
              )}
            </li>
          ))}
        </ul>

        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={onSaveAsDraft}
            className="w-full h-10 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Save size={14} />
            <span>حفظ كمسودة واستكمال لاحقاً</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onSubmitWithMissing}
              className="h-10 bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Send size={13} className="text-[var(--brand-primary)]" />
              <span>إرسال للمشرف بالنواقص</span>
            </button>

            <button
              type="button"
              onClick={onCancel}
              className="h-10 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              العودة للمراجعة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
