'use client';

import React from 'react';
import { ArrowLeft, RotateCcw, ShieldCheck } from 'lucide-react';

interface CasesPendingReviewBannerProps {
  pendingReviewCount: number;
  pendingOnlyCount: number;
  revisionCount: number;
  isFilteredToAwaiting: boolean;
  onToggleFilter: () => void;
}

export function CasesPendingReviewBanner({
  pendingReviewCount,
  pendingOnlyCount,
  revisionCount,
  isFilteredToAwaiting,
  onToggleFilter,
}: CasesPendingReviewBannerProps) {
  if (pendingReviewCount <= 0 && !isFilteredToAwaiting) return null;

  const countLabel =
    pendingReviewCount === 1
      ? 'حالة واحدة'
      : pendingReviewCount === 2
        ? 'حالتان'
        : pendingReviewCount <= 10
          ? `${pendingReviewCount} حالات`
          : `${pendingReviewCount} حالة`;

  return (
    <div className="bg-[var(--brand-primary)]/[0.03] border border-[var(--brand-tint-border)] rounded-2xl p-4 shadow-none flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-7 h-7 rounded-lg bg-[var(--brand-tint)] text-[var(--brand-primary)] flex items-center justify-center shrink-0">
          <ShieldCheck size={15} className="shrink-0" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center flex-wrap gap-2">
            <span className="text-sm font-bold text-slate-800">حالات بانتظار الاعتماد</span>
            <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-semibold text-[#005756] bg-[#005756]/[0.08] backdrop-blur-sm border border-[#005756]/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)] select-none tabular-nums">
              {countLabel}
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1 tabular-nums">
            توجد حالات جديدة بانتظار مراجعتك لاعتمادها.
            {revisionCount > 0 && (
              <span className="text-slate-500">
                {' '}({pendingOnlyCount} قيد المراجعة · {revisionCount} استكمال البيانات)
              </span>
            )}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onToggleFilter}
        className={
          isFilteredToAwaiting
            ? 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80 text-xs font-semibold px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 shadow-none transition-colors duration-150 shrink-0 whitespace-nowrap cursor-pointer'
            : 'bg-[#005756] hover:bg-[#004746] text-white text-xs font-semibold px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 shadow-xs transition-all duration-150 shrink-0 whitespace-nowrap cursor-pointer'
        }
      >
        {isFilteredToAwaiting ? (
          <>
            <RotateCcw size={13} className="text-slate-400 shrink-0" />
            <span>عرض كل الحالات</span>
          </>
        ) : (
          <>
            <span>مراجعة الآن</span>
            <ArrowLeft size={14} className="text-white shrink-0" />
          </>
        )}
      </button>
    </div>
  );
}
