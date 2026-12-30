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
import { RoleInspirationalCard } from '@/components/common/role-inspirational-card';
import { EmptyState } from '@/components/shared/empty-state';
import { useAuth } from '@/context/auth-context';
import { CaseCard } from './case-card';
import { HomeUtilityHeader } from './home-utility-header';

const AMBIENT_SURVEY_PHRASES: ReadonlyArray<{
  text: string;
  positionClass: string;
  duration: string;
  delay: string;
}> = [
  {
    text: 'أسباب طلب المساعدة',
    positionClass: 'top-2.5 right-3',
    duration: '17s',
    delay: '-1s',
  },
  {
    text: 'الحالة الاجتماعية',
    positionClass: 'top-9 right-5',
    duration: '19s',
    delay: '-7s',
  },
  {
    text: 'التغطية الصحية',
    positionClass: 'top-15 right-2.5',
    duration: '18s',
    delay: '-13s',
  },
  {
    text: 'نوع السكن',
    positionClass: 'bottom-15 left-2.5',
    duration: '18s',
    delay: '-4s',
  },
  {
    text: 'الدخل الشهري الثابت',
    positionClass: 'bottom-9 left-5',
    duration: '20s',
    delay: '-10s',
  },
  {
    text: 'درجة الأولوية المقترحة',
    positionClass: 'bottom-2.5 left-3',
    duration: '17s',
    delay: '-15s',
  },
];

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

        {/* Centered Action Hero Card (Topographic Field Contours) */}
        <button
          type="button"
          onClick={onNewCase}
          aria-label="بدء حالة جديدة — اضغط هنا وأجب على الأسئلة خطوة بخطوة"
          className="group relative block w-full overflow-hidden rounded-3xl bg-[#005756] text-white px-6 py-5 text-center shadow-sm border border-[#004746]/30 ring-1 ring-inset ring-white/10 cursor-pointer active:scale-[0.98] transition-transform duration-150 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/40"
        >
          <div className="pointer-events-none select-none absolute inset-0" aria-hidden="true">
            {/* طبقة الطبقات اللونية (#004746) لصناعة عمق حقيقي بالدرجات */}
            <svg
              viewBox="0 0 400 200"
              preserveAspectRatio="xMidYMid slice"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              {/* الزاوية السفلية اليسرى */}
              <path d="M 0 44 C 56 30, 106 78, 152 200 L 0 200 Z" fill="#004746" fillOpacity="0.24" />
              <path d="M 0 78 C 46 66, 90 106, 126 200 L 0 200 Z" fill="#004746" fillOpacity="0.30" />
              <path d="M 0 142 C 28 134, 54 158, 72 200 L 0 200 Z" fill="#004746" fillOpacity="0.38" />
              {/* الزاوية العلوية اليمنى */}
              <path d="M 400 156 C 344 170, 294 122, 248 0 L 400 0 Z" fill="#004746" fillOpacity="0.24" />
              <path d="M 400 122 C 354 134, 310 94, 274 0 L 400 0 Z" fill="#004746" fillOpacity="0.30" />
              <path d="M 400 58 C 372 66, 346 42, 328 0 L 400 0 Z" fill="#004746" fillOpacity="0.38" />
            </svg>

            {/* طبقة خطوط الكنتور الدقيقة ونقطتي الجولة الميدانية */}
            <div
              className="pointer-events-none absolute inset-0"
              aria-hidden="true"
              style={{
                WebkitMaskImage:
                  'radial-gradient(ellipse 48% 68% at 50% 52%, transparent 32%, black 95%)',
                maskImage:
                  'radial-gradient(ellipse 48% 68% at 50% 52%, transparent 32%, black 95%)',
              }}
            >
              <svg
                viewBox="0 0 400 200"
                preserveAspectRatio="xMidYMid slice"
                className="h-full w-full"
                fill="none"
              >
                {/* خطوط الكنتور - أسفل يسار */}
                <path d="M 0 44 C 56 30, 106 78, 152 200" stroke="#FFFFFF" strokeOpacity="0.08" strokeWidth="1" />
                <path d="M 0 78 C 46 66, 90 106, 126 200" stroke="#FFFFFF" strokeOpacity="0.11" strokeWidth="1" />
                <path d="M 0 110 C 38 100, 74 132, 100 200" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="1" />
                <path d="M 0 142 C 28 134, 54 158, 72 200" stroke="#FFFFFF" strokeOpacity="0.10" strokeWidth="1" />
                {/* نقطة موقع ميداني يسار (محسوبة على الخط الثالث) */}
                <circle cx="55" cy="126" r="6" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1" />
                <circle cx="55" cy="126" r="2.2" fill="#FFFFFF" fillOpacity="0.45" />

                {/* خطوط الكنتور - أعلى يمين */}
                <path d="M 400 156 C 344 170, 294 122, 248 0" stroke="#FFFFFF" strokeOpacity="0.08" strokeWidth="1" />
                <path d="M 400 122 C 354 134, 310 94, 274 0" stroke="#FFFFFF" strokeOpacity="0.11" strokeWidth="1" />
                <path d="M 400 90 C 362 100, 326 68, 300 0" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="1" />
                <path d="M 400 58 C 372 66, 346 42, 328 0" stroke="#FFFFFF" strokeOpacity="0.10" strokeWidth="1" />
                {/* نقطة موقع ميداني يمين (محسوبة على الخط الثالث) */}
                <circle cx="346" cy="74" r="6" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1" />
                <circle cx="346" cy="74" r="2.2" fill="#FFFFFF" fillOpacity="0.45" />
              </svg>
            </div>
            {/* طبقة العبارات الهادئة من أسئلة الاستمارة الفعلية */}
            <div
              className="pointer-events-none absolute inset-0"
              aria-hidden="true"
              style={{
                WebkitMaskImage:
                  'radial-gradient(ellipse 52% 65% at 50% 52%, transparent 38%, black 100%)',
                maskImage:
                  'radial-gradient(ellipse 52% 65% at 50% 52%, transparent 38%, black 100%)',
              }}
            >
              <style>{`
                @keyframes ehsan-ambient-whisper {
                  0%, 100% { opacity: 0; }
                  10%, 24% { opacity: 0.12; }
                  36% { opacity: 0; }
                }
                .ehsan-ambient-whisper {
                  opacity: 0;
                  animation-name: ehsan-ambient-whisper;
                  animation-timing-function: ease-in-out;
                  animation-iteration-count: infinite;
                  will-change: opacity;
                }
                @media (prefers-reduced-motion: reduce) {
                  .ehsan-ambient-whisper {
                    animation: none;
                    opacity: 0;
                  }
                }
              `}</style>
              {AMBIENT_SURVEY_PHRASES.map((phrase) => (
                <span
                  key={phrase.text}
                  className={`ehsan-ambient-whisper absolute ${phrase.positionClass} text-[10px] font-medium text-white whitespace-nowrap px-2 py-0.5 rounded-full border border-white/40`}
                  style={{
                    animationDuration: phrase.duration,
                    animationDelay: phrase.delay,
                  }}
                >
                  {phrase.text}
                </span>
              ))}
            </div>
          </div>

          <div className="relative z-10">
            <span
              aria-hidden="true"
              className="w-12 h-12 mx-auto rounded-full bg-white/15 group-hover:bg-white/20 backdrop-blur-xs ring-1 ring-white/25 flex items-center justify-center text-white transition-colors duration-150"
            >
              <Plus className="w-6 h-6 stroke-[2.2]" aria-hidden="true" />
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
