'use client';

import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Filter, Inbox, Search } from 'lucide-react';
import { formatCaseCode } from '@/lib/case-code';
import {
  CANONICAL_CASE_STATUS_OPTIONS,
  CanonicalCaseStatus,
  normalizeCaseStatus,
} from '@/lib/case-status';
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

  return (
    <section
      dir="rtl"
      aria-label="سجل الحالات الميدانية"
      className="flex-1 bg-[#F8FAFC] px-4 pt-4 pb-4 space-y-4"
    >
      {/* Native Top Title Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-slate-900 font-bold text-xl tracking-tight">سجل الحالات</h1>
          <span className="bg-slate-100/80 border border-slate-200/70 text-slate-600 text-xs font-semibold px-2.5 py-0.5 rounded-full tabular-nums whitespace-nowrap">
            {formatCasesCount(cases.length)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setSortByPriority((prev) => !prev)}
          aria-pressed={sortByPriority}
          aria-label="تبديل الترتيب حسب الأولوية"
          title={sortByPriority ? 'مرتب حسب الأعلى أولوية' : 'ترتيب حسب الأولوية'}
          className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all duration-150 ease-out active:scale-95 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 ${
            sortByPriority
              ? 'bg-[#005756] text-white border-[#005756]'
              : 'bg-white text-slate-600 border-slate-200/80 hover:bg-slate-50 hover:border-slate-300'
          }`}
        >
          <ArrowUpDown size={16} aria-hidden="true" />
        </button>
      </div>

      {/* Wide Mobile-Friendly Search Bar (44px) */}
      <div className="relative">
        <Search
          size={17}
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="ابحث بالاسم أو رقم الحالة أو الموبايل..."
          aria-label="بحث في الحالات الميدانية"
          className="w-full h-11 pr-10 pl-3.5 rounded-xl bg-white border border-slate-200/80 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/20 focus-visible:border-[#005756] transition-colors"
        />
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
            className="inline-flex items-center gap-1.5 min-h-[32px] px-2.5 rounded-lg bg-[#F0F7F7]/85 backdrop-blur-xs text-[#005756] border border-[#CCE0E0] text-xs font-semibold hover:bg-[#F0F7F7] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>عرض الكل ({cases.length})</span>
          </button>
        )}
      </div>

      {/* 3-Column Calm Status Filter Grid (Shared Canonical Statuses) */}
      <div role="group" aria-label="فلاتر حالات البحث الميداني" className="grid grid-cols-3 gap-2">
        {CANONICAL_CASE_STATUS_OPTIONS.map((opt) => {
          const isActive = selectedStatus === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={isActive}
              onClick={() => setSelectedStatus(isActive ? null : opt.value)}
              className={`min-h-[58px] rounded-xl border p-2.5 text-right flex flex-col justify-between gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 ${
                isActive
                  ? 'bg-[#005756] text-white border-[#005756]'
                  : 'bg-white border-slate-200/80 text-slate-700 hover:border-slate-300'
              }`}
            >
              <span
                className={`tabular-nums text-base font-bold leading-none ${
                  isActive ? 'text-white' : 'text-slate-900'
                }`}
              >
                {statusCounts[opt.value]}
              </span>
              <span
                className={`text-[11px] font-semibold leading-tight truncate w-full ${
                  isActive ? 'text-white/90' : 'text-slate-600'
                }`}
              >
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>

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
        <div className="rounded-xl bg-white border border-slate-200/80 px-5 py-10 text-center flex flex-col items-center gap-3">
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
