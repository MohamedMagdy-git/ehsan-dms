'use client';

import React, { useMemo, useState } from 'react';
import { CheckCheck, X } from 'lucide-react';
import type { ResearcherNotificationItem } from '@/lib/researcher/notifications';
import {
  NotificationGroupedList,
  NotificationSegmentedTabs,
  type DisplayNotificationRow,
  type NotificationFilterTab,
} from '@/components/common/notification-list-shared';
import { MobileBottomSheet } from './mobile-bottom-sheet';

type ResearcherFilterTab = 'all' | 'unread';

type ResearcherDisplayRow = DisplayNotificationRow & {
  source: ResearcherNotificationItem;
};

export interface ResearcherNotificationsSheetProps {
  isOpen: boolean;
  notifications: ResearcherNotificationItem[];
  unreadCount: number;
  onClose: () => void;
  onSelectNotification: (item: ResearcherNotificationItem) => void;
  onMarkAllRead?: () => void;
}

export function ResearcherNotificationsSheet({
  isOpen,
  notifications,
  unreadCount,
  onClose,
  onSelectNotification,
  onMarkAllRead,
}: ResearcherNotificationsSheetProps) {
  const [activeFilter, setActiveFilter] = useState<ResearcherFilterTab>('all');

  const filterTabs = useMemo<ReadonlyArray<NotificationFilterTab<ResearcherFilterTab>>>(
    () => [
      { id: 'all', label: 'الكل', count: notifications.length },
      { id: 'unread', label: 'غير مقروء', count: unreadCount },
    ],
    [notifications.length, unreadCount]
  );

  const filteredRows = useMemo<ResearcherDisplayRow[]>(() => {
    const filtered =
      activeFilter === 'unread'
        ? notifications.filter((item) => item.isUnread)
        : notifications;

    return filtered.map((item) => ({
      id: item.id,
      iconKind: item.kind === 'team_note' ? 'note' : 'task',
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

  const headerContent = (
    <div className="px-4 pt-1.5 pb-3 space-y-3 border-b border-slate-100">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-base font-bold text-slate-900 whitespace-nowrap">
            الإشعارات
          </h2>
          {unreadCount > 0 && (
            <span className="bg-slate-100 text-[#005756] text-[11px] px-2 py-0.5 rounded-full font-semibold tabular-nums">
              {unreadCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {unreadCount > 0 && onMarkAllRead && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#005756] transition-colors cursor-pointer whitespace-nowrap"
            >
              <CheckCheck size={14} aria-hidden="true" />
              <span>تحديد الكل كمقروء</span>
            </button>
          )}

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onClose}
            aria-label="إغلاق الإشعارات"
            className="w-8 h-8 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      <NotificationSegmentedTabs
        tabs={filterTabs}
        activeTab={activeFilter}
        onChange={setActiveFilter}
        layoutId="researcher-notif-filter-pill"
      />
    </div>
  );

  return (
    <MobileBottomSheet
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="الإشعارات"
      header={headerContent}
    >
      <NotificationGroupedList
        items={filteredRows}
        filterKey={activeFilter}
        emptyLabel={
          activeFilter === 'unread' ? 'لا توجد إشعارات جديدة' : 'لا توجد إشعارات'
        }
        onSelect={(row) => {
          onClose();
          onSelectNotification(row.source);
        }}
      />
    </MobileBottomSheet>
  );
}
