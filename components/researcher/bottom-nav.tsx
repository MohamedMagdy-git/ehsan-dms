'use client';

import React from 'react';
import { Plus } from 'lucide-react';
import { NavTabIcon } from '@/components/common/nav-tab-icons';

export type ResearcherTabId = 'home' | 'cases' | 'delivery' | 'more';

export type ResearcherViewMode = ResearcherTabId | 'detail' | 'checklist' | 'intake';

export interface BottomNavProps {
  activeTab: ResearcherViewMode;
  casesCount: number;
  pendingDeliveriesCount?: number;
  onTabChange: (tabId: ResearcherTabId) => void;
  onNewCase: () => void;
}

export const RESEARCHER_TAB_VIEWS: ReadonlySet<ResearcherViewMode> = new Set<ResearcherTabId>([
  'home',
  'cases',
  'delivery',
  'more',
]);

interface NavTabConfig {
  id: ResearcherTabId;
  label: string;
}

const LEFT_TABS: readonly NavTabConfig[] = [
  { id: 'home', label: 'الرئيسية' },
  { id: 'cases', label: 'الحالات' },
];

const RIGHT_TABS: readonly NavTabConfig[] = [
  { id: 'delivery', label: 'التسليم' },
  { id: 'more', label: 'المزيد' },
];

export function BottomNav({
  activeTab,
  casesCount,
  pendingDeliveriesCount = 0,
  onTabChange,
  onNewCase,
}: BottomNavProps) {
  if (!RESEARCHER_TAB_VIEWS.has(activeTab)) {
    return null;
  }

  const renderTabButton = (tab: NavTabConfig) => {
    const isActive = activeTab === tab.id;
    const badgeValue =
      tab.id === 'cases'
        ? casesCount
        : tab.id === 'delivery'
          ? pendingDeliveriesCount
          : 0;
    const showBadge = badgeValue > 0;

    return (
      <button
        key={tab.id}
        type="button"
        aria-current={isActive ? 'page' : undefined}
        onClick={() => onTabChange(tab.id)}
        className={`group relative pointer-events-auto min-h-[46px] py-1.5 px-1 rounded-xl flex flex-col items-center justify-center transition-colors duration-200 ease-out motion-reduce:transition-none select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 ${
          isActive
            ? 'text-[#005756] font-semibold'
            : 'text-slate-500 hover:text-slate-800 font-medium'
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-xl bg-[#005756]/10 origin-center transition-all duration-200 ease-out motion-reduce:transition-none ${
            isActive ? 'scale-100 opacity-100' : 'scale-90 opacity-0'
          }`}
        />

        <span className="pointer-events-none relative z-10 inline-flex items-center justify-center">
          <span className="inline-flex items-center justify-center group-active:scale-90 transition-transform duration-100 ease-out motion-reduce:transition-none">
            <NavTabIcon name={tab.id} active={isActive} />
          </span>

          {showBadge && (
            <span
              className="absolute -top-2 -left-2.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#005756] text-white text-[10px] font-bold leading-none tabular-nums ring-2 ring-white transition-transform duration-150 ease-out group-active:scale-110"
            >
              {badgeValue}
            </span>
          )}
        </span>

        <span
          className={`pointer-events-none relative z-10 text-[11px] leading-tight mt-0.5 whitespace-nowrap transition-colors duration-200 ${
            isActive ? 'font-semibold text-[#005756]' : 'font-medium text-slate-500 group-hover:text-slate-800'
          }`}
        >
          {tab.label}
        </span>
      </button>
    );
  };

  return (
    <nav
      dir="rtl"
      aria-label="شريط التنقل الميداني"
      className="fixed bottom-0 inset-x-0 w-full max-w-[430px] mx-auto z-40 pointer-events-auto bg-white/80 backdrop-blur-lg supports-[backdrop-filter]:bg-white/75 border-t border-slate-200/70 sm:border-x shadow-[0_-4px_20px_rgba(15,23,42,0.04)] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-5 items-center gap-1 pointer-events-auto">
        {LEFT_TABS.map(renderTabButton)}

        <div className="relative flex items-center justify-center overflow-visible pointer-events-auto">
          <button
            type="button"
            onClick={onNewCase}
            aria-label="بدء بحث جديد"
            className="group pointer-events-auto relative z-50 -translate-y-4 w-14 h-14 rounded-2xl bg-[#005756] hover:bg-[#004746] text-white flex items-center justify-center border-0 shadow-md shadow-[#005756]/20 active:shadow-lg active:shadow-[#005756]/25 active:scale-90 transition-all duration-200 ease-out cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1.5 rounded-2xl bg-[#005756]/25 opacity-0 scale-75 group-active:opacity-100 group-active:scale-125 transition-all duration-200 ease-out motion-reduce:transition-none"
            />
            <Plus
              size={24}
              strokeWidth={2.4}
              aria-hidden="true"
              className="pointer-events-none relative z-10 group-active:rotate-90 transition-transform duration-200 ease-out motion-reduce:transition-none"
            />
          </button>
        </div>

        {RIGHT_TABS.map(renderTabButton)}
      </div>
    </nav>
  );
}
