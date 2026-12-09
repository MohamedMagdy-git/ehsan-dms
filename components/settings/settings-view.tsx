'use client';

import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '@/context/app-context';
import { Sliders, Activity, ListChecks } from 'lucide-react';
import { ScoringRulesTab } from '@/components/settings/scoring-rules-tab';
import { IntakeOptionsTab } from '@/components/settings/intake-options-tab';
import { ChronicDiseasesTab } from '@/components/settings/chronic-diseases-tab';

type SettingsTabId = 'rules' | 'intake_options' | 'chronic_diseases';

export function SettingsView() {
  const { chronicDiseases, referralSources } = useApp();
  const prefersReducedMotion = useReducedMotion();
  const sectionTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: 'easeOut' as const };

  const [activeTab, setActiveTab] = useState<SettingsTabId>('rules');

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={sectionTransition}
      className="space-y-6"
    >
      {/* Calm Segmented Navigation Tabs */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div
          className="w-full grid grid-cols-3 sm:inline-flex sm:w-auto sm:items-center gap-1 p-1 bg-slate-100/90 rounded-2xl border border-slate-200/80"
          role="tablist"
          aria-label="أقسام الإعدادات"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'rules'}
            onClick={() => setActiveTab('rules')}
            className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2 px-2 sm:px-4 text-xs font-medium sm:font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap min-w-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
              activeTab === 'rules'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sliders
              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                activeTab === 'rules' ? 'text-[var(--brand-primary)]' : 'text-slate-400'
              }`}
            />
            <span className="sm:hidden truncate">قواعد التقييم</span>
            <span className="hidden sm:inline">قواعد التقييم والصرف</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'intake_options'}
            onClick={() => setActiveTab('intake_options')}
            className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2 px-2 sm:px-4 text-xs font-medium sm:font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap min-w-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
              activeTab === 'intake_options'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ListChecks
              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                activeTab === 'intake_options' ? 'text-[var(--brand-primary)]' : 'text-slate-400'
              }`}
            />
            <span className="truncate">مصادر الترشيح</span>
            <span className="tabular-nums text-[11px] font-medium text-slate-500 shrink-0">
              ({referralSources.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'chronic_diseases'}
            onClick={() => setActiveTab('chronic_diseases')}
            className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2 px-2 sm:px-4 text-xs font-medium sm:font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap min-w-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
              activeTab === 'chronic_diseases'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Activity
              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                activeTab === 'chronic_diseases' ? 'text-[var(--brand-primary)]' : 'text-slate-400'
              }`}
            />
            <span className="sm:hidden truncate">الأمراض المزمنة</span>
            <span className="hidden sm:inline">الأمراض المزمنة والتكاليف</span>
            <span className="tabular-nums text-[11px] font-medium text-slate-500 shrink-0">
              ({chronicDiseases.length})
            </span>
          </button>
        </div>
      </div>

      {activeTab === 'rules' && <ScoringRulesTab />}
      {activeTab === 'intake_options' && <IntakeOptionsTab />}
      {activeTab === 'chronic_diseases' && <ChronicDiseasesTab />}
    </motion.div>
  );
}
