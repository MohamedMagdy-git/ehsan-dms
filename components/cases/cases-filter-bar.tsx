'use client';

import React from 'react';
import { Search } from 'lucide-react';
import { CustomSelect } from '@/components/ui/custom-select';
import { IhsanCheckbox } from '@/components/ui/ihsan-checkbox';
import { CANONICAL_CASE_STATUS_OPTIONS } from '@/lib/case-status';
import { UNIFIED_PRIORITY_FILTER_OPTIONS } from '@/services/scoring-engine';

interface CasesFilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  statusCounts: Record<string, number>;
  priorityFilter: string;
  onPriorityFilterChange: (value: string) => void;
  priorityCounts: Record<string, number>;
  researcherFilter: string;
  onResearcherFilterChange: (value: string) => void;
  researcherCounts: Record<string, number>;
  researchers: string[];
  overdueOnly: boolean;
  onOverdueOnlyChange: (checked: boolean) => void;
  updateIntervalDays: number;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

export function CasesFilterBar({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  statusCounts,
  priorityFilter,
  onPriorityFilterChange,
  priorityCounts,
  researcherFilter,
  onResearcherFilterChange,
  researcherCounts,
  researchers,
  overdueOnly,
  onOverdueOnlyChange,
  updateIntervalDays,
  hasActiveFilters,
  onResetFilters,
}: CasesFilterBarProps) {
  return (
    <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-none space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative md:col-span-2">
          <Search
            size={16}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            placeholder="ابحث بالاسم، الرقم القومي، الكود، أو المنطقة..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full h-10 pr-9 pl-4 py-2 text-xs sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 border border-slate-200/80 rounded-xl bg-slate-50/60 focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)] transition-colors"
          />
        </div>

        <CustomSelect
          value={statusFilter}
          onChange={onStatusFilterChange}
          options={[
            { value: 'all', label: 'كل الحالات', count: statusCounts.all ?? 0 },
            {
              value: 'awaiting_approval',
              label: 'بانتظار المراجعة أو الاستكمال',
              count: statusCounts.awaiting_approval ?? 0,
            },
            ...CANONICAL_CASE_STATUS_OPTIONS.map((opt) => ({
              value: opt.value,
              label: opt.label,
              count: statusCounts[opt.value] ?? 0,
            })),
          ]}
          ariaLabel="تصفية حسب حالة الملف"
          triggerClassName="h-10 bg-slate-50/60 border-slate-200/80 font-medium"
        />

        <CustomSelect
          value={priorityFilter}
          onChange={onPriorityFilterChange}
          options={UNIFIED_PRIORITY_FILTER_OPTIONS.map((opt) => ({
            ...opt,
            count: priorityCounts[opt.value] ?? 0,
          }))}
          ariaLabel="تصفية حسب الأولوية"
          triggerClassName="h-10 bg-slate-50/60 border-slate-200/80 font-medium"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-100 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium">الباحث المسؤول:</span>
            <CustomSelect
              size="sm"
              value={researcherFilter}
              onChange={onResearcherFilterChange}
              options={[
                { value: 'all', label: 'كل الباحثين', count: researcherCounts.all ?? 0 },
                ...researchers.map((r) => ({
                  value: r,
                  label: r,
                  count: researcherCounts[r] ?? 0,
                })),
              ]}
              ariaLabel="تصفية حسب الباحث"
              className="w-auto min-w-[165px]"
              triggerClassName="h-8 py-1 px-2.5 bg-slate-50/60 border-slate-200/80 rounded-lg text-xs font-medium"
              menuMinWidth={205}
            />
          </div>

          <IhsanCheckbox
            size="sm"
            checked={overdueOnly}
            onChange={(e) => onOverdueOnlyChange(e.target.checked)}
            label={`تحديث البيانات فقط (تجاوزت ${updateIntervalDays} يوم)`}
            labelClassName={
              overdueOnly ? 'text-xs font-semibold text-amber-700' : 'text-xs font-medium text-slate-600'
            }
          />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="text-xs font-medium text-slate-500 hover:text-[var(--brand-primary)] transition-colors cursor-pointer"
          >
            إعادة ضبط الفلاتر
          </button>
        )}
      </div>
    </div>
  );
}
