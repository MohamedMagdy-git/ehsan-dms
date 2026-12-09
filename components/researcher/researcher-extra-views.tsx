'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { CalendarClock, ChevronLeft, FolderHeart, LayoutDashboard, Plus } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { getCaseStatusMeta } from '@/lib/case-status';
import { Case, CaseStatus } from '@/types/field-case';

export interface ScheduleViewProps {
  cases: Case[];
  onSelectCase: (id: string) => void;
}

export function ScheduleView({ cases, onSelectCase }: ScheduleViewProps) {
  const scheduledCases = useMemo(
    () =>
      cases
        .filter((c) => c.status !== CaseStatus.Deleted)
        .sort((a, b) => {
          const priorityA =
            a.status === CaseStatus.UpdateRequired || a.status === CaseStatus.NeedsCompletion ? 1 : 0;
          const priorityB =
            b.status === CaseStatus.UpdateRequired || b.status === CaseStatus.NeedsCompletion ? 1 : 0;
          if (priorityA !== priorityB) return priorityB - priorityA;
          return b.form.assessment.priority - a.form.assessment.priority;
        }),
    [cases]
  );

  return (
    <section
      dir="rtl"
      aria-label="جدول الزيارات الميدانية"
      className="flex-1 bg-[#F8FAFC] px-4 pt-4 pb-4 space-y-4"
    >
      <div className="flex items-center gap-2">
        <h1 className="text-slate-900 font-bold text-xl tracking-tight">الزيارات الميدانية</h1>
        <span className="bg-slate-100/80 border border-slate-200/70 text-slate-600 text-xs font-semibold px-2.5 py-0.5 rounded-full tabular-nums">
          {scheduledCases.length}
        </span>
      </div>

      <div className="space-y-2.5">
        {scheduledCases.map((item) => {
          const statusMeta = getCaseStatusMeta(item.status);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectCase(item.id)}
              className="w-full text-right rounded-xl bg-white border border-slate-200/80 hover:border-slate-300 p-4 flex items-center justify-between gap-3 transition-all duration-150 ease-out active:scale-[0.985] cursor-pointer select-none"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <CalendarClock size={14} className="text-[#005756] shrink-0" aria-hidden="true" />
                  <h2 className="text-sm font-bold text-slate-900 truncate">{item.form.head.fullName}</h2>
                </div>
                <p className="text-xs text-slate-500 tabular-nums truncate">
                  {item.area} · آخر تحديث {item.lastUpdatedAt}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={statusMeta.badgeClassName}>
                  {statusMeta.label}
                </span>
                <ChevronLeft size={16} className="text-slate-400" aria-hidden="true" />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export interface MoreViewProps {
  researcherName?: string;
  casesCount: number;
  onOpenCases: () => void;
  onNewCase: () => void;
}

export function MoreView({
  researcherName = 'الباحث الميداني',
  casesCount,
  onOpenCases,
  onNewCase,
}: MoreViewProps) {
  const { isOnline } = useOnlineStatus();
  const initial = researcherName.trim().charAt(0) || 'ب';

  return (
    <section
      dir="rtl"
      aria-label="المزيد"
      className="flex-1 bg-[#F8FAFC] px-4 pt-4 pb-4 space-y-4"
    >
      <h1 className="text-slate-900 font-bold text-xl tracking-tight">المزيد</h1>

      <div className="rounded-2xl bg-white border border-slate-200/80 p-4 flex items-center gap-3">
        <div className="relative w-11 h-11 rounded-full bg-slate-100 border border-slate-200/80 flex items-center justify-center text-slate-700 font-bold text-base shrink-0">
          <span>{initial}</span>
          <span
            aria-hidden="true"
            className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
              isOnline ? 'bg-emerald-500' : 'bg-slate-400'
            }`}
          />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900 truncate">{researcherName}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isOnline ? 'متصل بالشبكة · جاهز للمزامنة' : 'وضع ميداني غير متصل'}
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
        <button
          type="button"
          onClick={onNewCase}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 active:bg-slate-100/70 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
            <Plus size={17} className="text-[#005756]" aria-hidden="true" />
            <span>تسجيل بحث ميداني جديد</span>
          </span>
          <ChevronLeft size={16} className="text-slate-400" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onOpenCases}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 active:bg-slate-100/70 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
            <FolderHeart size={17} className="text-[#005756]" aria-hidden="true" />
            <span>سجل الحالات ({casesCount})</span>
          </span>
          <ChevronLeft size={16} className="text-slate-400" aria-hidden="true" />
        </button>

        <Link
          href="/"
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 active:bg-slate-100/70 transition-colors"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
            <LayoutDashboard size={17} className="text-slate-500" aria-hidden="true" />
            <span>الانتقال إلى لوحة الإدارة</span>
          </span>
          <ChevronLeft size={16} className="text-slate-400" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
