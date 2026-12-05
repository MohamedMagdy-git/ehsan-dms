'use client';

import React from 'react';
import { Eye, MapPin, RotateCcw, ShieldCheck } from 'lucide-react';
import type { BeneficiaryCase } from '@/types';
import { CASE_STATUS_META, normalizeCaseStatus } from '@/lib/case-status';
import { getEffectiveCasePriorityInfo } from '@/services/scoring-engine';
import { calculateFieldSurveyCompleteness } from '@/lib/survey-completeness';

interface CasesMobileListProps {
  cases: BeneficiaryCase[];
  canManageCases: boolean;
  onSelectCase: (caseId: string) => void;
  onOpenReviewModal: (c: BeneficiaryCase) => void;
  onOpenFieldSurvey: (caseId: string) => void;
}

export function CasesMobileList({
  cases,
  canManageCases,
  onSelectCase,
  onOpenReviewModal,
  onOpenFieldSurvey,
}: CasesMobileListProps) {
  return (
    <div className="block md:hidden divide-y divide-slate-100">
      {cases.length === 0 ? (
        <div className="py-12 text-center text-slate-500 px-4">
          <p className="font-semibold text-sm text-slate-700">لا توجد حالات مطابقة للبحث</p>
          <p className="text-xs mt-1 text-slate-400">
            جرّب تغيير كلمات البحث أو إعادة ضبط الفلاتر
          </p>
        </div>
      ) : (
        cases.map((c) => {
          const priorityInfo = getEffectiveCasePriorityInfo(c);
          const completeness = calculateFieldSurveyCompleteness(c);
          const canonicalStatus = normalizeCaseStatus(c.status, c.isVisitOverdue);
          const statusMeta = CASE_STATUS_META[canonicalStatus];
          const isDeletedCase = canonicalStatus === 'deleted';

          return (
            <div
              key={c.id}
              className={`p-4 space-y-2.5 hover:bg-slate-50/70 transition-colors cursor-pointer ${
                isDeletedCase ? 'opacity-75' : ''
              }`}
              onClick={() => onSelectCase(c.id)}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-slate-900 text-sm">
                      {c.primaryName || c.fullName}
                    </span>
                    {c.secondaryName && (
                      <span className="text-xs text-slate-500 font-normal">({c.secondaryName})</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 flex items-center flex-wrap gap-1.5">
                    <span className="tabular-nums text-slate-500">{c.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{c.district}</span>
                    {c.vulnerability.isOrphanHousehold && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>أيتام ({c.vulnerability.orphanCount})</span>
                      </>
                    )}
                    {c.vulnerability.hasChronicIllness && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>مرض مزمن</span>
                      </>
                    )}
                  </div>
                </div>
                <span className={`text-[11px] shrink-0 tabular-nums ${priorityInfo.tableTextClassName}`}>
                  {priorityInfo.badgeText}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1.5">
                  <span className={statusMeta.badgeClassName}>{statusMeta.label}</span>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {completeness.completenessPercentage}%
                  </span>
                </div>
                <div className="text-left tabular-nums">
                  <span className="text-[11px] text-slate-400 font-sans ml-1">عجز:</span>
                  <span className="font-semibold text-slate-800">
                    {c.financials.netFinancialGap.toLocaleString('en-US')}
                  </span>
                  <span className="text-[11px] text-slate-500 font-sans mr-0.5"> ج.م</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span className="truncate">الباحث: {c.assignedResearcher}</span>
                {canonicalStatus === 'draft' ? (
                  <span className="text-slate-500 font-medium shrink-0">بانتظار استكمال البحث</span>
                ) : canonicalStatus === 'needs_update' ? (
                  <span className="text-amber-700 font-medium shrink-0">تحتاج تحديث دوري للبيانات</span>
                ) : null}
              </div>

              <div className="flex items-center gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => onSelectCase(c.id)}
                  className="flex-1 min-h-[44px] py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Eye size={15} className="text-slate-500" />
                  <span>التفاصيل</span>
                </button>
                {isDeletedCase ? null : canonicalStatus === 'pending_review' ? (
                  <button
                    type="button"
                    onClick={() => onOpenReviewModal(c)}
                    className="flex-1 min-h-[44px] py-2 px-3 rounded-xl bg-white border border-slate-200/80 hover:bg-slate-50 hover:text-[var(--brand-primary)] text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <ShieldCheck size={15} className="text-slate-400" />
                    <span>فحص واعتماد</span>
                  </button>
                ) : canonicalStatus === 'needs_revision' ? (
                  <button
                    type="button"
                    onClick={() => onOpenReviewModal(c)}
                    className="flex-1 min-h-[44px] py-2 px-3 rounded-xl bg-white border border-slate-200/80 hover:bg-slate-50 hover:text-[var(--brand-primary)] text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw size={15} className="text-slate-400" />
                    <span>متابعة التعديل</span>
                  </button>
                ) : canManageCases ? (
                  <button
                    type="button"
                    onClick={() => onOpenFieldSurvey(c.id)}
                    className="flex-1 min-h-[44px] py-2 px-3 rounded-xl bg-white border border-slate-200/80 hover:bg-slate-50 hover:text-[var(--brand-primary)] text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <MapPin size={14} className="text-slate-400" />
                    <span>{canonicalStatus === 'draft' ? 'بدء بحث' : 'بحث ميداني'}</span>
                  </button>
                ) : null}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
