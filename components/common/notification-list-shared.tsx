'use client';

import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Bell,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
} from 'lucide-react';
import type { NotificationTimeBucket } from '@/lib/admin/notifications';

export type NotificationIconKind = 'note' | 'review' | 'overdue' | 'task';

export interface DisplayNotificationRow {
  id: string;
  iconKind: NotificationIconKind;
  senderName?: string;
  headline: string;
  caseLabel: string;
  quoteText?: string;
  detailLine?: string;
  timeLabel?: string;
  bucket: NotificationTimeBucket;
  isUnread: boolean;
}

export interface NotificationFilterTab<T extends string> {
  id: T;
  label: string;
  count: number;
}

/**
 * Extracts clean 2-letter Arabic initials while ignoring honorific prefixes
 * (أ. / م. / د. / أستاذ / دكتور / مهندس) and leading "ال" on the second word.
 * Examples: "أ. أحمد الجزار" -> "أج", "أ. هبة الشامي" -> "هش".
 */
export function getArabicInitials(name?: string): string {
  const cleaned = (name || '')
    .trim()
    .replace(/^(?:(?:أ|م|د)\s*[.\-/]\s*|(?:الأستاذة?|أستاذة?|الدكتورة?|دكتورة?|المهندسة?|مهندسة?)\s+)+/gu, '')
    .trim();

  if (!cleaned) return 'إ';

  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].charAt(0);
  }

  const firstChar = parts[0].charAt(0);
  const secondWord =
    parts[1].startsWith('ال') && parts[1].length > 2
      ? parts[1].slice(2)
      : parts[1];
  const secondChar = secondWord.charAt(0);
  return `${firstChar}${secondChar}`;
}

function NotificationRowAvatar({
  iconKind,
  senderName,
}: {
  iconKind: NotificationIconKind;
  senderName?: string;
}) {
  if (iconKind === 'note') {
    return (
      <span
        aria-hidden="true"
        className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 text-xs font-bold flex items-center justify-center shrink-0 select-none tracking-tight"
      >
        {getArabicInitials(senderName)}
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0"
    >
      {iconKind === 'review' ? (
        <ClipboardCheck size={16} />
      ) : iconKind === 'overdue' ? (
        <CalendarClock size={16} />
      ) : (
        <ClipboardList size={16} />
      )}
    </span>
  );
}

export function NotificationSegmentedTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  layoutId,
}: {
  tabs: ReadonlyArray<NotificationFilterTab<T>>;
  activeTab: T;
  onChange: (tab: T) => void;
  layoutId: string;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      role="tablist"
      aria-label="تصفية الإشعارات"
      className="flex items-center gap-1 rounded-xl bg-slate-100/90 p-1"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`relative flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
              isActive
                ? 'text-[#005756]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 460, damping: 36 }
                }
                aria-hidden="true"
                className="absolute inset-0 rounded-lg bg-white shadow-2xs"
              />
            )}
            <span className="relative z-10 truncate">{tab.label}</span>
            <span
              className={`relative z-10 text-[10px] font-semibold tabular-nums px-1.5 py-0.2 rounded-md transition-colors ${
                isActive
                  ? 'bg-slate-100 text-[#005756]'
                  : 'bg-slate-200/70 text-slate-500'
              }`}
            >
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function NotificationItemRow({
  item,
  onSelect,
}: {
  item: DisplayNotificationRow;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full text-right px-3.5 py-3 transition-colors cursor-pointer block ${
        item.isUnread
          ? 'bg-slate-50/55 hover:bg-slate-50'
          : 'bg-white hover:bg-slate-50/70'
      }`}
    >
      {/* Top Row: Neutral Circle Avatar + Clean 2-Line Title/Subtitle + Time/Unread Dot */}
      <div className="flex items-center gap-3">
        <NotificationRowAvatar iconKind={item.iconKind} senderName={item.senderName} />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13px] font-semibold text-slate-800 leading-snug">
              {item.headline}
            </p>
            <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
              {item.timeLabel && (
                <span className="text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
                  {item.timeLabel}
                </span>
              )}
              {item.isUnread && (
                <span
                  aria-label="غير مقروء"
                  className="w-2 h-2 rounded-full bg-[#005756] shrink-0"
                />
              )}
            </div>
          </div>

          <p className="mt-0.5 text-xs text-slate-500 font-normal truncate tabular-nums">
            {item.caseLabel}
          </p>
        </div>
      </div>

      {/* Note Box (Notes & Replies) or Detail Line (Overdue / Assignment) */}
      {item.quoteText ? (
        <p className="mt-2 mr-12 bg-slate-50 border border-slate-200/70 rounded-xl px-3 py-2 text-xs text-slate-600 leading-relaxed line-clamp-2">
          {item.quoteText}
        </p>
      ) : item.detailLine ? (
        <p className="mt-1.5 mr-12 text-xs text-slate-500 leading-relaxed line-clamp-2">
          {item.detailLine}
        </p>
      ) : null}
    </button>
  );
}

export function NotificationGroupedList<T extends DisplayNotificationRow>({
  items,
  emptyLabel,
  onSelect,
  filterKey,
}: {
  items: ReadonlyArray<T>;
  emptyLabel: string;
  onSelect: (item: T) => void;
  filterKey?: string;
}) {
  const prefersReducedMotion = useReducedMotion();

  if (items.length === 0) {
    return (
      <motion.div
        key={`empty-${filterKey ?? 'default'}`}
        initial={prefersReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: 'easeOut' }}
        className="py-10 px-4 text-center flex flex-col items-center justify-center gap-2.5"
      >
        <span
          aria-hidden="true"
          className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center"
        >
          <Bell size={18} />
        </span>
        <p className="text-xs font-medium text-slate-500">{emptyLabel}</p>
      </motion.div>
    );
  }

  const todayItems = items.filter((item) => item.bucket === 'today');
  const olderItems = items.filter((item) => item.bucket === 'older');

  const sections: Array<{ key: string; label: string; rows: T[] }> = [];
  if (todayItems.length > 0) {
    sections.push({ key: 'today', label: 'اليوم', rows: todayItems });
  }
  if (olderItems.length > 0) {
    sections.push({ key: 'older', label: 'الأقدم', rows: olderItems });
  }

  return (
    <motion.div
      key={`list-${filterKey ?? 'default'}`}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 3 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: 'easeOut' }}
    >
      {sections.map((section) => (
        <div key={section.key}>
          <div className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur-xs border-y border-slate-200/70 px-3.5 py-1.5 text-[11px] font-semibold text-slate-500">
            {section.label}
          </div>
          <div className="divide-y divide-slate-100">
            {section.rows.map((item) => (
              <NotificationItemRow
                key={item.id}
                item={item}
                onSelect={() => onSelect(item)}
              />
            ))}
          </div>
        </div>
      ))}
    </motion.div>
  );
}
