'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { UnifiedMobileSurveyData } from '@/types';
import {
  formatTimeArabic,
  loadSurveyDraft,
  removeSurveyDraft,
  writeSurveyDraft,
  type StoredSurveyDraft,
} from '../utils/survey-draft-storage';

const AUTO_SAVE_DEBOUNCE_MS = 400;

export interface UseStudyDraftOptions {
  caseId: string | null;
  enabled: boolean;
  currentStep: number;
  visitedSteps: Set<number>;
  mobileSurvey: UnifiedMobileSurveyData;
}

export function useStudyDraft({
  caseId,
  enabled,
  currentStep,
  visitedSteps,
  mobileSurvey,
}: UseStudyDraftOptions) {
  const [restoredDraftTime, setRestoredDraftTime] = useState<string | null>(null);
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);

  const isInitializedRef = useRef(false);
  const skipNextAutoSaveRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);

  const clearPendingTimer = useCallback(() => {
    if (typeof window !== 'undefined' && debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  const persistSnapshot = useCallback((): string | null => {
    if (!enabled || !isInitializedRef.current) return null;
    const saved = writeSurveyDraft({
      caseId,
      currentStep,
      visitedSteps: Array.from(visitedSteps),
      mobileSurvey,
    });
    if (saved?.formattedTime) {
      setLastSavedTime(saved.formattedTime);
    }
    return saved?.formattedTime ?? null;
  }, [enabled, caseId, currentStep, visitedSteps, mobileSurvey]);

  const saveDraftNow = useCallback((): string | null => {
    clearPendingTimer();
    skipNextAutoSaveRef.current = false;
    return persistSnapshot();
  }, [clearPendingTimer, persistSnapshot]);

  const readSavedDraft = useCallback((): StoredSurveyDraft | null => {
    return loadSurveyDraft(caseId);
  }, [caseId]);

  const markRestoredFromDraft = useCallback((updatedAt?: string) => {
    const formatted = formatTimeArabic(updatedAt);
    setRestoredDraftTime(formatted || 'مؤخراً');
    setLastSavedTime(formatted);
  }, []);

  const dismissRestoredBanner = useCallback(() => {
    setRestoredDraftTime(null);
  }, []);

  const clearDraft = useCallback(
    (pauseNextAutoSave = false) => {
      clearPendingTimer();
      removeSurveyDraft(caseId);
      setRestoredDraftTime(null);
      setLastSavedTime(null);
      if (pauseNextAutoSave) {
        skipNextAutoSaveRef.current = true;
      }
    },
    [caseId, clearPendingTimer]
  );

  const setDraftInitialized = useCallback((ready: boolean) => {
    isInitializedRef.current = ready;
  }, []);

  const resetDraftMeta = useCallback(() => {
    clearPendingTimer();
    isInitializedRef.current = false;
    skipNextAutoSaveRef.current = false;
    setRestoredDraftTime(null);
    setLastSavedTime(null);
  }, [clearPendingTimer]);

  // Debounced auto-save (400ms) on any change to survey fields, step, or visited steps
  useEffect(() => {
    if (!enabled || !isInitializedRef.current) return;
    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false;
      return;
    }
    if (typeof window === 'undefined') return;

    clearPendingTimer();
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      persistSnapshot();
    }, AUTO_SAVE_DEBOUNCE_MS);

    return clearPendingTimer;
  }, [enabled, persistSnapshot, clearPendingTimer]);

  useEffect(() => clearPendingTimer, [clearPendingTimer]);

  return {
    hasRestoredDraftBanner: Boolean(restoredDraftTime),
    restoredDraftTime,
    lastSavedTime,
    readSavedDraft,
    markRestoredFromDraft,
    dismissRestoredBanner,
    saveDraftNow,
    clearDraft,
    setDraftInitialized,
    resetDraftMeta,
  };
}
