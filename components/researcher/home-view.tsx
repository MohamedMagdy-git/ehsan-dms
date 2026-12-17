'use client';

import React, { useMemo, useState } from 'react';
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
import { IhsanLogo } from '@/components/ui/ihsan-logo';
import { RoleInspirationalCard } from '@/components/common/role-inspirational-card';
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
  const [activeFilter, setActiveFilter] = useState<FollowUpFilter>(null);
  const resolvedResearcherName =
    researcherName?.trim() || user?.name?.trim() || 'الباحث الميداني';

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

        {/* Centered Action Hero Card (Calm Brand Petrol Surface + Subtle Logo Watermark) */}
        <button
          type="button"
          onClick={onNewCase}
          aria-label="بدء حالة جديدة — اضغط هنا وأجب على الأسئلة خطوة بخطوة"
          className="group relative block w-full overflow-hidden rounded-3xl bg-gradient-to-br from-[#005756] to-[#004746] text-white px-6 py-5 text-center shadow-sm border border-[#004746]/30 cursor-pointer active:scale-[0.99] transition-transform duration-150 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/40"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute -bottom-7 -left-6 opacity-[0.07]"
          >
            <IhsanLogo variant="white" className="w-32 h-32" />
          </div>

          <div className="relative z-10">
            <span
              aria-hidden="true"
              className="w-12 h-12 mx-auto rounded-full bg-white/15 group-hover:bg-white/20 backdrop-blur-xs border border-white/20 flex items-center justify-center text-white transition-all duration-200 group-active:scale-95"
            >
              <Plus
                className="w-6 h-6 stroke-[2.2] group-hover:rotate-90 transition-transform duration-300"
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
          <div className="rounded-xl bg-white border border-slate-200/70 px-5 py-6 text-center flex flex-col items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-slate-50 border border-slate-200/80 text-slate-400 flex items-center justify-center shrink-0">
              <ClipboardList size={18} aria-hidden="true" />
            </div>
            <div className="space-y-1 max-w-xs">
              <p className="text-sm font-semibold text-slate-800">
                لا توجد حالات مسندة لك حالياً
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                يمكنك تسجيل أول حالة ميدانياً الآن، أو انتظار إسناد الحالات من الإدارة.
              </p>
            </div>
            <button
              type="button"
              onClick={onNewCase}
              className="mt-1 min-h-[38px] px-4 py-2 bg-[#005756] hover:bg-[#004746] text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30"
            >
              <Plus size={14} aria-hidden="true" className="shrink-0" />
              <span>تسجيل حالة جديدة</span>
            </button>
          </div>
        ) : (
          <div className="rounded-xl bg-white border border-slate-200/70 p-5 text-center flex flex-col items-center gap-2 text-xs text-slate-500">
            <CheckCircle2 size={20} className="text-[#005756]" aria-hidden="true" />
            <span>لا توجد حالات مطابقة حالياً</span>
          </div>
        )}
      </section>
    </main>
  );
}
