import React from 'react';
import type {
  AppUserRole,
  CaseNoteCategory,
  ResearcherProfile,
  UserSessionProfile,
} from '@/types';

export interface MentionCandidate {
  id: string;
  name: string;
  roleLabel: string;
}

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

export function renderNoteWithMentions(text: string, mentionNames: string[]) {
  if (!mentionNames.length || !text.includes('@')) return text;
  const escaped = [...mentionNames]
    .sort((a, b) => b.length - a.length)
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(@(?:${escaped.join('|')}))`, 'g');
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    part.startsWith('@') && mentionNames.some((n) => `@${n}` === part) ? (
      <span key={idx} className="font-semibold text-[var(--brand-primary)]">
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}
