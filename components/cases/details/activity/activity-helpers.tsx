import React from 'react';
import type {
  AppUserRole,
  CaseNote,
  CaseNoteCategory,
  FieldVisit,
  ResearcherProfile,
  UserSessionProfile,
} from '@/types';

export interface MentionCandidate {
  id: string;
  name: string;
  roleLabel: string;
}

export type TimelineStreamItem =
  | { kind: 'note'; id: string; sortTime: number; note: CaseNote }
  | { kind: 'visit'; id: string; sortTime: number; visit: FieldVisit };

export const ACTIVITY_CATEGORY_OPTIONS: Array<{ value: CaseNoteCategory; label: string }> = [
  { value: 'followup', label: 'متابعة دورية' },
  { value: 'committee', label: 'قرار لجنة' },
  { value: 'financial', label: 'تنبيه مالي / صرف' },
  { value: 'urgent', label: 'عاجلة' },
];

export const ACTIVITY_CATEGORY_LABELS: Record<CaseNoteCategory, string> = {
  general: 'ملاحظة عامة',
  followup: 'متابعة دورية',
  committee: 'قرار لجنة',
  financial: 'تنبيه مالي / صرف',
  warning: 'تنبيه عاجل',
  urgent: 'عاجلة',
};

export const ACTIVITY_CATEGORY_HASHTAGS: Record<CaseNoteCategory, string> = {
  general: '#ملاحظة_عامة',
  followup: '#متابعة_دورية',
  committee: '#قرار_لجنة',
  financial: '#تنبيه_مالي',
  warning: '#تنبيه_عاجل',
  urgent: '#عاجلة',
};

const YEAR_2026_START_MS = Date.UTC(2026, 0, 1);
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

export function getNoteSortTimestamp(note: CaseNote): number {
  const ts = note.timestamp || 0;
  if (ts > 0 && ts < YEAR_2026_START_MS && note.createdAt?.includes('2026')) {
    return ts + ONE_YEAR_MS;
  }
  return ts;
}

export function formatRelativeNoteTime(note: CaseNote): string {
  const ts = getNoteSortTimestamp(note);
  if (!ts || ts <= 0) return note.createdAt || '';

  const now = Date.now();
  const diffMs = now - ts;

  if (diffMs < 60_000) return 'الآن';
  if (diffMs < 3_600_000) {
    const mins = Math.floor(diffMs / 60_000);
    if (mins === 1) return 'منذ دقيقة';
    if (mins === 2) return 'منذ دقيقتين';
    return mins <= 10 ? `منذ ${mins} دقائق` : `منذ ${mins} دقيقة`;
  }

  const nowDate = new Date(now);
  const todayStart = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()).getTime();
  const yesterdayStart = todayStart - 86_400_000;

  if (ts >= todayStart) {
    const hrs = Math.floor(diffMs / 3_600_000);
    if (hrs === 1) return 'منذ ساعة';
    if (hrs === 2) return 'منذ ساعتين';
    return hrs <= 10 ? `منذ ${hrs} ساعات` : `منذ ${hrs} ساعة`;
  }

  if (ts >= yesterdayStart) return 'أمس';

  const daysAgo = Math.floor((todayStart - ts) / 86_400_000) + 1;
  if (daysAgo < 7) {
    return daysAgo === 2 ? 'منذ يومين' : `منذ ${daysAgo} أيام`;
  }

  const targetDate = new Date(ts);
  return targetDate.toLocaleDateString('ar-EG-u-nu-latn', {
    day: 'numeric',
    month: 'short',
    ...(targetDate.getFullYear() !== nowDate.getFullYear() ? { year: 'numeric' } : {}),
  });
}

export function formatFullNoteTooltip(note: CaseNote): string {
  if (note.createdAt?.trim()) return note.createdAt.trim();
  const ts = getNoteSortTimestamp(note);
  if (!ts || ts <= 0) return '';
  return new Date(ts).toLocaleString('ar-EG-u-nu-latn', {
    dateStyle: 'long',
    timeStyle: 'short',
  });
}

export function getVisitSortTimestamp(visit: FieldVisit): number {
  if (!visit.visitDate) return 0;
  const parsed = Date.parse(`${visit.visitDate}T12:00:00`);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function buildActivityStream(
  notes: CaseNote[],
  visits: FieldVisit[],
  includeVisits: boolean
): TimelineStreamItem[] {
  const items: TimelineStreamItem[] = notes.map((note) => ({
    kind: 'note',
    id: `note-${note.id}`,
    sortTime: getNoteSortTimestamp(note),
    note,
  }));

  if (includeVisits) {
    visits.forEach((visit) => {
      items.push({
        kind: 'visit',
        id: `visit-${visit.id}`,
        sortTime: getVisitSortTimestamp(visit),
        visit,
      });
    });
  }

  return items.sort((a, b) => a.sortTime - b.sortTime);
}

export function buildMentionCandidates(
  allSessionProfiles: Record<AppUserRole, UserSessionProfile>,
  researcherProfiles: ResearcherProfile[]
): MentionCandidate[] {
  const seen = new Set<string>();
  const list: MentionCandidate[] = [];

  const addCandidate = (id: string, rawName?: string, roleLabel?: string) => {
    const name = (rawName || '').trim();
    const key = name.replace(/\s+/g, ' ');
    if (!name || seen.has(key)) return;
    seen.add(key);
    list.push({ id, name, roleLabel: roleLabel || 'عضو الفريق' });
  };

  (['admin', 'finance'] as const).forEach((roleKey) => {
    const profile = allSessionProfiles[roleKey];
    if (profile) {
      addCandidate(`role-${roleKey}`, profile.name, profile.title || profile.badgeLabel);
    }
  });

  researcherProfiles
    .filter((r) => r.status !== 'inactive')
    .forEach((r) => addCandidate(r.id, r.name, r.roleTitle || 'باحث ميداني'));

  return list;
}

const UNASSIGNED_PLACEHOLDERS = new Set([
  'غير محدد',
  'غير مسند',
  'غير مسندة',
  'لا يوجد',
  '-',
  '—',
]);

export function buildAssignedResearcherMention(
  assignedResearcherName?: string,
  assignedResearcherId?: string,
  researcherProfiles: ResearcherProfile[] = []
): MentionCandidate[] {
  const cleanId = (assignedResearcherId || '').trim();
  const cleanName = (assignedResearcherName || '').trim().replace(/\s+/g, ' ');

  if (cleanId) {
    const byId = researcherProfiles.find((r) => r.id === cleanId);
    if (byId?.name?.trim()) {
      return [
        {
          id: byId.id,
          name: byId.name.trim(),
          roleLabel: byId.roleTitle || 'الباحث المسؤول',
        },
      ];
    }
  }

  if (!cleanName || UNASSIGNED_PLACEHOLDERS.has(cleanName)) {
    return [];
  }

  const byName = researcherProfiles.find(
    (r) => r.name.trim().replace(/\s+/g, ' ') === cleanName
  );
  if (byName) {
    return [
      {
        id: byName.id,
        name: byName.name.trim(),
        roleLabel: byName.roleTitle || 'الباحث المسؤول',
      },
    ];
  }

  return [
    {
      id: cleanId || 'assigned-researcher',
      name: cleanName,
      roleLabel: 'الباحث المسؤول',
    },
  ];
}

export function renderNoteWithMentions(text: string, mentionNames: string[]) {
  if (!mentionNames.length || !text.includes('@')) return text;
  const escaped = [...mentionNames]
    .sort((a, b) => b.length - a.length)
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(@(?:${escaped.join('|')}))`, 'g');
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    part.startsWith('@') && mentionNames.some((n) => `@${n}` === part) ? (
      <span
        key={idx}
        className="font-semibold text-[#005756] bg-[#005756]/10 px-1 py-0.2 rounded"
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export function playSendSound(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.08);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    gain.gain.linearRampToValueAtTime(0, now + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.onended = () => {
      ctx.close().catch(() => {});
    };

    osc.start(now);
    osc.stop(now + 0.085);
  } catch {
    // Ignore browser autoplay or AudioContext restrictions silently
  }
}


