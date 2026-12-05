'use client';

import React from 'react';
import { motion, MotionConfig } from 'motion/react';
import { Clock, FileText, RotateCcw, UserPlus } from 'lucide-react';

export type ResearchTabId = 'first_visit' | 'overdue' | 'revision' | 'all';

interface ResearchTabsNavProps {
  activeTab: ResearchTabId;
  onChangeTab: (tab: ResearchTabId) => void;
  firstVisitCount: number;
  overdueCount: number;
  revisionCount: number;
  visitsCount: number;
  updateIntervalDays: number;
}

export function ResearchTabsNav({
  activeTab,
  onChangeTab,
  firstVisitCount,
  overdueCount,
  revisionCount,
  visitsCount,
  updateIntervalDays,
}: ResearchTabsNavProps) {
  const tabs = [
    {
      id: 'first_visit' as const,
      label: `مسودات (زيارة أولى) (${firstVisitCount})`,
      icon: UserPlus,
    },
    {
      id: 'overdue' as const,
      label: `تحديث البيانات (تجاوزت ${updateIntervalDays} يوم) (${overdueCount})`,
      icon: Clock,
    },
    {
      id: 'revision' as const,
      label: `استكمال البيانات (${revisionCount})`,
      icon: RotateCcw,
    },
    {
      id: 'all' as const,
      label: `سجل الزيارات (${visitsCount})`,
      icon: FileText,
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        layoutScroll
        role="tablist"
        aria-label="تبويبات الزيارات الميدانية"
        className="relative flex items-center gap-1 border-b border-slate-200/80 text-xs font-semibold overflow-x-auto"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChangeTab(tab.id)}
              className={`relative min-h-[44px] py-2.5 px-4 transition-colors duration-200 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                isActive ? 'text-[var(--brand-primary)]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon
                size={15}
                className={`transition-colors duration-200 ${
                  isActive ? 'text-[var(--brand-primary)]' : 'text-slate-400'
                }`}
              />
              <span>{tab.label}</span>
              {isActive && (
                <motion.span
                  layoutId="research-active-tab-indicator"
                  aria-hidden="true"
                  transition={{ type: 'spring', stiffness: 420, damping: 36, mass: 0.7 }}
                  className="pointer-events-none absolute bottom-0 inset-x-0 h-[2px] bg-[var(--brand-primary)] rounded-full"
                />
              )}
            </button>
          );
        })}
      </motion.div>
    </MotionConfig>
  );
}
