'use client';

import React from 'react';
import { motion, type MotionValue } from 'motion/react';
import { MessageSquareText } from 'lucide-react';
import type { CaseDetailsUnifiedTab } from './details-types';

export interface DetailsTabItem {
  id: CaseDetailsUnifiedTab;
  label: string;
  icon: React.ElementType;
  count?: number;
}

interface DetailsTabBarProps {
  tabs: DetailsTabItem[];
  activeTab: CaseDetailsUnifiedTab;
  activityCount?: number;
  tabListRef: React.RefObject<HTMLDivElement | null>;
  registerTabButton: (tabId: CaseDetailsUnifiedTab) => (el: HTMLButtonElement | null) => void;
  indicatorX: MotionValue<number>;
  indicatorWidth: MotionValue<number>;
  indicatorOpacity: MotionValue<number>;
  onSelectTab: (tabId: CaseDetailsUnifiedTab) => void;
}

export function DetailsTabBar({
  tabs,
  activeTab,
  activityCount = 0,
  tabListRef,
  registerTabButton,
  indicatorX,
  indicatorWidth,
  indicatorOpacity,
  onSelectTab,
}: DetailsTabBarProps) {
  const hasActivityTab = tabs.some((t) => t.id === 'activity');
  const resolvedTabs: DetailsTabItem[] = hasActivityTab
    ? tabs
    : [
        ...tabs,
        {
          id: 'activity',
          label: 'المناقشة والمتابعة',
          icon: MessageSquareText,
          count: activityCount > 0 ? activityCount : undefined,
        },
      ];

  return (
    <div className="bg-white border-b border-slate-200 shrink-0 px-3 sm:px-6 overflow-hidden">
      <div className="overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div
          ref={tabListRef}
          role="tablist"
          aria-label="أقسام ملف الحالة"
          className="relative flex w-max min-w-full items-center gap-1 text-xs"
        >
          {resolvedTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                ref={registerTabButton(tab.id)}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectTab(tab.id)}
                className={`relative min-h-[44px] px-3.5 py-2.5 whitespace-nowrap shrink-0 flex items-center gap-1.5 font-semibold transition-colors duration-150 cursor-pointer tabular-nums ${
                  isActive
                    ? 'text-[var(--brand-primary)]'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors duration-150 ${
                    isActive ? 'text-[var(--brand-primary)]' : 'text-slate-400'
                  }`}
                />
                <span>
                  {tab.label}
                  {typeof tab.count === 'number' && tab.count > 0 ? ` (${tab.count})` : ''}
                </span>
              </button>
            );
          })}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden"
          >
            <motion.span
              style={{
                x: indicatorX,
                width: indicatorWidth,
                opacity: indicatorOpacity,
              }}
              className="block absolute top-0 left-0 h-full bg-[var(--brand-primary)] rounded-full will-change-transform"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
