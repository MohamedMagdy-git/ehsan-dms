'use client';

import React from 'react';
import { ChevronLeft, MapPin } from 'lucide-react';
import { formatCaseCode } from '@/lib/case-code';
import { getCaseStatusMeta } from '@/lib/case-status';
import { getPriorityMeta } from '@/lib/priority';
import { getResearcherStatusTheme } from '@/lib/researcher/status-theme';
import type { Case } from '@/types/field-case';

export interface VisitCardProps {
  item: Case;
  onSelectCase: (id: string) => void;
  onStartVisit?: (id: string) => void;
}

export function VisitCard({ item, onSelectCase, onStartVisit }: VisitCardProps) {
  const statusMeta = getCaseStatusMeta(item.status);
  const statusTheme = getResearcherStatusTheme(statusMeta.id);
  const priorityMeta = getPriorityMeta(item.form.assessment.priority);
  const displayCode = formatCaseCode(item.caseNo);

  const addressText = item.form.housing.address?.trim() || item.area;
  const reasons = item.form.assessment.reasons ?? [];
  const needsVisitAction =
    statusMeta.id === 'needs_revision' ||
    statusMeta.id === 'needs_update' ||
    statusMeta.id === 'draft';
  const visitActionLabel = statusMeta.id === 'draft' ? 'استكمال الزيارة ←' : 'بدء الزيارة ←';

  return (
    <article
      dir="rtl"
      onClick={() => onSelectCase(item.id)}
      className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-slate-300 transition-colors cursor-pointer space-y-3"
    >
      {/* Top Row: Case Code + Borderless Status Badge (Right) & Last Updated Date (Left) */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-slate-500 tabular-nums shrink-0">
            {displayCode}
          </span>
          <span className={statusTheme.badgeClassName}>{statusMeta.label}</span>
        </div>

        <span className="text-[11px] text-slate-400 whitespace-nowrap tabular-nums shrink-0">
          آخر تحديث: {item.lastUpdatedAt}
        </span>
      </div>

      {/* Main Content (Right) & Action Column (Left) */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h2 className="text-[15px] font-bold text-slate-800 leading-snug">
            {item.form.head.fullName}
          </h2>

          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {item.totalMembers} أفراد • أولوية: {priorityMeta.shortLabel}
          </p>

          <p className="text-xs text-slate-500 flex items-start gap-1 mt-1 leading-relaxed">
            <MapPin size={13} className="text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{addressText}</span>
          </p>

          {reasons.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
              {reasons.map((reason) => (
                <span
                  key={reason}
                  className="rounded-md bg-slate-100/90 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                >
                  # {reason}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col items-end justify-between self-stretch shrink-0 gap-3">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectCase(item.id);
            }}
            aria-label="عرض تفاصيل الحالة"
            className="w-8 h-8 rounded-full bg-slate-50 border border-slate-200/70 hover:bg-slate-100 hover:text-[#005756] flex items-center justify-center text-slate-400 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>

          {needsVisitAction && onStartVisit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onStartVisit(item.id);
              }}
              className="text-xs font-semibold text-[#005756] hover:text-[#004746] active:opacity-75 whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 rounded-md py-0.5"
            >
              {visitActionLabel}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
