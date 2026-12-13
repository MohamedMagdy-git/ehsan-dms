'use client';

import React from 'react';
import { formatCaseCode } from '@/lib/case-code';
import { getCaseStatusMeta } from '@/lib/case-status';
import { getResearcherStatusTheme } from '@/lib/researcher/status-theme';
import { CaseStatus, PriorityLevel } from '@/types/field-case';
import { CasePriorityBadge } from './case-priority-badge';

export interface CaseCardProps {
  id: string;
  caseNo: string;
  familyName: string;
  area: string;
  totalMembers: number;
  priority: PriorityLevel;
  completionScore: number;
  lastVisit: string;
  status: CaseStatus;
  returnNote?: string;
  onClick?: () => void;
}

export function CaseCard({
  id,
  caseNo,
  familyName,
  area,
  totalMembers,
  priority,
  completionScore,
  lastVisit,
  status,
  returnNote,
  onClick,
}: CaseCardProps) {
  const clampedScore = Math.max(0, Math.min(100, Math.round(completionScore)));
  const statusMeta = getCaseStatusMeta(status);
  const statusTheme = getResearcherStatusTheme(statusMeta.id);
  const displayCode = formatCaseCode(caseNo);

  const cardClasses = `w-full text-right rounded-2xl border border-slate-200/80 p-4 bg-white shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 ${
    statusMeta.id === 'deleted' ? 'opacity-75 ' : ''
  }${
    onClick
      ? 'active:scale-[0.99] transition-transform duration-150 ease-out cursor-pointer select-none hover:border-slate-300'
      : ''
  }`;

  const content = (
    <div dir="rtl" className="space-y-3.5">
      {/* Row 1: Family Title + Meta (Right) & Calm UI Priority (Top-Left) */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-bold text-slate-900 mb-1 leading-snug truncate">
            {familyName}
          </h3>
          <div className="text-xs text-slate-500 font-medium flex items-center gap-1.5 tabular-nums min-w-0">
            <span className="shrink-0">{displayCode}</span>
            <span aria-hidden="true" className="shrink-0">·</span>
            <span className="truncate">{area}</span>
            <span aria-hidden="true" className="shrink-0">·</span>
            <span className="shrink-0">{totalMembers} أفراد</span>
          </div>
        </div>

        <CasePriorityBadge level={priority} className="shrink-0 mt-0.5 leading-snug" />
      </div>

      {/* Row 2: Full-Width Completion Progress Bar + Left Percentage */}
      <div className="flex items-center gap-3">
        <progress
          value={clampedScore}
          max={100}
          aria-label={`اكتمال الملف ${clampedScore}%`}
          className="flex-1 h-1.5 rounded-full overflow-hidden appearance-none bg-slate-100 [&::-webkit-progress-bar]:bg-slate-100 [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-[#005756] [&::-webkit-progress-value]:transition-all [&::-webkit-progress-value]:duration-300 [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-[#005756]"
        />
        <span className="text-xs font-bold text-slate-700 tabular-nums shrink-0">
          {clampedScore}%
        </span>
      </div>

      {/* Row 3: Last Visit Date (Right) & Shared Case Status Badge (Left) */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-slate-500 tabular-nums">
          آخر زيارة: {lastVisit}
        </span>

        <span className={statusTheme.badgeClassName}>
          {statusMeta.label}
        </span>
      </div>

      {returnNote && (
        <p className="pt-2.5 border-t border-slate-100 text-xs text-slate-500 leading-relaxed line-clamp-1">
          {returnNote}
        </p>
      )}
    </div>
  );

  if (onClick) {
    return (
      <button type="button" data-case-id={id} onClick={onClick} className={cardClasses}>
        {content}
      </button>
    );
  }

  return (
    <article data-case-id={id} className={cardClasses}>
      {content}
    </article>
  );
}
