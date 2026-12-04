import type { BeneficiaryCase, UnifiedMobileSurveyData } from '@/types';
import {
  LEGACY_DRAFT_STORAGE_KEY,
  TOTAL_QUESTIONS,
  getDraftStorageKey,
  type EditCaseMetaFields,
} from '../types';

export interface StoredSurveyDraft {
  savedAt?: string;
  caseId?: string;
  currentQuestion?: number;
  visitedSteps?: number[];
  mobileSurvey: UnifiedMobileSurveyData;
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
  try {
    const raw =
      localStorage.getItem(getDraftStorageKey(caseId)) ||
      (!caseId ? localStorage.getItem(LEGACY_DRAFT_STORAGE_KEY) : null);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSurveyDraft;
    if (!parsed?.mobileSurvey?.section1) return null;
    return {
      ...parsed,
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
}): string | null {
  const { caseId, currentStep, visitedSteps, mobileSurvey } = params;
  try {
    const nowIso = new Date().toISOString();
    localStorage.setItem(
      getDraftStorageKey(caseId),
      JSON.stringify({
        savedAt: nowIso,
        caseId: caseId || 'general',
        currentQuestion: currentStep,
        visitedSteps,
        mobileSurvey,
      })
    );
    return formatTimeArabic(nowIso);
  } catch {
    return null;
  }
}

export function removeSurveyDraft(caseId: string | null) {
  localStorage.removeItem(getDraftStorageKey(caseId));
  if (!caseId) {
    localStorage.removeItem(LEGACY_DRAFT_STORAGE_KEY);
  }
}

export function computeInitialVisitedSteps(params: {
  isEditMode: boolean;
  survey: UnifiedMobileSurveyData;
  sectionIds: Array<1 | 2 | 3 | 4 | 5 | 6>;
  isCompletedFn: (step: 1 | 2 | 3 | 4 | 5 | 6, s: UnifiedMobileSurveyData) => boolean;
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
