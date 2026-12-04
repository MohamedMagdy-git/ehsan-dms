'use client';

import React from 'react';

interface ReviewStatsStripProps {
  pendingCount: number;
  readyForApprovalCount: number;
  needsRevisionCount: number;
  totalPendingGap: number;
  averagePendingGap: number;
  attachmentCompletionRate: number;
  overallSurveyCompleteness: {
    percentage: number;
    completed: number;
    total: number;
  };
}

function formatReadyCasesFooter(count: number): string {
  if (count === 0) return 'بانتظار مراجعتك';
  if (count === 1) return 'حالة واحدة جاهزة للاعتماد';
  if (count === 2) return 'حالتان جاهزتان للاعتماد';
  if (count >= 3 && count <= 10) return `${count} حالات جاهزة للاعتماد`;
  return `${count} حالة جاهزة للاعتماد`;
}

export function ReviewStatsStrip({
  pendingCount,
  readyForApprovalCount,
  needsRevisionCount,
  totalPendingGap,
  averagePendingGap,
  attachmentCompletionRate,
  overallSurveyCompleteness,
}: ReviewStatsStripProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">قيد المراجعة</span>
        <span className="text-xl font-bold text-slate-800 tabular-nums leading-none">
          {pendingCount}
        </span>
        <span className="text-[11px] text-slate-400 tabular-nums truncate">
          {formatReadyCasesFooter(readyForApprovalCount)}
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col justify-between gap-2">
        <span
          className={`text-xs font-medium ${
            needsRevisionCount > 0 ? 'text-amber-700' : 'text-slate-500'
          }`}
        >
          استكمال البيانات
        </span>
        <span
          className={`text-xl font-bold tabular-nums leading-none ${
            needsRevisionCount > 0 ? 'text-amber-700' : 'text-slate-800'
          }`}
        >
          {needsRevisionCount}
        </span>
        <span className="text-[11px] text-slate-400 truncate">بانتظار تعديل الباحث</span>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">إجمالي العجز الشهري</span>
        <span className="text-xl font-bold text-slate-800 tabular-nums leading-none">
          {totalPendingGap.toLocaleString('en-US')} ج.م
        </span>
        <span className="text-[11px] text-slate-400 tabular-nums truncate">
          متوسط {averagePendingGap.toLocaleString('en-US')} ج.م للحالة
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">اكتمال الأوراق</span>
          <span className="text-[11px] text-slate-400 tabular-nums">4 أوراق</span>
        </div>
        <span className="text-xl font-bold text-slate-800 tabular-nums leading-none">
          {attachmentCompletionRate}%
        </span>
        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            style={{ width: `${attachmentCompletionRate}%` }}
            className="h-full rounded-full bg-[var(--brand-primary)] transition-all duration-300"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col justify-between gap-2 col-span-2 sm:col-span-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 truncate">اكتمال الاستمارة</span>
          <span className="text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
            {overallSurveyCompleteness.completed}/{overallSurveyCompleteness.total}
          </span>
        </div>
        <span className="text-xl font-bold text-slate-800 tabular-nums leading-none">
          {overallSurveyCompleteness.percentage}%
        </span>
        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            style={{ width: `${overallSurveyCompleteness.percentage}%` }}
            className={`h-full rounded-full transition-all duration-300 ${
              overallSurveyCompleteness.percentage === 100
                ? 'bg-[var(--brand-primary)]'
                : 'bg-slate-500'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
