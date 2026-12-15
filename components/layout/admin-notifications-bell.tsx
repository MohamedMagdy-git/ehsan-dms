'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { useApp } from '@/context/app-context';
import {
  buildAdminNotifications,
  readAdminReadNotificationIds,
  saveAdminReadNotificationIds,
  type AdminNotificationItem,
} from '@/lib/admin/notifications';
import {
  NotificationGroupedList,
  NotificationSegmentedTabs,
  type DisplayNotificationRow,
  type NotificationFilterTab,
} from '@/components/common/notification-list-shared';
import { MobileBottomSheet } from '@/components/researcher/mobile-bottom-sheet';

type AdminFilterTab = 'all' | 'unread' | 'notes';

type AdminDisplayRow = DisplayNotificationRow & {
  source: AdminNotificationItem;
};

interface AdminNotificationsHeaderProps {
  unreadCount: number;
  filterTabs: ReadonlyArray<NotificationFilterTab<AdminFilterTab>>;
  activeFilter: AdminFilterTab;
  onChangeFilter: (tab: AdminFilterTab) => void;
  onMarkAllRead: () => void;
  onClose?: () => void;
  variant: 'desktop' | 'mobile';
}

function AdminNotificationsHeader({
  unreadCount,
  filterTabs,
  activeFilter,
  onChangeFilter,
  onMarkAllRead,
  onClose,
  variant,
}: AdminNotificationsHeaderProps) {
  const isMobile = variant === 'mobile';

  return (
    <div
      className={`px-4 pb-3 space-y-3 border-b border-slate-100 ${
        isMobile ? 'pt-1.5' : 'pt-3.5'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h2
            className={`${
              isMobile ? 'text-base' : 'text-sm'
            } font-bold text-slate-900 whitespace-nowrap`}
          >
            الإشعارات
          </h2>
          {unreadCount > 0 && (
            <span className="bg-slate-100 text-[#005756] text-[11px] px-2 py-0.5 rounded-full font-semibold tabular-nums">
              {unreadCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {unreadCount > 0 && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#005756] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <CheckCheck size={14} aria-hidden="true" />
              <span>تحديد الكل كمقروء</span>
            </button>
          )}

          {isMobile && onClose && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onClose}
              aria-label="إغلاق الإشعارات"
              className="w-8 h-8 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors cursor-pointer shrink-0"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div onPointerDown={(e) => e.stopPropagation()}>
        <NotificationSegmentedTabs
          tabs={filterTabs}
          activeTab={activeFilter}
          onChange={onChangeFilter}
          layoutId={isMobile ? 'admin-notif-filter-pill-mobile' : 'admin-notif-filter-pill'}
        />
      </div>
    </div>
  );
}

export function AdminNotificationsBell() {
  const { cases, caseNotes, openCaseDetails } = useApp();
  const prefersReducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [activeFilter, setActiveFilter] = useState<AdminFilterTab>('all');
  const [readIds, setReadIds] = useState<Set<string>>(() => readAdminReadNotificationIds());
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const mediaQuery = window.matchMedia('(max-width: 639px)');
    const syncViewport = () => setIsMobileViewport(mediaQuery.matches);
    syncViewport();

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', syncViewport);
      return () => mediaQuery.removeEventListener('change', syncViewport);
    }

    mediaQuery.addListener(syncViewport);
    return () => mediaQuery.removeListener(syncViewport);
  }, []);

  const notifications = useMemo(
    () => buildAdminNotifications(cases, caseNotes, readIds),
    [cases, caseNotes, readIds]
  );

  const unreadCount = useMemo(
    () => notifications.filter((item) => item.isUnread).length,
    [notifications]
  );

  const notesCount = useMemo(
    () => notifications.filter((item) => item.kind === 'researcher_note').length,
    [notifications]
  );

  const filterTabs = useMemo<ReadonlyArray<NotificationFilterTab<AdminFilterTab>>>(
    () => [
      { id: 'all', label: 'الكل', count: notifications.length },
      { id: 'unread', label: 'غير مقروء', count: unreadCount },
      { id: 'notes', label: 'الملاحظات', count: notesCount },
    ],
    [notifications.length, unreadCount, notesCount]
  );

  const filteredRows = useMemo<AdminDisplayRow[]>(() => {
    const filtered = notifications.filter((item) => {
      if (activeFilter === 'unread') return item.isUnread;
      if (activeFilter === 'notes') return item.kind === 'researcher_note';
      return true;
    });

    return filtered.map((item) => ({
      id: item.id,
      iconKind:
        item.kind === 'researcher_note'
          ? 'note'
          : item.kind === 'pending_review'
            ? 'review'
            : 'overdue',
      senderName: item.senderName,
      headline: item.headline,
      caseLabel: item.caseLabel,
      quoteText: item.quoteText,
      detailLine: item.detailLine,
      timeLabel: item.timeLabel,
      bucket: item.bucket,
      isUnread: item.isUnread,
      source: item,
    }));
  }, [notifications, activeFilter]);

  const handleClose = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    if (!open || isMobileViewport) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open, isMobileViewport]);

  const markRead = (idsToAdd: string[]) => {
    setReadIds((prev) => {
      const next = new Set(prev);
      for (const id of idsToAdd) next.add(id);
      saveAdminReadNotificationIds(next);
      return next;
    });
  };

  const handleSelectRow = (row: AdminDisplayRow) => {
    if (row.source.isUnread) {
      markRead([row.source.id]);
    }
    setOpen(false);
    openCaseDetails(row.source.caseId, row.source.targetTab);
  };

  const handleMarkAllRead = () => {
    markRead(notifications.map((item) => item.id));
  };

  const notificationsFeed = (
    <NotificationGroupedList
      items={filteredRows}
      filterKey={activeFilter}
      emptyLabel={
        activeFilter === 'unread' ? 'لا توجد إشعارات جديدة' : 'لا توجد إشعارات'
      }
      onSelect={handleSelectRow}
    />
  );

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          unreadCount > 0 ? `الإشعارات (${unreadCount} غير مقروء)` : 'الإشعارات'
        }
        className="relative w-9 h-9 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25"
      >
        <Bell size={17} aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1.5 -right-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#005756] text-white text-[10px] font-bold leading-none tabular-nums ring-2 ring-white pointer-events-none select-none"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Desktop & Tablet (>= 640px): Calm Dropdown Popover */}
      {!isMobileViewport && (
        <AnimatePresence>
          {open && (
            <motion.div
              key="admin-notifications-popover"
              role="dialog"
              aria-label="الإشعارات"
              dir="rtl"
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -6 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: 'easeOut' }}
              className="absolute left-0 top-11 z-50 w-[388px] max-w-[calc(100vw-5.5rem)] md:max-w-[calc(100vw-2rem)] origin-top-left rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden"
            >
              <AdminNotificationsHeader
                unreadCount={unreadCount}
                filterTabs={filterTabs}
                activeFilter={activeFilter}
                onChangeFilter={setActiveFilter}
                onMarkAllRead={handleMarkAllRead}
                variant="desktop"
              />

              <div className="max-h-[420px] overflow-y-auto overscroll-contain">
                {notificationsFeed}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Mobile (< 640px): Unified Draggable Bottom Sheet above MobileBottomNav */}
      {isMobileViewport && (
        <MobileBottomSheet
          isOpen={open}
          onClose={handleClose}
          ariaLabel="الإشعارات"
          zIndexClassName="z-[70]"
          header={
            <AdminNotificationsHeader
              unreadCount={unreadCount}
              filterTabs={filterTabs}
              activeFilter={activeFilter}
              onChangeFilter={setActiveFilter}
              onMarkAllRead={handleMarkAllRead}
              onClose={handleClose}
              variant="mobile"
            />
          }
        >
          {notificationsFeed}
        </MobileBottomSheet>
      )}
    </div>
  );
}
