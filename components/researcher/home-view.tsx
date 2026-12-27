'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  CheckCircle2,
  ChevronLeft,
  ClipboardList,
  Plus,
} from 'lucide-react';
import { getCaseStatusMeta } from '@/lib/case-status';
import {
  FollowUpFilter,
  getFollowUpUrgencyWeight,
  getResponsibilityInsight,
  isAdminActionCase,
  isAdminAssignedDraft,
  isCriticalPriority,
} from '@/lib/researcher/assignment';
import type { ResearcherNotificationItem } from '@/lib/researcher/notifications';
import { Case, CaseStatus } from '@/types/field-case';
import { RoleInspirationalCard } from '@/components/common/role-inspirational-card';
import { EmptyState } from '@/components/shared/empty-state';
import { useAuth } from '@/context/auth-context';
import { CaseCard } from './case-card';
import { HomeUtilityHeader } from './home-utility-header';

export interface HomeViewProps {
  cases: Case[];
  notifications: ResearcherNotificationItem[];
  researcherName?: string;
  onNewCase: () => void;
  onOpenCases: () => void;
  onSelectCase: (id: string) => void;
  onSelectNotification: (item: ResearcherNotificationItem) => void;
  onMarkAlertsRead?: () => void;
}

export function HomeView({
  cases,
  notifications,
  researcherName,
  onNewCase,
  onOpenCases,
  onSelectCase,
  onSelectNotification,
  onMarkAlertsRead,
}: HomeViewProps) {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [activeFilter, setActiveFilter] = useState<FollowUpFilter>(null);
  const [isLaunching, setIsLaunching] = useState(false);
  const launchTimerRef = useRef<number | null>(null);
  const resolvedResearcherName =
    researcherName?.trim() || user?.name?.trim() || 'الباحث الميداني';

  useEffect(() => {
    return () => {
      if (launchTimerRef.current !== null) {
        window.clearTimeout(launchTimerRef.current);
        launchTimerRef.current = null;
      }
    };
  }, []);

  const handleStartNewCase = () => {
    if (launchTimerRef.current !== null) return;
    if (prefersReducedMotion) {
      onNewCase();
      return;
    }
    setIsLaunching(true);
    launchTimerRef.current = window.setTimeout(() => {
      launchTimerRef.current = null;
      onNewCase();
      setIsLaunching(false);
    }, 380);
  };

  const {
    adminAssignedCount,
    needsActionCount,
    criticalCount,
    activeCount,
    displayedCases,
  } = useMemo(() => {
    const active = cases.filter((c) => c.status !== CaseStatus.Deleted);
    const adminAssignedList = active.filter((c) => isAdminAssignedDraft(c));
    const needsActionList = active.filter((c) => isAdminActionCase(c));
    const criticalList = active.filter((c) => isCriticalPriority(c.form.assessment.priority));
    const urgent = active
      .filter((c) => isAdminActionCase(c) || isCriticalPriority(c.form.assessment.priority))
      .sort((a, b) => getFollowUpUrgencyWeight(b) - getFollowUpUrgencyWeight(a));

    const filtered =
      activeFilter === 'needs_action'
        ? needsActionList.sort((a, b) => getFollowUpUrgencyWeight(b) - getFollowUpUrgencyWeight(a))
        : activeFilter === 'critical'
          ? criticalList
          : activeFilter === 'all'
            ? active
            : urgent;

    return {
      adminAssignedCount: adminAssignedList.length,
      needsActionCount: needsActionList.length,
      criticalCount: criticalList.length,
      activeCount: active.length,
      displayedCases: activeFilter === 'all' ? filtered : filtered.slice(0, 3),
    };
  }, [activeFilter, cases]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((item) => item.isUnread).length,
    [notifications]
  );

  const needsCompletionMeta = getCaseStatusMeta(CaseStatus.NeedsCompletion);
  const needsCompletionTextClass =
    needsCompletionMeta.colorClassName
      .split(' ')
      .find((cls) => cls.startsWith('text-')) ?? 'text-amber-700';

  const toggleFilter = (next: Exclude<FollowUpFilter, null>) => {
    setActiveFilter((prev) => (prev === next ? null : next));
  };

  const responsibilityInsight = getResponsibilityInsight(
    activeFilter,
    adminAssignedCount,
    needsActionCount,
    activeCount
  );

  return (
    <main dir="rtl" className="flex-1 bg-[#F8FAFC] px-4 pt-4 pb-4 space-y-6">
      {/* Cohesive Launch Zone: Greeting + Action Hero */}
      <div className="space-y-4">
        <HomeUtilityHeader
          researcherName={resolvedResearcherName}
          notifications={notifications}
          unreadCount={unreadNotificationsCount}
          onSelectNotification={onSelectNotification}
          onMarkAlertsRead={onMarkAlertsRead}
        />

        {/* Centered Action Hero Card (Calm Brand Petrol Surface + Diagonal Organic Waves) */}
        <button
          type="button"
          onClick={handleStartNewCase}
          aria-label="بدء حالة جديدة — اضغط هنا وأجب على الأسئلة خطوة بخطوة"
          className="group relative block w-full overflow-hidden rounded-3xl bg-gradient-to-br from-[#005756] to-[#004746] text-white px-6 py-5 text-center shadow-sm border border-[#004746]/30 cursor-pointer active:scale-[0.99] transition-transform duration-150 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/40"
        >
          {/* Organic Wave: Top-Left Corner */}
          <svg
            aria-hidden="true"
            viewBox="0 0 260 160"
            preserveAspectRatio="none"
            className={`pointer-events-none select-none absolute top-0 left-0 w-[68%] max-w-[280px] h-[110%] text-white transition-[transform,opacity] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none will-change-transform ${
              isLaunching
                ? 'translate-x-[36%] translate-y-[20%] scale-[1.22] opacity-[0.11]'
                : 'translate-x-0 translate-y-0 scale-100 opacity-[0.07]'
            }`}
          >
            <path
              d="M0 0H236C204 28 188 58 140 74C90 91 62 122 0 148Z"
              fill="currentColor"
            />
          </svg>

          {/* Organic Wave: Bottom-Right Corner */}
          <svg
            aria-hidden="true"
            viewBox="0 0 260 160"
            preserveAspectRatio="none"
            className={`pointer-events-none select-none absolute bottom-0 right-0 w-[68%] max-w-[280px] h-[110%] text-white transition-[transform,opacity] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none will-change-transform ${
              isLaunching
                ? '-translate-x-[36%] -translate-y-[20%] scale-[1.22] opacity-[0.11]'
                : 'translate-x-0 translate-y-0 scale-100 opacity-[0.07]'
            }`}
          >
            <path
              d="M260 160H24C56 132 72 102 120 86C170 69 198 38 260 12Z"
              fill="currentColor"
            />
          </svg>

          <div className="relative z-10">
            <span
              aria-hidden="true"
              className={`w-12 h-12 mx-auto rounded-full backdrop-blur-xs border border-white/20 flex items-center justify-center text-white transition-[transform,background-color] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                isLaunching
                  ? 'scale-110 bg-white/25'
                  : 'bg-white/15 group-hover:bg-white/20 group-active:scale-95'
              }`}
            >
              <Plus
                className={`w-6 h-6 stroke-[2.2] transition-transform duration-300 motion-reduce:transition-none ${
                  isLaunching ? 'rotate-90' : 'group-hover:rotate-90'
                }`}
                aria-hidden="true"
              />
            </span>

            <h2 className="text-lg font-bold text-white tracking-tight mt-3">
              بدء حالة جديدة
            </h2>
            <p className="text-xs text-white/80 mt-1 leading-relaxed font-normal">
              اضغط هنا وأجب على الأسئلة خطوة بخطوة
            </p>
          </div>
        </button>

        {/* Compact Daily Quranic Reminder tailored for Field Researcher */}
        <RoleInspirationalCard role="researcher" variant="compact" showImage={true} />
      </div>

      {/* Contextual Follow-Up Section: Header + Integrated Telemetry Filter Bar + Cards */}
      <section aria-label="حالات تحتاج متابعة" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 tracking-tight">
            حالات تحتاج متابعة
          </h2>
          <button
            type="button"
            onClick={onOpenCases}
            className="text-xs font-semibold text-[#005756] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span>عرض الكل</span>
            <ChevronLeft size={14} aria-hidden="true" />
          </button>
        </div>

        {/* Pure Typography Unified Telemetry & Quick-Filter Bar (No Sticky Hover) */}
        <div
          role="group"
          aria-label="تصفية ومؤشرات الحالات"
          className="rounded-2xl bg-white border border-slate-200/70 p-1.5 flex items-stretch"
        >
          <button
            type="button"
            aria-pressed={activeFilter === 'needs_action'}
            onClick={() => toggleFilter('needs_action')}
            className={`flex-1 min-w-0 rounded-xl py-2.5 px-2 flex flex-col items-center justify-center text-center active:bg-slate-100/60 active:scale-[0.98] transition-all duration-150 ease-out cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 ${
              activeFilter === 'needs_action'
                ? 'bg-slate-100/80 ring-1 ring-slate-200/70'
                : 'bg-transparent'
            }`}
          >
            <span
              className={`tabular-nums text-2xl font-bold tracking-tight leading-none ${
                needsActionCount > 0 ? needsCompletionTextClass : 'text-slate-800'
              }`}
            >
              {needsActionCount}
            </span>
            <span className="mt-1.5 text-slate-500 text-xs font-medium whitespace-nowrap">
              تحتاج استكمال
            </span>
          </button>

          <span aria-hidden="true" className="w-px my-2.5 bg-slate-200/70 shrink-0" />

          <button
            type="button"
            aria-pressed={activeFilter === 'critical'}
            onClick={() => toggleFilter('critical')}
            className={`flex-1 min-w-0 rounded-xl py-2.5 px-2 flex flex-col items-center justify-center text-center active:bg-slate-100/60 active:scale-[0.98] transition-all duration-150 ease-out cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 ${
              activeFilter === 'critical'
                ? 'bg-slate-100/80 ring-1 ring-slate-200/70'
                : 'bg-transparent'
            }`}
          >
            <span
              className={`tabular-nums text-2xl font-bold tracking-tight leading-none ${
                criticalCount > 0 ? 'text-rose-600' : 'text-slate-800'
              }`}
            >
              {criticalCount}
            </span>
            <span className="mt-1.5 text-slate-500 text-xs font-medium whitespace-nowrap">
              حالات حرجة
            </span>
          </button>

          <span aria-hidden="true" className="w-px my-2.5 bg-slate-200/70 shrink-0" />

          <button
            type="button"
            aria-pressed={activeFilter === 'all'}
            onClick={() => toggleFilter('all')}
            className={`flex-1 min-w-0 rounded-xl py-2.5 px-2 flex flex-col items-center justify-center text-center active:bg-slate-100/60 active:scale-[0.98] transition-all duration-150 ease-out cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 ${
              activeFilter === 'all'
                ? 'bg-slate-100/80 ring-1 ring-slate-200/70'
                : 'bg-transparent'
            }`}
          >
            <span className="tabular-nums text-2xl font-bold tracking-tight text-slate-800 leading-none">
              {activeCount}
            </span>
            <span className="mt-1.5 text-slate-500 text-xs font-medium whitespace-nowrap">
              إجمالي الحالات
            </span>
          </button>
        </div>

        {/* Dynamic Contextual Responsibility Insight */}
        {activeCount > 0 && (
          <p aria-live="polite" className="px-1 text-xs text-slate-500 leading-relaxed">
            {responsibilityInsight}
          </p>
        )}

        {displayedCases.length > 0 ? (
          <div className="space-y-2.5">
            {displayedCases.map((item) => (
              <CaseCard
                key={item.id}
                id={item.id}
                caseNo={item.caseNo}
                familyName={item.form.head.fullName}
                area={item.area}
                totalMembers={item.totalMembers}
                priority={item.form.assessment.priority}
                completionScore={item.completionScore}
                lastVisit={item.lastUpdatedAt}
                status={item.status}
                returnNote={item.returnNote}
                onClick={() => onSelectCase(item.id)}
              />
            ))}
          </div>
        ) : activeCount === 0 ? (
          <div className="rounded-xl bg-white border border-slate-200/70">
            <EmptyState
              icon={ClipboardList}
              title="لا توجد حالات مسندة لك حالياً"
              description="يمكنك تسجيل أول حالة ميدانياً الآن، أو انتظار إسناد الحالات من الإدارة."
              compact
              className="px-5 py-6"
            >
              <button
                type="button"
                onClick={onNewCase}
                className="mt-3 min-h-[38px] px-4 py-2 bg-[#005756] hover:bg-[#004746] text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30"
              >
                <Plus size={14} aria-hidden="true" className="shrink-0" />
                <span>تسجيل حالة جديدة</span>
              </button>
            </EmptyState>
          </div>
        ) : (
          <div className="rounded-xl bg-white border border-slate-200/70">
            <EmptyState
              icon={CheckCircle2}
              title="لا توجد حالات مطابقة حالياً"
              compact
              className="px-5 py-5"
            />
          </div>
        )}
      </section>
    </main>
  );
}
