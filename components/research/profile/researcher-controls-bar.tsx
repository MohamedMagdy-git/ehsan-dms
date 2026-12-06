'use client';

import React from 'react';
import { UserPlus } from 'lucide-react';
import { CustomSelect } from '@/components/ui/custom-select';
import { normalizeCaseStatus } from '@/lib/case-status';
import type { BeneficiaryCase, ResearcherProfile } from '@/types';
import {
  getArabicCasesNoun,
  type ResearcherStatusFilter,
} from './researcher-profile-helpers';

interface ResearcherControlsBarProps {
  isResearcherRole: boolean;
  currentResearcher: ResearcherProfile;
  allResearcherProfiles: ResearcherProfile[];
  filteredResearcherOptions: ResearcherProfile[];
  cases: BeneficiaryCase[];
  statusFilter: ResearcherStatusFilter;
  activeResearchersCount: number;
  inactiveResearchersCount: number;
  onSelectResearcher: (id: string) => void;
  onChangeStatusFilter: (filter: ResearcherStatusFilter) => void;
  onSelectFirstMatchingResearcher: (id: string) => void;
  onOpenAddModal: () => void;
}

export function ResearcherControlsBar({
  isResearcherRole,
  currentResearcher,
  allResearcherProfiles,
  filteredResearcherOptions,
  cases,
  statusFilter,
  activeResearchersCount,
  inactiveResearchersCount,
  onSelectResearcher,
  onChangeStatusFilter,
  onSelectFirstMatchingResearcher,
  onOpenAddModal,
}: ResearcherControlsBarProps) {
  if (isResearcherRole) {
    return (
      <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
        <span className="font-semibold text-slate-800 whitespace-nowrap">ملفي الميداني</span>
        <span className="text-slate-300" aria-hidden="true">·</span>
        <span className="truncate">{currentResearcher.roleTitle}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 lg:gap-3 w-full">
      <div className="order-1 flex items-center gap-2.5 flex-1 min-w-0 lg:flex-initial">
        <label
          htmlFor="researcher-profile-selector"
          className="hidden lg:inline text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0"
        >
          اختار الباحث:
        </label>
        <CustomSelect
          id="researcher-profile-selector"
          value={currentResearcher.id}
          onChange={onSelectResearcher}
          options={filteredResearcherOptions.map((r) => {
            const count = cases.filter(
              (c) =>
                c.assignedResearcher?.trim() === r.name.trim() &&
                normalizeCaseStatus(c.status, c.isVisitOverdue) !== 'deleted'
            ).length;
            const inactiveSuffix = r.status === 'inactive' ? ' (موقوف مؤقتاً)' : '';
            const countLabel =
              count === 1
                ? 'حالة واحدة'
                : count === 2
                ? 'حالتان'
                : `${count} ${getArabicCasesNoun(count)}`;
            return {
              value: r.id,
              label: `${r.name}${inactiveSuffix} — ${countLabel}`,
            };
          })}
          ariaLabel="اختار الباحث"
          size="sm"
          className="w-full lg:w-[265px]"
          triggerClassName="h-9 border-slate-200 hover:border-slate-300 rounded-lg text-xs font-semibold shadow-none"
          menuMinWidth={250}
        />
      </div>

      <button
        type="button"
        onClick={onOpenAddModal}
        className="order-2 lg:order-3 lg:mr-auto inline-flex items-center justify-center gap-1.5 h-9 px-3 sm:px-4 bg-[#005756] hover:bg-[#004746] text-white text-xs font-semibold rounded-lg shadow-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#005756] focus-visible:ring-offset-2"
      >
        <UserPlus size={14} className="text-white shrink-0" />
        <span>+ إضافة باحث</span>
      </button>

      <div
        className="order-3 w-full lg:order-2 lg:w-auto flex items-center gap-1 p-1 bg-slate-100/80 rounded-lg border border-slate-200/70 overflow-x-auto"
        role="group"
        aria-label="تصفية الباحثين حسب حالة الحساب"
      >
        <button
          type="button"
          onClick={() => onChangeStatusFilter('all')}
          className={`flex-1 sm:flex-initial inline-flex items-center justify-center h-7 px-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums shadow-none ${
            statusFilter === 'all'
              ? 'bg-white text-slate-900 border border-slate-200/80 font-semibold'
              : 'text-slate-600 hover:text-slate-900 border border-transparent'
          }`}
        >
          الكل ({allResearcherProfiles.length})
        </button>
        <button
          type="button"
          onClick={() => {
            onChangeStatusFilter('active');
            if (currentResearcher.status === 'inactive') {
              const firstActive = allResearcherProfiles.find((r) => r.status !== 'inactive');
              if (firstActive) onSelectFirstMatchingResearcher(firstActive.id);
            }
          }}
          className={`flex-1 sm:flex-initial inline-flex items-center justify-center h-7 px-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums shadow-none ${
            statusFilter === 'active'
              ? 'bg-white text-slate-900 border border-slate-200/80 font-semibold'
              : 'text-slate-600 hover:text-slate-900 border border-transparent'
          }`}
        >
          النشطين ({activeResearchersCount})
        </button>
        {inactiveResearchersCount > 0 && (
          <button
            type="button"
            onClick={() => {
              onChangeStatusFilter('inactive');
              const firstInactive = allResearcherProfiles.find((r) => r.status === 'inactive');
              if (firstInactive) onSelectFirstMatchingResearcher(firstInactive.id);
            }}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center h-7 px-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums shadow-none ${
              statusFilter === 'inactive'
                ? 'bg-white text-slate-900 border border-slate-200/80 font-semibold'
                : 'text-slate-600 hover:text-slate-900 border border-transparent'
            }`}
          >
            أرشيف الموقوفين ({inactiveResearchersCount})
          </button>
        )}
      </div>
    </div>
  );
}
