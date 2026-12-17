'use client';

import React from 'react';
import { ClipboardList, Eye } from 'lucide-react';
import type { BeneficiaryCase } from '@/types';
import { CASE_STATUS_META, normalizeCaseStatus } from '@/lib/case-status';

interface ResearcherCasesMobileListProps {
  cases: BeneficiaryCase[];
  isCaseOverdueLive: (c: BeneficiaryCase) => boolean;
  onSelectCaseId: (caseId: string) => void;
  onOpenFieldSurvey: (caseId: string) => void;
}

export function ResearcherCasesMobileList({
  cases,
  isCaseOverdueLive,
  onSelectCaseId,
  onOpenFieldSurvey,
}: ResearcherCasesMobileListProps) {
  return (
    <div className="md:hidden divide-y divide-slate-100">
      {cases.map((c) => {
        const overdue = isCaseOverdueLive(c);
        const canonicalStatus = normalizeCaseStatus(c.status, overdue || c.isVisitOverdue);
        const statusMeta = CASE_STATUS_META[canonicalStatus];
        const needsFieldAction =
          canonicalStatus === 'needs_update' ||
          canonicalStatus === 'needs_revision' ||
          canonicalStatus === 'draft';

        return (
          <div key={c.id} className="p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => onSelectCaseId(c.id)}
                  className="text-right font-bold text-sm text-slate-900 hover:text-[var(--brand-primary)] transition-colors cursor-pointer block truncate max-w-full"
                >
                  {c.fullName}
                </button>
                <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums">
                  <span>{c.code}</span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span>{c.district}</span>
                </div>
              </div>
              <div className="text-left shrink-0 tabular-nums">
                <span className="text-xs font-bold text-slate-900 block">
                  {c.financials.netFinancialGap.toLocaleString('en-US')} ج.م
                </span>
                <span className="text-[11px] text-slate-400">عجز شهري</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              <span className={statusMeta.badgeClassName}>{statusMeta.label}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span
                className={`tabular-nums ${
                  overdue ? 'text-slate-900 font-semibold' : 'text-slate-500'
                }`}
              >
                آخر زيارة: {c.lastVisitDate || 'لم تتم بعد'}
              </span>
            </div>
            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => onSelectCaseId(c.id)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 shadow-none rounded-lg text-xs font-semibold transition-colors cursor-pointer"
              >
                <Eye size={14} className="text-slate-400 shrink-0" />
                <span>افتح الملف</span>
              </button>
              {needsFieldAction && (
                <button
                  type="button"
                  onClick={() => onOpenFieldSurvey(c.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50 shadow-none rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  <ClipboardList size={14} className="text-slate-400 shrink-0" />
                  <span>{c.lastVisitDate ? 'تحديث الزيارة' : 'بدء بحث الحالة'}</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
