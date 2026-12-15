import { formatCaseCode } from '@/lib/case-code';
import {
  getTimeBucket,
  isManagementAuthoredNote,
  type NotificationTimeBucket,
} from '@/lib/admin/notifications';
import {
  getFollowUpUrgencyWeight,
  isAdminActionCase,
  isAdminAssignedDraft,
  isUnreadAdminAlert,
} from '@/lib/researcher/assignment';
import {
  formatRelativeNoteTime,
  getNoteSortTimestamp,
} from '@/components/cases/details/activity/activity-helpers';
import type { CaseNote } from '@/types';
import { Case, CaseStatus } from '@/types/field-case';

export type ResearcherNotificationKind = 'team_note' | 'assignment' | 'action_required';

export interface ResearcherNotificationItem {
  id: string;
  kind: ResearcherNotificationKind;
  caseId: string;
  senderName?: string;
  headline: string;
  caseLabel: string;
  quoteText?: string;
  detailLine?: string;
  timeLabel?: string;
  timestamp: number;
  bucket: NotificationTimeBucket;
  targetTab: 'notes' | 'overview';
  isUnread: boolean;
}

const RESEARCHER_READ_STORAGE_KEY = 'ihsan_researcher_read_notifs_v1';

export function readResearcherReadNotificationIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(RESEARCHER_READ_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? new Set(parsed.filter((v): v is string => typeof v === 'string'))
      : new Set();
  } catch {
    return new Set();
  }
}

export function saveResearcherReadNotificationIds(ids: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RESEARCHER_READ_STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore storage quota errors
  }
}

export function markResearcherNotificationsRead(
  prev: Set<string>,
  ids: Iterable<string>
): Set<string> {
  const next = new Set(prev);
  for (const id of ids) next.add(id);
  saveResearcherReadNotificationIds(next);
  return next;
}

function parseTimestamp(raw?: string): number {
  if (!raw) return 0;
  const parsed = Date.parse(raw);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function buildFieldCaseBadgeLabel(item: Case): string {
  const familyName = (item.form.head.fullName || 'حالة').trim();
  return `${familyName} · ${formatCaseCode(item.caseNo)}`;
}

/**
 * Combines management team notes (non-private, management-authored ONLY)
 * with admin assignments & revision alerts for the active researcher's cases.
 */
export function buildResearcherNotifications(
  cases: Case[],
  caseNotes: CaseNote[],
  readIds: Set<string>
): ResearcherNotificationItem[] {
  const activeCases = cases.filter((c) => c.status !== CaseStatus.Deleted);
  const activeCaseMap = new Map<string, Case>(activeCases.map((c) => [c.id, c]));

  const items: ResearcherNotificationItem[] = [];

  // 1. Admin/management "team" notes only (never private notes, never researcher's own notes)
  for (const note of caseNotes) {
    if (note.isPrivate) continue;
    if (!isManagementAuthoredNote(note)) continue;
    const targetCase = activeCaseMap.get(note.caseId);
    if (!targetCase) continue;

    const id = `team-note:${note.id}`;
    const ts = getNoteSortTimestamp(note);
    const senderName = (note.authorName || 'الإدارة').trim();

    items.push({
      id,
      kind: 'team_note',
      caseId: targetCase.id,
      senderName,
      headline: `ملاحظة من ${senderName} على حالة`,
      caseLabel: buildFieldCaseBadgeLabel(targetCase),
      quoteText: note.content,
      timeLabel: formatRelativeNoteTime(note),
      timestamp: ts,
      bucket: getTimeBucket(ts),
      targetTab: 'notes',
      isUnread: !readIds.has(id),
    });
  }

  // 2. Admin-assigned drafts and cases requiring field action
  const actionCases = activeCases
    .filter((c) => isAdminActionCase(c))
    .sort((a, b) => getFollowUpUrgencyWeight(b) - getFollowUpUrgencyWeight(a));

  for (const item of actionCases) {
    const id = `case-alert:${item.id}`;
    const isDraftAssignment = isAdminAssignedDraft(item);
    const ts = parseTimestamp(item.lastUpdatedAt) || 0;
    const headline = isDraftAssignment
      ? 'تكليف بمتابعة حالة'
      : item.status === CaseStatus.UpdateRequired
        ? 'تحديث بيانات وزيارة دورية'
        : 'مطلوب استكمال بيانات حالة';

    const detailLine = isDraftAssignment
      ? `استكمال البحث الميداني في ${item.area}`
      : item.returnNote ||
        (item.status === CaseStatus.UpdateRequired
          ? `مراجعة وتحديث بيانات الأسرة · ${item.area}`
          : `يرجى استيفاء النواقص المطلوبة · ${item.area}`);

    items.push({
      id,
      kind: isDraftAssignment ? 'assignment' : 'action_required',
      caseId: item.id,
      headline,
      caseLabel: buildFieldCaseBadgeLabel(item),
      detailLine,
      timeLabel: item.lastUpdatedAt || undefined,
      timestamp: ts || getFollowUpUrgencyWeight(item),
      bucket: getTimeBucket(ts),
      targetTab: 'overview',
      isUnread: isUnreadAdminAlert(item) && !readIds.has(id),
    });
  }

  return items.sort((a, b) => {
    if (a.isUnread !== b.isUnread) return a.isUnread ? -1 : 1;
    if (a.kind === 'team_note' && b.kind !== 'team_note') return -1;
    if (b.kind === 'team_note' && a.kind !== 'team_note') return 1;
    return b.timestamp - a.timestamp;
  });
}
