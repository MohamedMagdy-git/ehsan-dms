'use client';

import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type { CoreDocumentsStats, SurveyCompletenessResult } from '@/lib/survey-completeness';

interface ReviewSummaryMetricsProps {
  calculatedGap: number;
  householdCount: number;
  coreDocs: CoreDocumentsStats;
  surveyComp: SurveyCompletenessResult;
  housingType: string;
  isRentHousing: boolean;
  rentMonthlyAmount: number;
  onOpenFullSurvey: (filter: 'all' | 'missing') => void;
  onOpenReturnWithMissing: () => void;
}

export function ReviewSummaryMetrics({
  calculatedGap,
  householdCount,
  coreDocs,
  surveyComp,
  housingType,
  isRentHousing,
  rentMonthlyAmount,
  onOpenFullSurvey,
  onOpenReturnWithMissing,
}: ReviewSummaryMetricsProps) {
  const missingCount = surveyComp.missingItems.length;

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/70">
          <span className="block text-[11px] text-slate-500 font-medium">العجز الشهري المحسوب</span>
          <span className="block text-sm sm:text-base font-bold text-slate-900 tabular-nums mt-0.5">
            {calculatedGap.toLocaleString('en-US')} ج.م
          </span>
        </div>

        <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/70">
          <span className="block text-[11px] text-slate-500 font-medium">أفراد الأسرة</span>
          <span className="block text-sm sm:text-base font-bold text-slate-900 tabular-nums mt-0.5">
            {householdCount} أفراد
          </span>
        </div>

        <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/70">
          <span className="block text-[11px] text-slate-500 font-medium">الأوراق الأساسية</span>
          <span className="block text-xs sm:text-sm font-bold text-slate-900 tabular-nums mt-1">
            {coreDocs.completed}/{coreDocs.total} ({coreDocs.percentage}%)
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenFullSurvey('all')}
          className="p-3 bg-slate-50/80 hover:bg-slate-100/80 rounded-xl border border-slate-200/70 hover:border-[var(--brand-primary)]/40 flex flex-col justify-between text-right transition-colors cursor-pointer"
          title="عرض إجابات الاستمارة الموحدة كاملة"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="block text-[11px] text-slate-500 font-medium truncate">
              اكتمال الاستمارة
            </span>
            <span className={`text-[10px] ${surveyComp.statusBadge.badgeClass}`}>
              {surveyComp.statusBadge.label}
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className="text-sm sm:text-base font-bold tabular-nums text-slate-900">
              {surveyComp.completenessPercentage}%
            </span>
            <span className="text-[10px] text-slate-400 tabular-nums">
              {surveyComp.completedFields}/{surveyComp.totalFields}
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden mt-1">
            <div
              style={{ width: `${surveyComp.completenessPercentage}%` }}
              className={`h-full rounded-full transition-all ${surveyComp.statusBadge.barClass}`}
            />
          </div>
        </button>

        <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/70 col-span-2 sm:col-span-1">
          <span className="block text-[11px] text-slate-500 font-medium">نوع السكن</span>
          <span className="block text-xs font-bold text-slate-800 truncate mt-1">
            {housingType}
            {isRentHousing && rentMonthlyAmount > 0
              ? ` (${rentMonthlyAmount.toLocaleString('en-US')} ج.م)`
              : ''}
          </span>
        </div>
      </div>

      {!surveyComp.isComplete && (
        <div className="p-3.5 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
              <AlertTriangle size={15} className="text-amber-700 shrink-0" />
              <span>النواقص الفعلية في الاستمارة الموحدة ({missingCount})</span>
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => onOpenFullSurvey('missing')}
                className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-100 text-[var(--brand-primary)] rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
              >
                عرض النواقص في الاستمارة
              </button>
              <button
                type="button"
                onClick={onOpenReturnWithMissing}
                className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
              >
                إرجاع النواقص للباحث
              </button>
            </div>
          </div>

          <ul className="divide-y divide-slate-200/70 bg-white border border-slate-200/80 rounded-lg text-xs">
            {surveyComp.missingItems.map((item, idx) => (
              <li key={idx} className="px-3 py-2 flex items-center justify-between gap-2">
                <span className="text-slate-800 font-medium">
                  <span className="text-slate-400 tabular-nums ml-1.5">{idx + 1}.</span>
                  {item}
                </span>
                <span className="text-[11px] font-semibold text-amber-700 shrink-0">ناقص</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
