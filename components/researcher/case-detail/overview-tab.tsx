'use client';

import React, { useState } from 'react';
import { Calendar, ChevronDown, ChevronUp, FileText, Home, IdCard, MapPin, Tag, Wallet } from 'lucide-react';
import { formatEgp, type CaseDetailViewModel } from './detail-helpers';

interface OverviewTabProps {
  overview: CaseDetailViewModel['overview'];
}

export function OverviewTab({ overview }: OverviewTabProps) {
  const [expanded, setExpanded] = useState(false);
  const summaryText = overview.summary.trim();
  const isLongSummary = summaryText.length > 140;
  const displayedSummary =
    isLongSummary && !expanded ? `${summaryText.slice(0, 140).trim()}...` : summaryText;

  const showApprovedAllowance = overview.isApproved && overview.approvedAllowance > 0;

  return (
    <div className="space-y-3">
      {/* Researcher Field Summary Card */}
      <section className="rounded-2xl bg-white border border-slate-200/70 p-4 space-y-2">
        <div className="flex items-center gap-2 text-slate-600">
          <FileText size={15} className="text-[#005756] shrink-0" aria-hidden="true" />
          <h3 className="text-xs font-bold text-slate-700">ملخص الباحث الميداني</h3>
        </div>
        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
          {displayedSummary || 'لا توجد بيانات مسجلة حتى الآن.'}
        </p>
        {isLongSummary && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#005756] hover:text-[#004443] pt-0.5 cursor-pointer"
          >
            <span>{expanded ? 'عرض أقل' : 'المزيد'}</span>
            {expanded ? (
              <ChevronUp size={14} aria-hidden="true" />
            ) : (
              <ChevronDown size={14} aria-hidden="true" />
            )}
          </button>
        )}
      </section>

      {/* Two Compact Quick-Stat Cards */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-white border border-slate-200/70 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Wallet size={14} className="text-[#005756] shrink-0" aria-hidden="true" />
            <span className="text-[11px] font-medium">
              {showApprovedAllowance ? 'قيمة الكفالة المعتمدة' : 'العجز الشهري'}
            </span>
          </div>
          <p
            className={`tabular-nums text-base font-bold ${
              showApprovedAllowance ? 'text-[#005756]' : 'text-slate-800'
            }`}
          >
            {formatEgp(showApprovedAllowance ? overview.approvedAllowance : overview.financialGap)}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/70 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Calendar size={14} className="text-slate-400 shrink-0" aria-hidden="true" />
            <span className="text-[11px] font-medium">آخر زيارة / تحديث</span>
          </div>
          <p className="tabular-nums text-sm font-bold text-slate-800 pt-0.5 truncate">
            {overview.lastUpdatedDate || 'غير محدد'}
          </p>
        </div>
      </div>

      {/* Core Form Details Card */}
      <section className="rounded-2xl bg-white border border-slate-200/70 p-4 space-y-3">
        <h3 className="text-xs font-bold text-slate-700">البيانات الأساسية للاستمارة</h3>

        <div className="divide-y divide-slate-100 text-xs">
          <div className="py-2.5 first:pt-0 flex items-center justify-between gap-3">
            <span className="text-slate-500 inline-flex items-center gap-1.5 shrink-0">
              <IdCard size={14} className="text-slate-400" aria-hidden="true" />
              <span>الرقم القومي</span>
            </span>
            <span dir="ltr" className="font-semibold text-slate-800 tabular-nums">
              {overview.nationalId || 'غير محدد'}
            </span>
          </div>

          <div className="py-2.5 flex items-start justify-between gap-3">
            <span className="text-slate-500 inline-flex items-center gap-1.5 shrink-0 pt-0.5">
              <Tag size={14} className="text-slate-400" aria-hidden="true" />
              <span>تصنيف الحالة</span>
            </span>
            <div className="flex flex-wrap justify-end gap-1.5">
              {overview.needReasons.length > 0 ? (
                overview.needReasons.map((reason) => (
                  <span
                    key={reason}
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F0F7F7] text-[#005756] text-[11px] font-semibold"
                  >
                    {reason}
                  </span>
                ))
              ) : (
                <span className="font-semibold text-slate-800">غير محدد</span>
              )}
            </div>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-3">
            <span className="text-slate-500 shrink-0">المساعدة المطلوبة</span>
            <span className="font-semibold text-slate-800 text-left">{overview.aidLabel}</span>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-3">
            <span className="text-slate-500 shrink-0">مصدر الترشيح</span>
            <span className="font-semibold text-slate-800 text-left">
              {overview.referralSource || 'غير محدد'}
            </span>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-3">
            <span className="text-slate-500 inline-flex items-center gap-1.5 shrink-0">
              <Home size={14} className="text-slate-400" aria-hidden="true" />
              <span>نوع السكن</span>
            </span>
            <span className="font-semibold text-slate-800 text-left">
              {overview.housingType || 'غير محدد'}
            </span>
          </div>

          <div className="pt-2.5 space-y-1">
            <span className="text-slate-500 inline-flex items-center gap-1.5">
              <MapPin size={14} className="text-slate-400" aria-hidden="true" />
              <span>العنوان التفصيلي</span>
            </span>
            <p className="font-semibold text-slate-800 leading-relaxed">
              {overview.detailedAddress || 'غير محدد'}
            </p>
            {overview.housingDescription && (
              <p className="text-slate-500 leading-relaxed">{overview.housingDescription}</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
