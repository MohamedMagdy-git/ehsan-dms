'use client';

import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Check, Filter, Inbox, Search, X } from 'lucide-react';
import { formatCaseCode } from '@/lib/case-code';
import {
  CANONICAL_CASE_STATUS_OPTIONS,
  CanonicalCaseStatus,
  normalizeCaseStatus,
} from '@/lib/case-status';
import { getResearcherStatusTheme } from '@/lib/researcher/status-theme';
import { CaseStatus, PriorityLevel } from '@/types/field-case';
import { CaseCard } from './case-card';

export interface ResearcherCaseListItem {
  id: string;
  caseNo: string;
  familyName: string;
  phone?: string;
  area: string;
  totalMembers: number;
  priority: PriorityLevel;
  completionScore: number;
  lastVisit: string;
  status: CaseStatus;
}

export interface CasesListProps {
  cases?: ResearcherCaseListItem[];
  onSelectCase?: (caseId: string) => void;
}

const formatCasesCount = (count: number): string => {
  if (count === 1) return '1 حالة';
  if (count === 2) return 'حالتان';
  if (count >= 3 && count <= 10) return `${count} حالات`;
  return `${count} حالة`;
};

export function CasesList({
  cases = [],
  onSelectCase,
}: CasesListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<CanonicalCaseStatus | null>(null);
  const [sortByPriority, setSortByPriority] = useState(false);

  const statusCounts = useMemo(() => {
    const counts: Record<CanonicalCaseStatus, number> = {
      draft: 0,
      pending_review: 0,
      needs_revision: 0,
      approved: 0,
      needs_update: 0,
      deleted: 0,
    };

    for (const item of cases) {
      const canonical = normalizeCaseStatus(item.status);
      counts[canonical] += 1;
    }
    return counts;
  }, [cases]);

  const filteredCases = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matched = cases.filter((item) => {
      if (selectedStatus !== null && normalizeCaseStatus(item.status) !== selectedStatus) {
        return false;
      }
      if (!query) return true;

      const familyMatch = item.familyName.toLowerCase().includes(query);
      const caseNoMatch =
        item.caseNo.toLowerCase().includes(query) ||
        formatCaseCode(item.caseNo).toLowerCase().includes(query);
      const phoneMatch = (item.phone ?? '').toLowerCase().includes(query);
      return familyMatch || caseNoMatch || phoneMatch;
    });

    if (!sortByPriority) return matched;
    return [...matched].sort((a, b) => b.priority - a.priority);
  }, [cases, searchQuery, selectedStatus, sortByPriority]);

  const hasActiveFilters = selectedStatus !== null || searchQuery.trim().length > 0;
  const selectedStatusTheme = selectedStatus ? getResearcherStatusTheme(selectedStatus) : null;

  return (
    <section
      dir="rtl"
      aria-label="سجل الحالات الميدانية"
      className="flex-1 bg-[#F8FAFC] px-4 pt-4 pb-4 space-y-4"
    >
      {/* Header Row with Tinted Glass Count Badge */}
      <div className="flex items-center gap-2.5">
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">حالاتي</h1>
        <span className="rounded-full bg-[#005756]/[0.08] backdrop-blur-md border border-[#005756]/25 ring-1 ring-inset ring-white/70 shadow-[0_1px_2px_rgba(0,87,86,0.06)] px-3 py-1 text-xs font-semibold text-[#005756] tabular-nums whitespace-nowrap">
          {formatCasesCount(cases.length)}
        </span>
      </div>

      {/* Unified White Search Bar with Integrated Sort Toggle */}
      <div className="rounded-2xl bg-white border border-slate-200/70 h-11 px-3 flex items-center gap-2 focus-within:border-[#005756] focus-within:ring-2 focus-within:ring-[#005756]/15 transition-all">
        <Search size={16} className="text-slate-400 shrink-0" aria-hidden="true" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="ابحث بالاسم أو رقم الحالة أو الموبايل..."
          aria-label="بحث في الحالات الميدانية"
          className="flex-1 min-w-0 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setSortByPriority((prev) => !prev)}
          aria-pressed={sortByPriority}
          aria-label="ترتيب حسب الأولوية"
          title={sortByPriority ? 'مرتب حسب الأعلى أولوية' : 'ترتيب حسب الأولوية'}
          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
            sortByPriority
              ? 'bg-[#F0F7F7] text-[#005756]'
              : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
          }`}
        >
          <ArrowUpDown size={15} aria-hidden="true" />
        </button>
      </div>

      {/* Filter Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
          <Filter size={13} aria-hidden="true" className="text-slate-400" />
          <span>حالة الملف</span>
        </div>

        {selectedStatus !== null && (
          <button
            type="button"
            onClick={() => setSelectedStatus(null)}
            className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg bg-[#F0F7F7] text-[#005756] text-xs font-semibold hover:brightness-[0.97] active:scale-[0.97] transition-all duration-150 cursor-pointer whitespace-nowrap"
          >
            <span>عرض الكل</span>
            <X size={13} strokeWidth={2.4} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* 3-Column Borderless Soft Pastel Status Filter Grid */}
      <div role="group" aria-label="فلاتر حالات البحث الميداني" className="grid grid-cols-3 gap-2">
        {CANONICAL_CASE_STATUS_OPTIONS.map((opt) => {
          const count = statusCounts[opt.value];
          const isActive = selectedStatus === opt.value;
          const isDimmed = selectedStatus !== null && !isActive;
          const theme = getResearcherStatusTheme(opt.value);
          const StatusIcon = theme.icon;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={isActive}
              onClick={() => setSelectedStatus(isActive ? null : opt.value)}
              className={`relative overflow-hidden min-h-[64px] rounded-xl border-0 p-2.5 text-right flex flex-col justify-between cursor-pointer active:scale-[0.97] hover:brightness-[0.97] transition-all duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 ${theme.filterBg} ${
                isActive ? `ring-2 ring-offset-1 ${theme.activeRing}` : ''
              } ${isDimmed ? 'opacity-75 hover:opacity-95' : ''}`}
            >
              <div className="relative z-10 w-full flex-1 flex flex-col justify-between gap-1">
                <div className="w-full flex items-center justify-between gap-1">
                  <span
                    className={`tabular-nums text-2xl font-bold leading-none ${theme.countText} ${
                      count === 0 ? 'opacity-45' : ''
                    }`}
                  >
                    {count}
                  </span>
                  {isActive && (
                    <Check
                      size={13}
                      strokeWidth={2.7}
                      aria-hidden="true"
                      className={`shrink-0 ${theme.labelText}`}
                    />
                  )}
                </div>
                <span className={`text-[11px] font-semibold leading-tight truncate w-full ${theme.labelText}`}>
                  {opt.label}
                </span>
              </div>
              <StatusIcon
                strokeWidth={1.35}
                aria-hidden="true"
                className={`absolute w-11 h-11 pointer-events-none transition-all duration-300 ease-out ${theme.labelText} ${
                  isActive
                    ? 'bottom-1.5 left-1.5 scale-110 opacity-30'
                    : '-bottom-2.5 -left-2.5 scale-90 opacity-15'
                }`}
              />
            </button>
          );
        })}
      </div>

      {selectedStatusTheme && (
        <p
          role="status"
          className={`rounded-xl px-3.5 py-2 text-xs leading-relaxed ${selectedStatusTheme.cardBg} ${selectedStatusTheme.labelText}`}
        >
          {selectedStatusTheme.helperText}
        </p>
      )}

      {/* Cases List or Calm Empty State */}
      {filteredCases.length > 0 ? (
        <div className="space-y-2.5 pt-0.5">
          {filteredCases.map((item) => (
            <CaseCard
              key={item.id}
              id={item.id}
              caseNo={item.caseNo}
              familyName={item.familyName}
              area={item.area}
              totalMembers={item.totalMembers}
              priority={item.priority}
              completionScore={item.completionScore}
              lastVisit={item.lastVisit}
              status={item.status}
              onClick={onSelectCase ? () => onSelectCase(item.id) : undefined}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-xl bg-white border border-slate-200/70 px-5 py-10 text-center flex flex-col items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-slate-100/80 text-slate-400 flex items-center justify-center">
            <Inbox size={20} strokeWidth={1.7} aria-hidden="true" />
          </div>
          <p className="text-xs font-medium text-slate-600 leading-relaxed max-w-xs">
            {hasActiveFilters
              ? 'لا توجد حالات مطابقة · جرّب تغيير البحث أو إلغاء الفلتر'
              : 'لا توجد حالات مسجلة حالياً'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedStatus(null);
              }}
              className="min-h-[40px] px-4 rounded-xl bg-slate-100/70 backdrop-blur-xs border border-slate-200/60 hover:bg-slate-200/70 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              إعادة ضبط
            </button>
          )}
        </div>
      )}
    </section>
  );
}
