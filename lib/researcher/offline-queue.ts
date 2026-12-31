import type { CaseStudyReport } from '@/types';
import type { Case } from '@/types/field-case';
import type { Answers } from '@/lib/researcher/intake-engine';

export const RESEARCHER_OFFLINE_QUEUE_KEY = 'ehsan_researcher_offline_queue';
export const RESEARCHER_OFFLINE_QUEUE_EVENT = 'ehsan_researcher_offline_queue_updated';
export const RESEARCHER_DRAFT_EVENT = 'ehsan_researcher_draft_updated';
export const RESEARCHER_LOCAL_DRAFTS_KEY = 'ehsan_researcher_local_drafts';

export interface ResearcherDraftPayload {
  answers: Answers;
  currentIndex: number;
  skippedKeys: string[];
  updatedAt: string;
}

export interface QueuedResearcherSubmission {
  id: string;
  caseId: string | null;
  caseName: string;
  queuedAt: string;
  report: CaseStudyReport;
}

function hasStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function getResearcherDraftKey(caseId?: string | null): string {
  const safeId = (caseId || 'new').trim() || 'new';
  return `ehsan_researcher_draft_${safeId}`;
}

export function readResearcherDraft(caseId?: string | null): ResearcherDraftPayload | null {
  if (!hasStorage()) return null;
  try {
    const raw = window.localStorage.getItem(getResearcherDraftKey(caseId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ResearcherDraftPayload>;
    if (!parsed || typeof parsed !== 'object' || !parsed.answers) return null;
    return {
      answers: parsed.answers,
      currentIndex: typeof parsed.currentIndex === 'number' ? Math.max(0, parsed.currentIndex) : 0,
      skippedKeys: Array.isArray(parsed.skippedKeys)
        ? parsed.skippedKeys.filter((k): k is string => typeof k === 'string')
        : [],
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function stripLargeDataUrls(answers: Answers): Answers {
  const cleaned: Answers = {};
  for (const [k, v] of Object.entries(answers)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const nextObj: Record<string, unknown> = {};
      for (const [subK, subV] of Object.entries(v as Record<string, unknown>)) {
        if (subV && typeof subV === 'object' && !Array.isArray(subV) && 'name' in subV) {
          const entry = subV as { name: string; size?: number; type?: string };
          nextObj[subK] = { name: entry.name, size: entry.size, type: entry.type };
        } else {
          nextObj[subK] = subV;
        }
      }
      cleaned[k] = nextObj;
    } else {
      cleaned[k] = v;
    }
  }
  return cleaned;
}

export function saveResearcherDraft(
  caseId: string | null | undefined,
  payload: Omit<ResearcherDraftPayload, 'updatedAt'>
): boolean {
  if (!hasStorage()) return false;
  const key = getResearcherDraftKey(caseId);
  const fullPayload: ResearcherDraftPayload = {
    ...payload,
    updatedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(key, JSON.stringify(fullPayload));
    window.dispatchEvent(new Event(RESEARCHER_DRAFT_EVENT));
    return true;
  } catch {
    try {
      const compactPayload: ResearcherDraftPayload = {
        ...fullPayload,
        answers: stripLargeDataUrls(fullPayload.answers),
      };
      window.localStorage.setItem(key, JSON.stringify(compactPayload));
      window.dispatchEvent(new Event(RESEARCHER_DRAFT_EVENT));
      return true;
    } catch {
      return false;
    }
  }
}

export function clearResearcherDraft(caseId?: string | null): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.removeItem(getResearcherDraftKey(caseId));
    window.dispatchEvent(new Event(RESEARCHER_DRAFT_EVENT));
  } catch {
    // Ignore storage cleanup error
  }
}

export function readResearcherLocalDrafts(): Record<string, Case> {
  if (!hasStorage()) return {};
  try {
    const raw = window.localStorage.getItem(RESEARCHER_LOCAL_DRAFTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, Case> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (value && typeof value === 'object' && !Array.isArray(value) && 'id' in value && 'form' in value) {
        result[key] = value as Case;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveResearcherLocalDrafts(drafts: Record<string, Case>): boolean {
  if (!hasStorage()) return false;
  try {
    if (Object.keys(drafts).length === 0) {
      window.localStorage.removeItem(RESEARCHER_LOCAL_DRAFTS_KEY);
    } else {
      window.localStorage.setItem(RESEARCHER_LOCAL_DRAFTS_KEY, JSON.stringify(drafts));
    }
    window.dispatchEvent(new Event(RESEARCHER_DRAFT_EVENT));
    return true;
  } catch {
    return false;
  }
}

export function removeResearcherLocalDraft(caseId: string): Record<string, Case> {
  const current = readResearcherLocalDrafts();
  if (!(caseId in current)) return current;
  const next = { ...current };
  delete next[caseId];
  saveResearcherLocalDrafts(next);
  return next;
}

export function readResearcherOfflineQueue(): QueuedResearcherSubmission[] {
  if (!hasStorage()) return [];
  try {
    const raw = window.localStorage.getItem(RESEARCHER_OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedResearcherSubmission[]) : [];
  } catch {
    return [];
  }
}

export function enqueueResearcherOfflineSubmission(
  report: CaseStudyReport,
  caseId: string | null
): QueuedResearcherSubmission | null {
  if (!hasStorage()) return null;
  const entry: QueuedResearcherSubmission = {
    id: `res-off-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    caseId,
    caseName: report.caseName,
    queuedAt: new Date().toISOString(),
    report,
  };
  try {
    const next = [...readResearcherOfflineQueue(), entry];
    window.localStorage.setItem(RESEARCHER_OFFLINE_QUEUE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(RESEARCHER_OFFLINE_QUEUE_EVENT));
    return entry;
  } catch {
    return null;
  }
}

export function removeResearcherOfflineQueueItem(id: string): void {
  if (!hasStorage()) return;
  try {
    const next = readResearcherOfflineQueue().filter((item) => item.id !== id);
    if (next.length === 0) {
      window.localStorage.removeItem(RESEARCHER_OFFLINE_QUEUE_KEY);
    } else {
      window.localStorage.setItem(RESEARCHER_OFFLINE_QUEUE_KEY, JSON.stringify(next));
    }
    window.dispatchEvent(new Event(RESEARCHER_OFFLINE_QUEUE_EVENT));
  } catch {
    // Ignore storage cleanup error
  }
}

export function formatTimeArabicShort(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toTimeString().slice(0, 5);
  }
}
