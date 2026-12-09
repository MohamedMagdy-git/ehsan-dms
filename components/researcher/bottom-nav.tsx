'use client';

import React from 'react';
import { CalendarClock, FolderHeart, Home, MoreHorizontal, Plus } from 'lucide-react';

export type ResearcherTabId = 'home' | 'cases' | 'schedule' | 'more';

export type ResearcherViewMode = ResearcherTabId | 'detail' | 'checklist' | 'intake';

export interface BottomNavProps {
  activeTab: ResearcherViewMode;
  casesCount: number;
  onTabChange: (tabId: ResearcherTabId) => void;
  onNewCase: () => void;
}

export const RESEARCHER_TAB_VIEWS: ReadonlySet<ResearcherViewMode> = new Set<ResearcherTabId>([
  'home',
  'cases',
  'schedule',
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
  { id: 'schedule', label: 'الزيارات' },
  { id: 'more', label: 'المزيد' },
];

function renderTabIcon(id: ResearcherTabId, isActive: boolean): React.ReactNode {
  const strokeWidth = isActive ? 2.2 : 1.8;
  switch (id) {
    case 'home':
      return <Home size={19} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'cases':
      return <FolderHeart size={19} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'schedule':
      return <CalendarClock size={19} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'more':
      return <MoreHorizontal size={19} strokeWidth={strokeWidth} aria-hidden="true" />;
  }
}

export function BottomNav({
  activeTab,
  casesCount,
  onTabChange,
  onNewCase,
}: BottomNavProps) {
  if (!RESEARCHER_TAB_VIEWS.has(activeTab)) {
    return null;
  }

  const renderTabButton = (tab: NavTabConfig) => {
    const isActive = activeTab === tab.id;
    const showBadge = tab.id === 'cases' && casesCount > 0;

    return (
      <button
        key={tab.id}
        type="button"
        aria-current={isActive ? 'page' : undefined}
        onClick={() => onTabChange(tab.id)}
        className={`group pointer-events-auto min-h-[46px] py-1 px-1 rounded-2xl flex flex-col items-center justify-center active:scale-90 transition-all duration-150 ease-out select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 ${
          isActive
            ? 'text-[#005756] font-bold'
            : 'text-slate-600 hover:text-slate-800 font-medium'
        }`}
      >
        <span className="pointer-events-none relative inline-flex items-center justify-center">
          <span
            className={`inline-flex items-center justify-center transition-transform duration-200 ease-out motion-reduce:transition-none ${
              isActive ? '-translate-y-0.5 scale-105' : 'translate-y-0 scale-100'
            }`}
          >
            {renderTabIcon(tab.id, isActive)}
          </span>

          {showBadge && (
            <span
              className={`absolute -top-1.5 -left-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#005756] text-white text-[9px] font-bold tabular-nums flex items-center justify-center ring-2 ring-white transition-transform duration-200 ease-out group-active:scale-110 ${
                isActive ? 'scale-105' : 'scale-100'
              }`}
            >
              {casesCount}
            </span>
          )}
        </span>

        <span className="pointer-events-none text-[11px] leading-tight mt-0.5 whitespace-nowrap transition-colors duration-200 ease-out">
          {tab.label}
        </span>

        <span
          aria-hidden="true"
          className={`pointer-events-none w-1.5 h-1.5 rounded-full bg-[#005756] mx-auto mt-0.5 transition-all duration-300 ease-out transform motion-reduce:transition-none ${
            isActive ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
          }`}
        />
      </button>
    );
  };

  return (
    <nav
      dir="rtl"
      aria-label="شريط التنقل الميداني"
      className="fixed bottom-0 inset-x-0 w-full max-w-[430px] mx-auto z-50 pointer-events-auto bg-white/95 backdrop-blur-xl border-t border-slate-200/80 sm:border-x shadow-[0_-4px_20px_rgba(15,23,42,0.04)] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-5 items-center pointer-events-auto">
        {LEFT_TABS.map(renderTabButton)}

        <div className="relative flex items-center justify-center overflow-visible pointer-events-auto">
          <button
            type="button"
            onClick={onNewCase}
            aria-label="بدء بحث جديد"
            className="group pointer-events-auto relative z-50 -translate-y-5 w-14 h-14 rounded-full bg-[#005756] hover:bg-[#004746] text-white flex items-center justify-center border-4 border-[#F8FAFC] shadow-xl shadow-[#005756]/35 active:shadow-2xl active:shadow-[#005756]/45 active:scale-90 transition-all duration-200 ease-out cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1.5 rounded-full bg-[#005756]/25 opacity-0 scale-75 group-active:opacity-100 group-active:scale-125 transition-all duration-200 ease-out motion-reduce:transition-none"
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
