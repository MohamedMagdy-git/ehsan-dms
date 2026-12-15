'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import { Bell } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/use-online-status';
import type { ResearcherNotificationItem } from '@/lib/researcher/notifications';
import { ResearcherNotificationsSheet } from './researcher-notifications-sheet';

export interface HomeUtilityHeaderProps {
  researcherName: string;
  notifications: ResearcherNotificationItem[];
  unreadCount: number;
  onSelectNotification: (item: ResearcherNotificationItem) => void;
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
  notifications,
  unreadCount,
  onSelectNotification,
  onMarkAlertsRead,
}: HomeUtilityHeaderProps) {
  const { isOnline } = useOnlineStatus();
  const [alertsOpen, setAlertsOpen] = useState(false);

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

        {/* Left (RTL): Date Capsule + Calm Notification Bell */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="bg-white/80 backdrop-blur-md border border-slate-200/70 text-slate-600 text-xs px-3 py-1.5 rounded-full tabular-nums whitespace-nowrap">
            {dateLabel}
          </span>

          <button
            type="button"
            onClick={() => setAlertsOpen(true)}
            aria-expanded={alertsOpen}
            aria-haspopup="dialog"
            aria-label={
              unreadCount > 0 ? `الإشعارات (${unreadCount} غير مقروء)` : 'الإشعارات'
            }
            className="relative w-10 h-10 rounded-full bg-white/80 backdrop-blur-md border border-slate-200/70 flex items-center justify-center text-slate-500 hover:bg-white hover:text-slate-800 transition-transform duration-150 ease-out active:scale-95 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25"
          >
            <Bell size={17} aria-hidden="true" />
            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#005756] text-white text-[10px] font-bold leading-none tabular-nums ring-2 ring-white pointer-events-none select-none"
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>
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

      {/* Calm Mobile Bottom Sheet */}
      <ResearcherNotificationsSheet
        isOpen={alertsOpen}
        notifications={notifications}
        unreadCount={unreadCount}
        onClose={() => setAlertsOpen(false)}
        onSelectNotification={onSelectNotification}
        onMarkAllRead={onMarkAlertsRead}
      />
    </div>
  );
}
