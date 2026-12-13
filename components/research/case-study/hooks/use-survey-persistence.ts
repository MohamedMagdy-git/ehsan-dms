'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/auth-context';
import { useApp } from '@/context/app-context';
import { useToast } from '@/context/toast-context';
import type { BeneficiaryCase, UnifiedMobileSurveyData } from '@/types';
import type { SurveyStepNumber } from '@/lib/survey-constants';
import { useFieldOfflineTools } from '@/hooks/use-field-offline-tools';
import {
  TOTAL_QUESTIONS,
  type EditCaseMetaFields,
  type SubmittedSummaryData,
  type UnifiedSurveyMode,
} from '../types';
import { isSectionStepValid, isSurveySectionCompleted } from '../utils/validation';
import {
  computeLiveStudyEvaluation,
  findDuplicateCaseByNationalId,
} from '../utils/study-validation';
import { computeLiveSurveyCompleteness } from '../utils/live-completeness';
import { createEmptySurveyInitialState } from '../utils/empty-survey';
import {
  computeInitialVisitedSteps,
  deriveEditMetaFromCase,
  resolveInitialSurveyState,
} from '../utils/survey-draft-storage';
import { useStudyDraft } from './use-study-draft';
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
  const {
    mode,
    isOpen,
    targetCase,
    onClose,
    fullAudioUrl,
    fullAudioDuration,
    setFullAudioUrl,
    setFullAudioDuration,
    setIsPlayingAudio,
    stopVoiceDictation,
  } = opts;
  const { user: authUser } = useAuth();
  const {
    cases,
    scoringConfig,
    submitCaseStudyReport,
    updateCase,
    currentSessionProfile,
    setActiveSection,
  } = useApp();
  const { showToast: triggerToast, toast } = useToast();

  const isEditMode = mode === 'edit';
  const targetCaseId = targetCase?.id || null;

  const [currentStep, setCurrentStep] = useState(1);
  const [visitedSteps, setVisitedSteps] = useState<Set<number>>(() => new Set([1]));
  const [isSuccessSubmitted, setIsSuccessSubmitted] = useState(false);
  const [submittedSummary, setSubmittedSummary] = useState<SubmittedSummaryData | null>(null);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [showIncompleteSubmitModal, setShowIncompleteSubmitModal] = useState(false);
  const [adminRevisionNote, setAdminRevisionNote] = useState<string | null>(null);
  const [isRevisionBannerExpanded, setIsRevisionBannerExpanded] = useState(true);
  const [mobileSurvey, setMobileSurvey] = useState<UnifiedMobileSurveyData>(() =>
    createEmptySurveyInitialState()
  );
  const [editMeta, setEditMeta] = useState<EditCaseMetaFields>(() =>
    deriveEditMetaFromCase(targetCase)
  );

  const targetCaseRef = useRef(targetCase);
  const profileNameRef = useRef(currentSessionProfile.name);
  const authUserRef = useRef(authUser);

  useEffect(() => { targetCaseRef.current = targetCase; }, [targetCase]);
  useEffect(() => { profileNameRef.current = currentSessionProfile.name; }, [currentSessionProfile.name]);
  useEffect(() => { authUserRef.current = authUser; }, [authUser]);

  const showToast = useCallback(
    (message: string) =>
      triggerToast({ title: message, variant: message.startsWith('تم') ? 'success' : 'info' }),
    [triggerToast]
  );

  const draft = useStudyDraft({
    caseId: targetCaseId,
    enabled: !isEditMode && isOpen && !isSuccessSubmitted,
    currentStep,
    visitedSteps,
    mobileSurvey,
  });

  const saveDraftNowRef = useRef(draft.saveDraftNow);
  useEffect(() => { saveDraftNowRef.current = draft.saveDraftNow; }, [draft.saveDraftNow]);

  const fieldTools = useFieldOfflineTools({
    setMobileSurvey,
    showToast,
    onSyncReport: submitCaseStudyReport,
  });

  const { readSavedDraft, markRestoredFromDraft, setDraftInitialized, resetDraftMeta } = draft;

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!isOpen) {
      resetDraftMeta();
      setIsSuccessSubmitted(false);
      setSubmittedSummary(null);
      setShowCloseConfirm(false);
      setShowIncompleteSubmitModal(false);
      stopVoiceDictation();
      return;
    }

    resetDraftMeta();
    setShowCloseConfirm(false);
    setShowIncompleteSubmitModal(false);
    setIsPlayingAudio(false);

    const restoredDraft = !isEditMode ? readSavedDraft() : null;
    const resolved = resolveInitialSurveyState({
      mode,
      activeCase: targetCaseRef.current,
      restoredDraft,
      authRole: authUserRef.current.role,
      authName: authUserRef.current.name,
      profileName: profileNameRef.current,
    });

    setMobileSurvey(resolved.initialSurvey);
    setCurrentStep(resolved.initialStep);
    if (resolved.editMeta) setEditMeta(resolved.editMeta);
    setFullAudioUrl(resolved.audioUrl);
    setFullAudioDuration(resolved.audioDuration);
    if (restoredDraft) {
      markRestoredFromDraft(restoredDraft.updatedAt || restoredDraft.savedAt);
    }

    setVisitedSteps(
      computeInitialVisitedSteps({
        isEditMode,
        survey: resolved.initialSurvey,
        sectionIds: ALL_STEP_IDS,
        isCompletedFn: isSurveySectionCompleted,
        restoredVisited: restoredDraft?.visitedSteps,
        restoredCurrentStep: resolved.initialStep,
      })
    );

    setAdminRevisionNote(resolved.adminRevisionNote);
    setIsRevisionBannerExpanded(Boolean(resolved.adminRevisionNote));

    const rafId = window.requestAnimationFrame(() => setDraftInitialized(true));
    return () => window.cancelAnimationFrame(rafId);
  }, [
    isOpen,
    mode,
    isEditMode,
    targetCaseId,
    readSavedDraft,
    markRestoredFromDraft,
    setDraftInitialized,
    resetDraftMeta,
    setFullAudioDuration,
    setFullAudioUrl,
    setIsPlayingAudio,
    stopVoiceDictation,
  ]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useSurveyWindowEvents({
    isOpen,
    isSuccessSubmitted,
    isEditMode,
    showIncompleteSubmitModal,
    setShowIncompleteSubmitModal,
    setShowCloseConfirm,
    saveDraftNowRef,
    onClose,
  });

  const liveCompleteness = useMemo(
    () => computeLiveSurveyCompleteness(mobileSurvey, targetCase),
    [mobileSurvey, targetCase]
  );

  const liveEvaluation = useMemo(
    () => computeLiveStudyEvaluation(mobileSurvey, scoringConfig),
    [mobileSurvey, scoringConfig]
  );

  const duplicateNationalIdMatch = useMemo(
    () => findDuplicateCaseByNationalId(mobileSurvey.section2.nationalId, cases, targetCaseId),
    [mobileSurvey.section2.nationalId, cases, targetCaseId]
  );

  const currentStepValidation = useMemo(
    () => isSectionStepValid(currentStep, mobileSurvey),
    [currentStep, mobileSurvey]
  );

  const goToStep = useCallback(
    (step: number) => {
      stopVoiceDictation();
      const target = Math.min(TOTAL_QUESTIONS, Math.max(1, step));
      setVisitedSteps((prev) => {
        const next = new Set(prev);
        next.add(currentStep);
        next.add(target);
        return next;
      });
      setCurrentStep(target);
    },
    [currentStep, stopVoiceDictation]
  );

  const handleResetDraftAndStartFresh = useCallback(() => {
    stopVoiceDictation();
    draft.clearDraft(true);
    setMobileSurvey(createEmptySurveyInitialState());
    setEditMeta(deriveEditMetaFromCase(null));
    setCurrentStep(1);
    setVisitedSteps(new Set([1]));
    setFullAudioUrl(null);
    setFullAudioDuration(0);
    setIsPlayingAudio(false);
    toast.info('تم حذف المسودة والبدء من جديد');
  }, [
    stopVoiceDictation,
    draft,
    setFullAudioUrl,
    setFullAudioDuration,
    setIsPlayingAudio,
    toast,
  ]);

  const { handleSaveDraft, executeSurveySubmit, handleFinalSubmit } = useSurveySubmit({
    isEditMode,
    targetCase,
    targetCaseId,
    currentStep,
    mobileSurvey,
    editMeta,
    fullAudioUrl,
    fullAudioDuration,
    liveCompleteness,
    duplicateNationalIdMatch,
    saveDraftNow: draft.saveDraftNow,
    clearDraft: draft.clearDraft,
    queueOfflineReport: fieldTools.queueOfflineReport,
    goToStep,
    showToast,
    toastInfo: toast.info,
    toastSuccess: toast.success,
    updateCase,
    submitCaseStudyReport,
    setShowIncompleteSubmitModal,
    setSubmittedSummary,
    setIsSuccessSubmitted,
    onClose,
  });

  return {
    currentStep,
    visitedSteps,
    goToStep,
    mobileSurvey,
    setMobileSurvey,
    editMeta,
    updateEditMeta: (u: Partial<EditCaseMetaFields>) =>
      setEditMeta((prev) => ({ ...prev, ...u })),
    isSuccessSubmitted,
    submittedSummary,
    hasRestoredDraftBanner: draft.hasRestoredDraftBanner,
    restoredDraftTime: draft.restoredDraftTime,
    dismissRestoredBanner: draft.dismissRestoredBanner,
    handleResetDraftAndStartFresh,
    lastSavedTime: draft.lastSavedTime,
    showCloseConfirm,
    setShowCloseConfirm,
    showIncompleteSubmitModal,
    setShowIncompleteSubmitModal,
    isOnline: fieldTools.isOnline,
    isCapturingGps: fieldTools.isCapturingGps,
    gpsError: fieldTools.gpsError,
    adminRevisionNote,
    isRevisionBannerExpanded,
    setIsRevisionBannerExpanded,
    netFinancialGap: liveEvaluation.netFinancialGap,
    liveEvaluation,
    duplicateNationalIdMatch,
    liveCompleteness,
    currentStepValidation,
    showToast,
    handleCaptureGps: fieldTools.handleCaptureGps,
    handleClearGps: fieldTools.handleClearGps,
    handleSaveDraft,
    handleFinalSubmit,
    executeSurveySubmit,
    handleRequestClose: () => {
      if (isSuccessSubmitted || isEditMode) {
        onClose();
        return;
      }
      draft.saveDraftNow();
      setShowCloseConfirm(true);
    },
    handleConfirmSaveAndClose: () => {
      draft.saveDraftNow();
      setShowCloseConfirm(false);
      toast.info(`تم حفظ مسودة البحث في الخطوة ${currentStep} بنجاح`);
      onClose();
    },
    handleDiscardDraftAndClose: () => {
      draft.clearDraft(true);
      draft.setDraftInitialized(false);
      setShowCloseConfirm(false);
      onClose();
    },
    handleFinishAndNavigate: () => {
      onClose();
      setActiveSection(authUser.role === 'researcher' ? 'research' : 'cases');
    },
  };
}
