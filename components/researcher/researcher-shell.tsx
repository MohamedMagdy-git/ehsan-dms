'use client';

import React from 'react';
import { BottomNav, RESEARCHER_TAB_VIEWS, ResearcherTabId, ResearcherViewMode } from './bottom-nav';

export type { ResearcherTabId, ResearcherViewMode } from './bottom-nav';

export interface ResearcherShellProps {
  activeTab: ResearcherViewMode;
  casesCount: number;
  pendingDeliveriesCount?: number;
  onTabChange: (tabId: ResearcherTabId) => void;
  onNewCase: () => void;
  children: React.ReactNode;
}

export function ResearcherShell({
  activeTab,
  casesCount,
  pendingDeliveriesCount = 0,
  onTabChange,
  onNewCase,
  children,
}: ResearcherShellProps) {
  const hasDockedNav = RESEARCHER_TAB_VIEWS.has(activeTab);

  return (
    <div dir="rtl" className="min-h-screen bg-slate-200/60 sm:py-6">
      <div className="w-full max-w-[430px] mx-auto min-h-screen sm:min-h-[844px] bg-[#F8FAFC] relative flex flex-col sm:shadow-sm border-0 sm:border-x sm:border-slate-200/80 overflow-x-clip">
        <div
          className={`relative z-0 flex-1 min-w-0 flex flex-col ${
            hasDockedNav ? 'pb-[calc(5.25rem+env(safe-area-inset-bottom))]' : ''
          }`}
        >
          {children}
        </div>
        <BottomNav
          activeTab={activeTab}
          casesCount={casesCount}
          pendingDeliveriesCount={pendingDeliveriesCount}
          onTabChange={onTabChange}
          onNewCase={onNewCase}
        />
      </div>
    </div>
  );
}
