'use client';

import React, { useMemo } from 'react';
import { ArrowLeft, CheckCircle2, ClipboardList } from 'lucide-react';
import type { SurveyCompletenessResult } from '@/lib/survey-completeness';
import type { SurveyStepNumber } from '../types';
import { extractMissingSurveyEntries } from '../utils/live-completeness';

export interface Step6CompletenessCardProps {
  completeness: SurveyCompletenessResult;
  onJumpToStep: (step: SurveyStepNumber, fieldId?: string) => void;
}

export function Step6CompletenessCard({
  completeness,
  onJumpToStep,
}: Step6CompletenessCardProps) {
  const missingEntries = useMemo(
    () => extractMissingSurveyEntries(completeness),
    [completeness]
  );

  const isComplete = missingEntries.length === 0;
  const hasCriticalMissing = completeness.completenessPercentage < 60;

  if (isComplete) {
    return (
      <div className="bg-emerald-50/40 border border-emerald-200/60 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800">
                تم استيفاء كافة بيانات ومتطلبات البحث الميداني بنجاح
              </p>
              <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                تم استيفاء {completeness.completedFields} من أصل {completeness.totalFields} بنداً مطلوباً
              </p>
            </div>
          </div>

          <span className="text-sm font-bold text-[#005756] tabular-nums shrink-0">
            100%
          </span>
        </div>

        <div className="w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden">
          <div className="h-full rounded-full bg-[#005756] w-full transition-all duration-300" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border p-4 sm:p-5 ${
        hasCriticalMissing
          ? 'border-amber-200/60 bg-amber-50/30'
          : 'border-slate-200/80 bg-slate-50/70'
      }`}
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <ClipboardList size={17} className="text-[#005756] shrink-0" />
            <div className="min-w-0">
              <h4 className="text-sm font-semibold text-slate-800 tabular-nums">
                النواقص المتبقية ({missingEntries.length})
              </h4>
              <p className="text-xs text-slate-500 tabular-nums">
                تم استيفاء {completeness.completedFields} من أصل {completeness.totalFields} بنداً مطلوباً
              </p>
            </div>
          </div>

          <span className="text-sm font-bold text-[#005756] tabular-nums shrink-0">
            {completeness.completenessPercentage}%
          </span>
        </div>

        <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-[#005756] transition-all duration-300"
            style={{ width: `${completeness.completenessPercentage}%` }}
          />
        </div>
      </div>

      <ul className="divide-y divide-slate-200/60 mt-3 pt-2 border-t border-slate-200/60">
        {missingEntries.map((item) => (
          <li
            key={item.id}
            className="py-2.5 flex items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500/85 mt-2 shrink-0" />
              <div className="min-w-0">
                <span className="block text-sm font-medium text-slate-800 leading-snug">
                  {item.label}
                </span>
                <span className="block text-xs text-slate-500 tabular-nums mt-0.5">
                  القسم {item.stepNumber} · {item.stepTitle}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onJumpToStep(item.stepNumber, item.fieldId)}
              className="text-[#005756] hover:bg-[#005756]/10 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span>استكمال</span>
              <ArrowLeft size={14} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
