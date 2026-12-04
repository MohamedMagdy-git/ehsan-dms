'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/auth-context';
import { useApp } from '@/context/app-context';
import { useToast } from '@/context/toast-context';
import type { BeneficiaryCase, UnifiedMobileSurveyData } from '@/types';
import { SURVEY_TERM_LABELS, type SurveyStepNumber } from '@/lib/survey-constants';
import { TOTAL_QUESTIONS, type EditCaseMetaFields, type SubmittedSummaryData, type UnifiedSurveyMode } from '../types';
import { computeSurveyMedicalAndGap, isSurveySectionCompleted } from '../utils/validation';
import { computeLiveSurveyCompleteness } from '../utils/live-completeness';
import { createDefaultMobileSurvey, hydrateMobileSurveyFromCase } from '../utils/report-builder';
import { computeInitialVisitedSteps, deriveEditMetaFromCase, formatTimeArabic, loadSurveyDraft, removeSurveyDraft, writeSurveyDraft } from '../utils/survey-draft-storage';
import { useSurveyGps } from './use-survey-gps';
import { useSurveyWindowEvents } from './use-survey-window-events';
import { useSurveySubmit } from './use-survey-submit';

const ALL_STEP_IDS: SurveyStepNumber[] = [1, 2, 3, 4, 5, 6];

export interface UseSurveyPersistenceOptions {
  mode: UnifiedSurveyMode;
  isOpen: boolean;
  targetCase: BeneficiaryCase | null;
  onClose: () => void;
  fullAudioUrl: string | null;
  fullAudioDuration: number;
  setFullAudioUrl: (url: string | null) => void;
  setFullAudioDuration: (dur: number) => void;
  setIsPlayingAudio: (playing: boolean) => void;
  stopVoiceDictation: () => void;
}

export function useSurveyPersistence(opts: UseSurveyPersistenceOptions) {
  const { mode, isOpen, targetCase, onClose, fullAudioUrl, fullAudioDuration, setFullAudioUrl, setFullAudioDuration, setIsPlayingAudio, stopVoiceDictation } = opts;
  const { user: authUser } = useAuth();
  const { submitCaseStudyReport, updateCase, currentSessionProfile, setActiveSection } = useApp();
  const { showToast: triggerToast, toast } = useToast();

  const isEditMode = mode === 'edit';
  const targetCaseId = targetCase?.id || null;

  const [currentStep, setCurrentStep] = useState(1);
  const [visitedSteps, setVisitedSteps] = useState<Set<number>>(() => new Set([1]));
  const [isSuccessSubmitted, setIsSuccessSubmitted] = useState(false);
  const [submittedSummary, setSubmittedSummary] = useState<SubmittedSummaryData | null>(null);
  const [hasDraftAvailable, setHasDraftAvailable] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [showIncompleteSubmitModal, setShowIncompleteSubmitModal] = useState(false);
  const [adminRevisionNote, setAdminRevisionNote] = useState<string | null>(null);
  const [isRevisionBannerExpanded, setIsRevisionBannerExpanded] = useState(true);
  const [mobileSurvey, setMobileSurvey] = useState<UnifiedMobileSurveyData>(() =>
    createDefaultMobileSurvey(currentSessionProfile.name || SURVEY_TERM_LABELS.defaultManagerName)
  );
  const [editMeta, setEditMeta] = useState<EditCaseMetaFields>(() => deriveEditMetaFromCase(targetCase));

  const isDraftInitializedRef = useRef(false);
  const targetCaseRef = useRef(targetCase);
  const profileNameRef = useRef(currentSessionProfile.name);
  const authUserRef = useRef(authUser);

  useEffect(() => { targetCaseRef.current = targetCase; }, [targetCase]);
  useEffect(() => { profileNameRef.current = currentSessionProfile.name; }, [currentSessionProfile.name]);
  useEffect(() => { authUserRef.current = authUser; }, [authUser]);

  const showToast = useCallback(
    (message: string) => triggerToast({ title: message, variant: message.startsWith('تم') ? 'success' : 'info' }),
    [triggerToast]
  );

  const { isCapturingGps, handleCaptureGps, handleClearGps } = useSurveyGps(setMobileSurvey, showToast);

  const saveDraftNow = useCallback(() => {
    if (isEditMode || !isOpen || isSuccessSubmitted || !isDraftInitializedRef.current) return null;
    const saved = writeSurveyDraft({
      caseId: targetCaseId,
      currentStep,
      visitedSteps: Array.from(visitedSteps),
      mobileSurvey,
    });
    if (saved) setLastSavedTime(saved);
    return saved;
  }, [isEditMode, isOpen, isSuccessSubmitted, targetCaseId, currentStep, visitedSteps, mobileSurvey]);

  const saveDraftNowRef = useRef(saveDraftNow);
  useEffect(() => { saveDraftNowRef.current = saveDraftNow; }, [saveDraftNow]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!isOpen) {
      isDraftInitializedRef.current = false;
      setIsSuccessSubmitted(false);
      setSubmittedSummary(null);
      setShowCloseConfirm(false);
      setShowIncompleteSubmitModal(false);
      stopVoiceDictation();
      return;
    }

    isDraftInitializedRef.current = false;
    setShowCloseConfirm(false);
    setShowIncompleteSubmitModal(false);
    setCurrentStep(1);
    setHasDraftAvailable(false);
    setLastSavedTime(null);
    setFullAudioUrl(null);
    setFullAudioDuration(0);
    setIsPlayingAudio(false);

    const activeCase = targetCaseRef.current;
    const defaultManager =
      authUserRef.current.role === 'researcher'
        ? authUserRef.current.name
        : activeCase?.assignedResearcher || profileNameRef.current || SURVEY_TERM_LABELS.defaultManagerName;

    const restoredDraft = !isEditMode ? loadSurveyDraft(targetCaseId) : null;
    let initialSurvey: UnifiedMobileSurveyData;
    let initialStep = 1;

    if (restoredDraft) {
      initialSurvey = restoredDraft.mobileSurvey;
      initialStep = restoredDraft.currentQuestion || 1;
      setMobileSurvey(initialSurvey);
      setCurrentStep(initialStep);
      setLastSavedTime(formatTimeArabic(restoredDraft.savedAt));
      toast.info(`تم استرجاع مسودة البحث الميداني تلقائياً (القسم ${initialStep} من ${TOTAL_QUESTIONS})`);
    } else if (activeCase) {
      initialSurvey = hydrateMobileSurveyFromCase(activeCase, defaultManager);
      setMobileSurvey(initialSurvey);
      setEditMeta(deriveEditMetaFromCase(activeCase));
      if (activeCase.voiceNoteUrl) {
        setFullAudioUrl(activeCase.voiceNoteUrl);
        if (activeCase.voiceNoteDuration) setFullAudioDuration(activeCase.voiceNoteDuration);
      }
    } else {
      initialSurvey = createDefaultMobileSurvey(defaultManager);
      setMobileSurvey(initialSurvey);
      setEditMeta(deriveEditMetaFromCase(null));
    }

    setVisitedSteps(
      computeInitialVisitedSteps({
        isEditMode,
        survey: initialSurvey,
        sectionIds: ALL_STEP_IDS,
        isCompletedFn: isSurveySectionCompleted,
        restoredVisited: restoredDraft?.visitedSteps,
        restoredCurrentStep: initialStep,
      })
    );

    const revText =
      activeCase?.status === 'needs_revision'
        ? activeCase.adminRevisionNote?.trim() || activeCase.notes?.split('\n\n')[0]?.trim() || ''
        : '';
    setAdminRevisionNote(revText || null);
    setIsRevisionBannerExpanded(Boolean(revText));

    const rafId = window.requestAnimationFrame(() => { isDraftInitializedRef.current = true; });
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, isEditMode, targetCaseId, setFullAudioDuration, setFullAudioUrl, setIsPlayingAudio, stopVoiceDictation, toast]);

  useEffect(() => { saveDraftNow(); }, [saveDraftNow]);

  useSurveyWindowEvents({
    isOpen, isSuccessSubmitted, isEditMode, showIncompleteSubmitModal,
    setShowIncompleteSubmitModal, setShowCloseConfirm, saveDraftNowRef, onClose,
  });

  const liveCompleteness = useMemo(
    () => computeLiveSurveyCompleteness(mobileSurvey, targetCase),
    [mobileSurvey, targetCase]
  );

  const goToStep = useCallback((step: number) => {
    stopVoiceDictation();
    const target = Math.min(TOTAL_QUESTIONS, Math.max(1, step));
    setVisitedSteps((prev) => {
      const next = new Set(prev);
      next.add(currentStep);
      next.add(target);
      return next;
    });
    setCurrentStep(target);
  }, [currentStep, stopVoiceDictation]);

  const { handleSaveDraft, executeSurveySubmit, handleFinalSubmit } = useSurveySubmit({
    isEditMode, targetCase, targetCaseId, currentStep, mobileSurvey, editMeta,
    fullAudioUrl, fullAudioDuration, liveCompleteness, saveDraftNow, goToStep,
    showToast, toastInfo: toast.info, toastSuccess: toast.success, updateCase,
    submitCaseStudyReport, setShowIncompleteSubmitModal, setSubmittedSummary,
    setIsSuccessSubmitted, onClose,
  });

  const { netFinancialGap } = computeSurveyMedicalAndGap(mobileSurvey);

  return {
    currentStep, visitedSteps, goToStep, mobileSurvey, setMobileSurvey, editMeta,
    updateEditMeta: (u: Partial<EditCaseMetaFields>) => setEditMeta((prev) => ({ ...prev, ...u })),
    isSuccessSubmitted, submittedSummary, hasDraftAvailable, setHasDraftAvailable,
    lastSavedTime, showCloseConfirm, setShowCloseConfirm, showIncompleteSubmitModal, setShowIncompleteSubmitModal,
    isCapturingGps, adminRevisionNote, isRevisionBannerExpanded, setIsRevisionBannerExpanded,
    netFinancialGap, liveCompleteness, showToast, handleCaptureGps, handleClearGps,
    handleSaveDraft, handleFinalSubmit, executeSurveySubmit,
    handleRequestClose: () => { if (isSuccessSubmitted || isEditMode) { onClose(); return; } saveDraftNow(); setShowCloseConfirm(true); },
    handleConfirmSaveAndClose: () => { saveDraftNow(); setShowCloseConfirm(false); toast.info(`تم حفظ مسودة البحث في القسم ${currentStep} بنجاح`); onClose(); },
    handleDiscardDraftAndClose: () => { removeSurveyDraft(targetCaseId); setShowCloseConfirm(false); isDraftInitializedRef.current = false; onClose(); },
    handleFinishAndNavigate: () => { onClose(); setActiveSection(authUser.role === 'researcher' ? 'research' : 'cases'); },
  };
}
