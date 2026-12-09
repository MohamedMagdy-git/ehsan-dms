'use client';

import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Bell } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { formatCaseCode } from '@/lib/case-code';
import { isAdminAssignedDraft, isUnreadAdminAlert } from '@/lib/researcher/assignment';
import { Case, CaseStatus } from '@/types/field-case';

export interface HomeUtilityHeaderProps {
  researcherName: string;
  alertCases: Case[];
  unreadCount: number;
  onSelectCase: (id: string) => void;
  onMarkAlertsRead?: () => void;
}

function subscribeDay(callback: () => void): () => void {
  const id = setInterval(callback, 60_000);
  return () => clearInterval(id);
}

function getDaySnapshot(): string {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
}

function getServerDaySnapshot(): string {
  return 'ssr';
}

export function HomeUtilityHeader({
  researcherName,
  alertCases,
  unreadCount,
  onSelectCase,
  onMarkAlertsRead,
}: HomeUtilityHeaderProps) {
  const { isOnline } = useOnlineStatus();
  const [alertsOpen, setAlertsOpen] = useState(false);

  useEffect(() => {
    if (!alertsOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAlertsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [alertsOpen]);

  const dayKey = useSyncExternalStore(
    subscribeDay,
    getDaySnapshot,
    getServerDaySnapshot
  );

  const dateLabel = useMemo(() => {
    if (dayKey === 'ssr') return 'اليوم';
    return new Intl.DateTimeFormat('ar-EG', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(new Date());
  }, [dayKey]);

  const cleanName = researcherName.trim() || 'أحمد';
  const avatarInitial = cleanName.replace(/^[أد]\.\s*/, '').trim().charAt(0) || 'أ';

  return (
    <div className="space-y-4">
      {/* Native Top Utility Row */}
      <div className="relative flex items-center justify-between gap-3">
        {/* Right (RTL): Circular Personal Avatar + Live Online Dot */}
        <div
          aria-label={`${researcherName} - ${isOnline ? 'متصل بالشبكة' : 'غير متصل'}`}
          className="relative w-10 h-10 rounded-full bg-slate-100 border border-slate-200/80 flex items-center justify-center text-slate-700 font-bold text-sm shadow-xs select-none shrink-0"
        >
          <span>{avatarInitial}</span>
          <span
            aria-hidden="true"
            className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-[#F8FAFC] ${
              isOnline ? 'bg-emerald-500' : 'bg-slate-400'
            }`}
          />
        </div>

        {/* Left (RTL): Pearlescent Date Capsule + Notification Bell */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="bg-white/80 backdrop-blur-md border border-slate-200/70 text-slate-600 text-xs px-3 py-1.5 rounded-full tabular-nums whitespace-nowrap">
            {dateLabel}
          </span>

          <button
            type="button"
            onClick={() => setAlertsOpen((prev) => !prev)}
            aria-expanded={alertsOpen}
            aria-haspopup="dialog"
            aria-label={
              unreadCount > 0
                ? `إشعارات المتابعة الميدانية (${unreadCount} غير مقروء)`
                : 'إشعارات المتابعة الميدانية'
            }
            className="relative w-10 h-10 rounded-full bg-white/80 backdrop-blur-md border border-slate-200/70 flex items-center justify-center text-slate-700 hover:bg-white transition-transform duration-150 ease-out active:scale-95 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25"
          >
            <Bell size={17} aria-hidden="true" />
            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow-xs border-2 border-white"
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* Backdrop Overlay for Click-Outside Dismissal */}
        <div
          aria-hidden="true"
          onClick={() => setAlertsOpen(false)}
          className={`fixed inset-0 z-40 bg-slate-900/10 backdrop-blur-[1px] transition-opacity duration-200 ease-out motion-reduce:transition-none ${
            alertsOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        />

        {/* Calm UI Floating Notification Popover */}
        <div
          role="dialog"
          aria-label="تنبيهات الإدارة"
          aria-hidden={!alertsOpen}
          className={`absolute left-0 top-12 z-50 w-80 max-w-[90vw] rounded-2xl bg-white/98 backdrop-blur-md border border-slate-200/90 shadow-2xl p-3 space-y-2.5 origin-top-left transition-all duration-200 ease-out motion-reduce:transition-none ${
            alertsOpen
              ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
              : 'opacity-0 scale-95 -translate-y-1 pointer-events-none'
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold text-slate-900 whitespace-nowrap">
                تنبيهات الإدارة
              </span>
              <span className="bg-slate-100 text-slate-700 text-xs px-2 py-0.5 rounded-full font-medium tabular-nums">
                {alertCases.length}
              </span>
            </div>
            {unreadCount > 0 && onMarkAlertsRead && (
              <button
                type="button"
                tabIndex={alertsOpen ? 0 : -1}
                onClick={onMarkAlertsRead}
                className="text-xs text-slate-500 hover:text-[#005756] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                تحديد الكل كمقروء
              </button>
            )}
          </div>

          {alertCases.length > 0 ? (
            <div className="space-y-1.5 max-h-72 overflow-y-auto">
              {alertCases.map((item) => {
                const isUnread = isUnreadAdminAlert(item);
                const subtitle = isAdminAssignedDraft(item)
                  ? `تكليف إداري جديد · ${formatCaseCode(item.caseNo)} · ${item.area}`
                  : item.returnNote ||
                    (item.status === CaseStatus.UpdateRequired
                      ? `تحديث بيانات دوري · ${item.area}`
                      : `${item.status} · ${item.area}`);

                return (
                  <button
                    key={item.id}
                    type="button"
                    tabIndex={alertsOpen ? 0 : -1}
                    onClick={() => {
                      setAlertsOpen(false);
                      onSelectCase(item.id);
                    }}
                    className={`w-full text-right rounded-xl p-2.5 transition-colors cursor-pointer ${
                      isUnread
                        ? 'bg-slate-50/80 border border-slate-200/70 active:bg-slate-100/80'
                        : 'bg-transparent border border-transparent active:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`text-xs truncate ${
                          isUnread ? 'font-semibold text-slate-900' : 'font-medium text-slate-500'
                        }`}
                      >
                        {item.form.head.fullName}
                      </p>
                      {isUnread && (
                        <span
                          aria-label="غير مقروء"
                          className="w-1.5 h-1.5 rounded-full bg-[#005756] shrink-0"
                        />
                      )}
                    </div>
                    <p
                      className={`text-[11px] truncate mt-0.5 ${
                        isUnread ? 'text-slate-600' : 'text-slate-400'
                      }`}
                    >
                      {subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-3 text-center">
              لا توجد تكليفات أو تنبيهات جديدة
            </p>
          )}
        </div>
      </div>

      {/* Official Institutional Greeting */}
      <section aria-label="الترحيب اليومي">
        <p className="text-xs font-medium text-slate-500">
          أهلاً، {cleanName}
        </p>
        <h1 className="text-lg font-bold text-slate-900 mt-0.5 tracking-tight leading-snug">
          جاهز لجولة اليوم؟
        </h1>
      </section>
    </div>
  );
}
