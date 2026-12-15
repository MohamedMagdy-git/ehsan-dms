import { formatCaseCode } from '@/lib/case-code';
import { normalizeCaseStatus } from '@/lib/case-status';
import {
  formatRelativeNoteTime,
  getNoteSortTimestamp,
} from '@/components/cases/details/activity/activity-helpers';
import type { BeneficiaryCase, CaseNote } from '@/types';

export type AdminNotificationKind = 'researcher_note' | 'pending_review' | 'overdue_visit';
export type NotificationTimeBucket = 'today' | 'older';

export interface AdminNotificationItem {
  id: string;
  kind: AdminNotificationKind;
  caseId: string;
  senderName?: string;
  headline: string;
  caseLabel: string;
  quoteText?: string;
  detailLine?: string;
  timeLabel: string;
  timestamp: number;
  bucket: NotificationTimeBucket;
  targetTab: 'notes' | 'profile';
  isUnread: boolean;
}

const ADMIN_READ_STORAGE_KEY = 'ihsan_admin_read_notifs_v1';

/**
 * Strictly mutually-exclusive authorship check so admin notes never appear in
 * the admin bell and researcher notes never appear in the researcher bell.
 */
export function isResearcherAuthoredNote(note: CaseNote): boolean {
  const role = (note.authorRole || '').trim();
  if (role.includes('باحث') || role.includes('باحثة')) {
    return true;
  }
  if (
    role.includes('مدير') ||
    role.includes('إدارة') ||
    role.includes('مشرف') ||
    role.includes('لجنة') ||
    role.includes('مالية') ||
    role.includes('مالي') ||
    role.includes('صندوق')
  ) {
    return false;
  }
  return note.authorId === 'researcher';
}

export function isManagementAuthoredNote(note: CaseNote): boolean {
  return !isResearcherAuthoredNote(note);
}

export function getTimeBucket(timestamp: number): NotificationTimeBucket {
  if (!timestamp || timestamp <= 0) return 'older';
  const now = new Date();
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  return timestamp >= todayStart ? 'today' : 'older';
}

export function formatOverdueDurationArabic(dueDateRaw?: string): string {
  if (!dueDateRaw) return 'موعد الزيارة متأخر';
  const parsed = Date.parse(dueDateRaw);
  if (Number.isNaN(parsed)) return 'موعد الزيارة متأخر';

  const now = new Date();
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const diffDays = Math.floor((todayStart - parsed) / 86_400_000);

  if (diffDays <= 0) return 'موعد الزيارة متأخر';
  if (diffDays === 1) return 'تأخير: يوم واحد';
  if (diffDays === 2) return 'تأخير: يومان';
  if (diffDays >= 3 && diffDays <= 10) return `تأخير: ${diffDays} أيام`;
  return `تأخير: ${diffDays} يوماً`;
}

export function readAdminReadNotificationIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(ADMIN_READ_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? new Set(parsed.filter((v): v is string => typeof v === 'string'))
      : new Set();
  } catch {
    return new Set();
  }
}

export function saveAdminReadNotificationIds(ids: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ADMIN_READ_STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore storage quota errors
  }
}

function parseDateTimestamp(raw?: string): number {
  if (!raw) return 0;
  const parsed = Date.parse(raw);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function buildCaseBadgeLabel(c: BeneficiaryCase): string {
  const familyName = (c.fullName || c.primaryName || 'حالة').trim();
  return `${familyName} · ${formatCaseCode(c.code)}`;
}

export function buildAdminNotifications(
  cases: BeneficiaryCase[],
  caseNotes: CaseNote[],
  readIds: Set<string>
): AdminNotificationItem[] {
  const activeCases = cases.filter(
    (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) !== 'deleted'
  );
  const activeCaseMap = new Map<string, BeneficiaryCase>(
    activeCases.map((c) => [c.id, c])
  );

  const items: AdminNotificationItem[] = [];

  // 1. New note or reply from a field researcher (never admin-authored notes)
  for (const note of caseNotes) {
    if (note.isPrivate) continue;
    if (!isResearcherAuthoredNote(note)) continue;
    const targetCase = activeCaseMap.get(note.caseId);
    if (!targetCase) continue;

    const id = `note:${note.id}`;
    const ts = getNoteSortTimestamp(note);
    const senderName = (note.authorName || 'باحث ميداني').trim();

    items.push({
      id,
      kind: 'researcher_note',
      caseId: targetCase.id,
      senderName,
      headline: `ملاحظة من ${senderName} على حالة`,
      caseLabel: buildCaseBadgeLabel(targetCase),
      quoteText: note.content,
      timeLabel: formatRelativeNoteTime(note),
      timestamp: ts,
      bucket: getTimeBucket(ts),
      targetTab: 'notes',
      isUnread: !readIds.has(id),
    });
  }

  // 2. New case submitted by researcher for review & approval
  for (const c of activeCases) {
    const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
    if (canonical !== 'pending_review') continue;

    const id = `review:${c.id}`;
    const ts =
      parseDateTimestamp(c.lastVisitDate) ||
      parseDateTimestamp(c.registrationDate) ||
      0;
    const researcherName = c.assignedResearcher?.trim();

    items.push({
      id,
      kind: 'pending_review',
      caseId: c.id,
      headline: 'حالة بانتظار المراجعة',
      caseLabel: buildCaseBadgeLabel(c),
      detailLine: researcherName ? `الباحث المسؤول: ${researcherName}` : undefined,
      timeLabel: c.lastVisitDate || c.registrationDate || 'قيد المراجعة',
      timestamp: ts,
      bucket: getTimeBucket(ts),
      targetTab: 'profile',
      isUnread: !readIds.has(id),
    });
  }

  // 3. Overdue field visit alerts
  for (const c of activeCases) {
    const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
    if (!c.isVisitOverdue && canonical !== 'needs_update') continue;

    const id = `overdue:${c.id}`;
    const ts = parseDateTimestamp(c.nextVisitDueDate) || 0;
    const overdueDuration = formatOverdueDurationArabic(c.nextVisitDueDate);
    const researcherPart = c.assignedResearcher?.trim()
      ? ` · ${c.assignedResearcher.trim()}`
      : '';

    items.push({
      id,
      kind: 'overdue_visit',
      caseId: c.id,
      headline: 'زيارة ميدانية متأخرة',
      caseLabel: buildCaseBadgeLabel(c),
      detailLine: `${overdueDuration}${researcherPart}`,
      timeLabel: c.nextVisitDueDate || 'متأخرة',
      timestamp: ts,
      bucket: getTimeBucket(ts),
      targetTab: 'profile',
      isUnread: !readIds.has(id),
    });
  }

  return items.sort((a, b) => {
    if (a.isUnread !== b.isUnread) return a.isUnread ? -1 : 1;
    return b.timestamp - a.timestamp;
  });
}
