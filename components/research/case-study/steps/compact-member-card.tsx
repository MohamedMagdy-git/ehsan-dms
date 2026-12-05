'use client';

import React from 'react';
import { Baby, Pencil, User, X } from 'lucide-react';

export interface CompactMemberCardProps {
  id?: string;
  index: number;
  variant: 'child' | 'resident';
  name: string;
  age: number | null;
  relation?: string;
  educationLabel: string;
  workLabel: string;
  hasIllness: boolean | null;
  diseases?: string[];
  isComplete: boolean;
  missingHint?: string;
  onEdit: () => void;
  onRemove: () => void;
}

export function CompactMemberCard({
  id,
  index,
  variant,
  name,
  age,
  relation,
  educationLabel,
  workLabel,
  hasIllness,
  diseases = [],
  isComplete,
  missingHint,
  onEdit,
  onRemove,
}: CompactMemberCardProps) {
  const Icon = variant === 'child' ? Baby : User;
  const fallbackTitle =
    variant === 'child'
      ? `الابن / الابنة رقم ${index + 1}`
      : `الفرد المقيم رقم ${index + 1}`;
  const displayName = name.trim() || fallbackTitle;
  const healthLabel =
    hasIllness === null
      ? 'الحالة الصحية غير محددة'
      : hasIllness
        ? diseases.length > 0
          ? `مرض مزمن: ${diseases.slice(0, 2).join('، ')}`
          : 'يعاني من مرض مزمن'
        : 'سليم صحياً';

  return (
    <div
      id={id}
      className={`rounded-xl border p-3.5 bg-white transition-all flex items-start sm:items-center justify-between gap-3 ${
        isComplete
          ? 'border-slate-200/90 hover:border-slate-300'
          : 'border-amber-200/90 hover:border-amber-300'
      }`}
    >
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200/80 text-slate-600 flex items-center justify-center shrink-0">
            <Icon size={16} />
          </span>

          <div className="min-w-0 flex items-center gap-2 flex-wrap">
            <span
              className={`text-sm font-semibold truncate ${
                name.trim() ? 'text-slate-900' : 'text-amber-700'
              }`}
            >
              {displayName}
            </span>

            {relation && (
              <span className="text-xs text-slate-500 font-medium">
                ({relation})
              </span>
            )}

            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {typeof age === 'number'
                ? `· ${age} ${age === 1 ? 'سنة' : age <= 10 ? 'سنوات' : 'سنة'}`
                : '· السن غير محدد'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap pr-10.5">
          <span className="bg-slate-100 text-slate-700 text-xs px-2.5 py-1 rounded-md font-medium">
            {educationLabel || 'غير محدد'}
          </span>

          <span
            className={`text-xs px-2.5 py-1 rounded-md font-medium border ${
              hasIllness === null
                ? 'bg-slate-100 text-slate-600 border-slate-200/80'
                : hasIllness
                  ? 'bg-rose-50/80 text-rose-700 border-rose-200/70'
                  : 'bg-emerald-50/70 text-emerald-700 border-emerald-200/60'
            }`}
          >
            {healthLabel}
          </span>

          <span className="bg-slate-50 text-slate-600 border border-slate-200/70 text-xs px-2.5 py-1 rounded-md font-medium">
            {workLabel || 'غير محدد'}
          </span>

          {!isComplete && (
            <button
              type="button"
              onClick={onEdit}
              className="bg-amber-50 text-amber-800 border border-amber-200/80 hover:bg-amber-100/80 text-xs px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer"
            >
              {missingHint || 'استكمال البيانات'}
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`تعديل بيانات ${displayName}`}
          title="تعديل البيانات"
          className="h-9 w-9 rounded-lg border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
        >
          <Pencil size={14} />
        </button>

        <button
          type="button"
          onClick={onRemove}
          aria-label={`حذف ${displayName}`}
          title="حذف"
          className="h-9 w-9 rounded-lg border border-slate-200/90 bg-white text-slate-400 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
