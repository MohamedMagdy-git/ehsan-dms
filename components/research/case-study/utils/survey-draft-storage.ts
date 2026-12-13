import type { BeneficiaryCase, UnifiedMobileSurveyData } from '@/types';
import { SURVEY_TERM_LABELS, type SurveyStepNumber } from '@/lib/survey-constants';
import {
  LEGACY_DRAFT_STORAGE_KEY,
  TOTAL_QUESTIONS,
  getDraftStorageKey,
  getLegacyDraftStorageKey,
  type EditCaseMetaFields,
  type UnifiedSurveyMode,
} from '../types';
import { createEmptySurveyInitialState } from './empty-survey';
import { hydrateMobileSurveyFromCase } from './report-builder';

export interface StoredSurveyDraft {
  updatedAt?: string;
  savedAt?: string;
  caseId?: string;
  currentQuestion?: number;
  visitedSteps?: number[];
  mobileSurvey: UnifiedMobileSurveyData;
}

function isBrowserStorageAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function deriveEditMetaFromCase(
  target?: BeneficiaryCase | null
): EditCaseMetaFields {
  return {
    secondaryName: target?.secondaryName || '',
    governorate: target?.governorate || 'القاهرة',
    district: target?.district || '',
    status: target?.status || 'draft',
    payoutMethod: target?.payoutMethod || 'cash_researcher',
    walletNumber: target?.walletNumber || '',
  };
}

export function formatTimeArabic(isoOrDate?: string): string | null {
  const date = isoOrDate ? new Date(isoOrDate) : new Date();
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString('ar-EG-u-nu-latn', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function loadSurveyDraft(caseId: string | null): StoredSurveyDraft | null {
  if (!isBrowserStorageAvailable()) return null;
  try {
    const primaryKey = getDraftStorageKey(caseId);
    const legacyPerCaseKey = getLegacyDraftStorageKey(caseId);
    const raw =
      window.localStorage.getItem(primaryKey) ||
      window.localStorage.getItem(legacyPerCaseKey) ||
      (!caseId ? window.localStorage.getItem(LEGACY_DRAFT_STORAGE_KEY) : null);

    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSurveyDraft;
    if (!parsed?.mobileSurvey?.section1) return null;

    const resolvedUpdatedAt = parsed.updatedAt || parsed.savedAt;
    return {
      ...parsed,
      updatedAt: resolvedUpdatedAt,
      savedAt: resolvedUpdatedAt,
      currentQuestion: Math.min(
        TOTAL_QUESTIONS,
        Math.max(1, Number(parsed.currentQuestion) || 1)
      ),
    };
  } catch {
    return null;
  }
}

export function writeSurveyDraft(params: {
  caseId: string | null;
  currentStep: number;
  visitedSteps: number[];
  mobileSurvey: UnifiedMobileSurveyData;
}): { updatedAt: string; formattedTime: string | null } | null {
  if (!isBrowserStorageAvailable()) return null;
  const { caseId, currentStep, visitedSteps, mobileSurvey } = params;
  try {
    const nowIso = new Date().toISOString();
    window.localStorage.setItem(
      getDraftStorageKey(caseId),
      JSON.stringify({
        updatedAt: nowIso,
        savedAt: nowIso,
        caseId: caseId || 'new',
        currentQuestion: currentStep,
        visitedSteps,
        mobileSurvey,
      })
    );
    return {
      updatedAt: nowIso,
      formattedTime: formatTimeArabic(nowIso),
    };
  } catch {
    return null;
  }
}

export function removeSurveyDraft(caseId: string | null): void {
  if (!isBrowserStorageAvailable()) return;
  try {
    window.localStorage.removeItem(getDraftStorageKey(caseId));
    window.localStorage.removeItem(getLegacyDraftStorageKey(caseId));
    if (!caseId) {
      window.localStorage.removeItem(LEGACY_DRAFT_STORAGE_KEY);
    }
  } catch {
    // Ignore storage removal errors
  }
}

export function computeInitialVisitedSteps(params: {
  isEditMode: boolean;
  survey: UnifiedMobileSurveyData;
  sectionIds: SurveyStepNumber[];
  isCompletedFn: (step: SurveyStepNumber, s: UnifiedMobileSurveyData) => boolean;
  restoredVisited?: number[];
  restoredCurrentStep?: number;
}): Set<number> {
  const { isEditMode, survey, sectionIds, isCompletedFn, restoredVisited, restoredCurrentStep } = params;
  if (isEditMode) {
    const set = new Set<number>([1]);
    sectionIds.forEach((stepId) => {
      if (isCompletedFn(stepId, survey)) set.add(stepId);
    });
    return set;
  }
  if (Array.isArray(restoredVisited) && restoredVisited.length > 0) {
    const set = new Set<number>(restoredVisited);
    if (restoredCurrentStep) set.add(restoredCurrentStep);
    return set;
  }
  return new Set<number>([restoredCurrentStep || 1]);
}

export function resolveInitialSurveyState(params: {
  mode: UnifiedSurveyMode;
  activeCase: BeneficiaryCase | null;
  restoredDraft: StoredSurveyDraft | null;
  authRole: string;
  authName: string;
  profileName: string;
}) {
  const { mode, activeCase, restoredDraft, authRole, authName, profileName } = params;
  const defaultManager =
    authRole === 'researcher'
      ? authName
      : activeCase?.assignedResearcher || profileName || SURVEY_TERM_LABELS.defaultManagerName;

  let initialSurvey: UnifiedMobileSurveyData;
  let initialStep = 1;
  let editMeta: EditCaseMetaFields | null = null;
  let audioUrl: string | null = null;
  let audioDuration = 0;

  if (restoredDraft) {
    initialSurvey = restoredDraft.mobileSurvey;
    initialStep = restoredDraft.currentQuestion || 1;
  } else if (mode !== 'create' && activeCase) {
    initialSurvey = hydrateMobileSurveyFromCase(activeCase, defaultManager);
    editMeta = deriveEditMetaFromCase(activeCase);
    if (activeCase.voiceNoteUrl) {
      audioUrl = activeCase.voiceNoteUrl;
      audioDuration = activeCase.voiceNoteDuration || 0;
    }
  } else {
    initialSurvey = createEmptySurveyInitialState();
    editMeta = deriveEditMetaFromCase(null);
  }

  const adminRevisionNote =
    activeCase?.status === 'needs_revision'
      ? activeCase.adminRevisionNote?.trim() || activeCase.notes?.split('\n\n')[0]?.trim() || null
      : null;

  return {
    initialSurvey,
    initialStep,
    editMeta,
    audioUrl,
    audioDuration,
    adminRevisionNote,
  };
}
