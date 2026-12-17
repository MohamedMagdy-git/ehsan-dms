'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpDown, Inbox, Search } from 'lucide-react';
import { formatCaseCode } from '@/lib/case-code';
import { type CanonicalCaseStatus, normalizeCaseStatus } from '@/lib/case-status';
import type { Case } from '@/types/field-case';
import { VisitCard } from './visit-card';

type VisitFilterId = 'all' | 'needs_visit' | 'pending_review' | 'approved';

export interface ScheduleViewProps {
  cases: Case[];
  onSelectCase: (id: string) => void;
  onStartVisit?: (id: string) => void;
  onBack?: () => void;
}

const isNeedsVisit = (status: CanonicalCaseStatus): boolean =>
  status === 'needs_revision' || status === 'needs_update' || status === 'draft';

function formatVisitsCount(count: number): string {
  if (count === 0) return '0 زيارة';
  if (count === 1) return 'زيارة واحدة';
  if (count === 2) return 'زيارتان';
  if (count >= 3 && count <= 10) return `${count} زيارات`;
  return `${count} زيارة`;
}

export function ScheduleView({ cases, onSelectCase, onStartVisit, onBack }: ScheduleViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<VisitFilterId>('all');
  const [sortByPriority, setSortByPriority] = useState(false);

  const activeCases = useMemo(
    () => cases.filter((c) => normalizeCaseStatus(c.status) !== 'deleted'),
    [cases]
  );

  const counts = useMemo(() => {
    let needsVisit = 0;
    let pending = 0;
    let approved = 0;

    for (const item of activeCases) {
      const canonical = normalizeCaseStatus(item.status);
      if (isNeedsVisit(canonical)) needsVisit += 1;
      else if (canonical === 'pending_review') pending += 1;
      else if (canonical === 'approved') approved += 1;
    }

    return { all: activeCases.length, needsVisit, pending, approved };
  }, [activeCases]);

  const filteredVisits = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matched = activeCases.filter((item) => {
      const canonical = normalizeCaseStatus(item.status);
      if (activeFilter === 'needs_visit' && !isNeedsVisit(canonical)) return false;
      if (activeFilter === 'pending_review' && canonical !== 'pending_review') return false;
      if (activeFilter === 'approved' && canonical !== 'approved') return false;

      if (!query) return true;
      const nameMatch = item.form.head.fullName.toLowerCase().includes(query);
      const areaMatch = item.area.toLowerCase().includes(query);
      const addressMatch = (item.form.housing.address ?? '').toLowerCase().includes(query);
      const codeMatch = formatCaseCode(item.caseNo).toLowerCase().includes(query);
      return nameMatch || areaMatch || addressMatch || codeMatch;
    });

    return [...matched].sort((a, b) => {
      if (sortByPriority) {
        return b.form.assessment.priority - a.form.assessment.priority;
      }
      const needA = isNeedsVisit(normalizeCaseStatus(a.status)) ? 1 : 0;
      const needB = isNeedsVisit(normalizeCaseStatus(b.status)) ? 1 : 0;
      if (needA !== needB) return needB - needA;
      return b.form.assessment.priority - a.form.assessment.priority;
    });
  }, [activeCases, activeFilter, searchQuery, sortByPriority]);

  const filterChips: Array<{
    id: VisitFilterId;
    label: string;
    activeClass: string;
    inactiveClass: string;
  }> = [
    {
      id: 'all',
      label: `الكل (${counts.all})`,
      activeClass: 'bg-[#005756] text-white',
      inactiveClass: 'bg-white border border-slate-200 text-slate-600',
    },
    {
      id: 'needs_visit',
      label: `تحتاج زيارة (${counts.needsVisit})`,
      activeClass: 'bg-amber-50 text-amber-800 ring-2 ring-offset-1 ring-amber-500/80',
      inactiveClass: 'bg-amber-50 text-amber-800',
    },
    {
      id: 'pending_review',
      label: `قيد المراجعة (${counts.pending})`,
      activeClass: 'bg-slate-200/75 text-slate-800 ring-2 ring-offset-1 ring-slate-500/70',
      inactiveClass: 'bg-slate-200/75 text-slate-800',
    },
    {
      id: 'approved',
      label: `معتمدة (${counts.approved})`,
      activeClass: 'bg-[#F0F7F7] text-[#005756] ring-2 ring-offset-1 ring-[#005756]',
      inactiveClass: 'bg-[#F0F7F7] text-[#005756]',
    },
  ];

  const hasActiveFilters = activeFilter !== 'all' || searchQuery.trim().length > 0;

  return (
    <section
      dir="rtl"
      aria-label="زياراتي الميدانية"
      className="flex-1 bg-[#F8FAFC] px-4 pt-4 pb-4 space-y-3.5"
    >
      {/* Header Row with Optional Back Button & Count Badge */}
      <div className="flex items-center gap-2.5">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="الرجوع إلى المزيد"
            className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
          >
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        )}
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">زياراتي الميدانية</h1>
        <span className="rounded-full bg-[#005756]/[0.08] border border-[#005756]/25 px-3 py-1 text-xs font-semibold text-[#005756] tabular-nums whitespace-nowrap">
          {formatVisitsCount(activeCases.length)}
        </span>
      </div>

      {/* Clean White Search Bar with Integrated Sort/Filter Toggle */}
      <div className="rounded-2xl bg-white border border-slate-200/70 h-11 px-3 flex items-center gap-2 focus-within:border-[#005756] focus-within:ring-2 focus-within:ring-[#005756]/15 transition-all">
        <Search size={16} className="text-slate-400 shrink-0" aria-hidden="true" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="ابحث باسم الحالة أو المنطقة..."
          aria-label="ابحث باسم الحالة أو المنطقة"
          className="flex-1 min-w-0 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setSortByPriority((prev) => !prev)}
          aria-pressed={sortByPriority}
          aria-label="ترتيب حسب الأولوية"
          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
            sortByPriority
              ? 'bg-[#F0F7F7] text-[#005756]'
              : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
          }`}
        >
          <ArrowUpDown size={15} aria-hidden="true" />
        </button>
      </div>

      {/* Horizontal Filter Chips */}
      <div
        role="group"
        aria-label="تصفية الزيارات الميدانية"
        className="flex items-center gap-2 overflow-x-auto py-1 -mx-4 px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {filterChips.map((chip) => {
          const isActive = activeFilter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveFilter(chip.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 ${
                isActive ? chip.activeClass : chip.inactiveClass
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Visit Cards List or Calm Empty State */}
      {filteredVisits.length > 0 ? (
        <div className="space-y-3">
          {filteredVisits.map((item) => (
            <VisitCard
              key={item.id}
              item={item}
              onSelectCase={onSelectCase}
              onStartVisit={onStartVisit}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200/70 px-5 py-10 text-center flex flex-col items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-slate-100/80 text-slate-400 flex items-center justify-center">
            <Inbox size={20} strokeWidth={1.7} aria-hidden="true" />
          </div>
          <p className="text-xs font-medium text-slate-600 leading-relaxed max-w-xs">
            {hasActiveFilters
              ? 'لا توجد زيارات مطابقة للبحث أو الفلتر المحدد'
              : 'لا توجد زيارات ميدانية مسجلة حالياً'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveFilter('all');
              }}
              className="min-h-[38px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              عرض الكل
            </button>
          )}
        </div>
      )}
    </section>
  );
}
