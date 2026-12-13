'use client';

import { useCallback } from 'react';
import type { BeneficiaryCase, CaseStudyReport, UnifiedMobileSurveyData } from '@/types';
import type { SurveyCompletenessResult } from '@/lib/survey-completeness';
import {
  checkSubmissionReadiness,
  type QueuedOfflineStudyReport,
} from '@/hooks/use-field-offline-tools';
import type { EditCaseMetaFields, SubmittedSummaryData } from '../types';
import { buildCaseStudyReportFromMobileSurvey } from '../utils/report-builder';
import { buildCaseUpdatesFromEditSurvey } from '../utils/edit-case-mapper';
import type { DuplicateCaseMatch } from '../utils/study-validation';

export interface UseSurveySubmitOptions {
  isEditMode: boolean;
  targetCase: BeneficiaryCase | null;
  targetCaseId: string | null;
  currentStep: number;
  mobileSurvey: UnifiedMobileSurveyData;
  editMeta: EditCaseMetaFields;
  fullAudioUrl: string | null;
  fullAudioDuration: number;
  liveCompleteness: SurveyCompletenessResult;
  duplicateNationalIdMatch: DuplicateCaseMatch | null;
  saveDraftNow: () => string | null;
  clearDraft: (pauseNextAutoSave?: boolean) => void;
  queueOfflineReport: (
    report: CaseStudyReport,
    caseId: string | null
  ) => QueuedOfflineStudyReport | null;
  goToStep: (step: number) => void;
  showToast: (msg: string) => void;
  toastInfo: (msg: string) => void;
  toastSuccess: (msg: string) => void;
  updateCase: (caseId: string, updates: Partial<BeneficiaryCase>) => void;
  submitCaseStudyReport: (report: CaseStudyReport) => void;
  setShowIncompleteSubmitModal: (open: boolean) => void;
  setSubmittedSummary: (summary: SubmittedSummaryData | null) => void;
  setIsSuccessSubmitted: (val: boolean) => void;
  onClose: () => void;
}

export function useSurveySubmit(opts: UseSurveySubmitOptions) {
  const {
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
    saveDraftNow,
    clearDraft,
    queueOfflineReport,
    goToStep,
    showToast,
    toastInfo,
    toastSuccess,
    updateCase,
    submitCaseStudyReport,
    setShowIncompleteSubmitModal,
    setSubmittedSummary,
    setIsSuccessSubmitted,
    onClose,
  } = opts;

  const validateReadinessIdentity = useCallback((): boolean => {
    const readiness = checkSubmissionReadiness({
      mobileSurvey,
      liveCompleteness,
      duplicateNationalIdMatch,
    });
    if (readiness.blockingStep && readiness.blockingMessage) {
      goToStep(readiness.blockingStep);
      showToast(readiness.blockingMessage);
      return false;
    }
    return true;
  }, [mobileSurvey, liveCompleteness, duplicateNationalIdMatch, goToStep, showToast]);

  const handleSaveDraft = useCallback(() => {
    saveDraftNow();
    if (
      !isEditMode &&
      targetCase &&
      (targetCase.status === 'draft' || targetCase.status === 'needs_revision')
    ) {
      updateCase(targetCase.id, {
        surveyAnswers: {
          schemaVersion: 2,
          submittedAt: new Date().toISOString(),
          visitDate: mobileSurvey.section1.visitDate,
          mobileSurvey,
        },
        surveyCompleteness: {
          completenessPercentage: liveCompleteness.completenessPercentage,
          missingItems: liveCompleteness.missingItems,
          recordedAt: new Date().toISOString(),
        },
      });
    }
    toastInfo(`تم حفظ المسودة في الخطوة ${currentStep} بنجاح — يمكنك الاستكمال لاحقاً`);
  }, [
    saveDraftNow,
    isEditMode,
    targetCase,
    updateCase,
    mobileSurvey,
    liveCompleteness,
    currentStep,
    toastInfo,
  ]);

  const executeSurveySubmit = useCallback(
    (saveMissingSnapshot = false) => {
      if (!validateReadinessIdentity()) return;

      const reportPayload = buildCaseStudyReportFromMobileSurvey({
        surveyTargetCaseId: targetCaseId,
        mobileSurvey,
        fullAudioUrl,
        fullAudioDuration,
        fallbackCaseName: targetCase?.primaryName || targetCase?.fullName,
        completeness: saveMissingSnapshot
          ? {
              completenessPercentage: liveCompleteness.completenessPercentage,
              missingItems: liveCompleteness.missingItems,
            }
          : undefined,
      });

      const isCurrentlyOffline =
        typeof navigator !== 'undefined' && navigator.onLine === false;

      if (isCurrentlyOffline) {
        queueOfflineReport(reportPayload, targetCaseId);
        clearDraft(true);
        setShowIncompleteSubmitModal(false);
        toastInfo('الاستمارة محفوظة بأمان وستُرسل تلقائياً فور عودة الاتصال');
        setSubmittedSummary({
          caseName: reportPayload.caseName,
          gap: reportPayload.netFinancialGap,
          researcher: reportPayload.visitorName,
          membersCount: reportPayload.familyMembers.length,
          queuedOffline: true,
        });
        setIsSuccessSubmitted(true);
        return;
      }

      submitCaseStudyReport(reportPayload);
      clearDraft(true);
      setShowIncompleteSubmitModal(false);
      toastSuccess('تم إرسال استمارة البحث الميداني للمراجعة والاعتماد بنجاح');
      setSubmittedSummary({
        caseName: reportPayload.caseName,
        gap: reportPayload.netFinancialGap,
        researcher: reportPayload.visitorName,
        membersCount: reportPayload.familyMembers.length,
        queuedOffline: false,
      });
      setIsSuccessSubmitted(true);
    },
    [
      validateReadinessIdentity,
      targetCaseId,
      mobileSurvey,
      fullAudioUrl,
      fullAudioDuration,
      targetCase,
      liveCompleteness,
      queueOfflineReport,
      clearDraft,
      setShowIncompleteSubmitModal,
      toastInfo,
      submitCaseStudyReport,
      toastSuccess,
      setSubmittedSummary,
      setIsSuccessSubmitted,
    ]
  );

  const handleFinalSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!validateReadinessIdentity()) return;

      if (isEditMode && targetCase) {
        if (!mobileSurvey.section2.fullName.trim()) {
          goToStep(2);
          showToast('يرجى إدخال اسم عائل الأسرة في القسم الثاني قبل الحفظ');
          return;
        }
        updateCase(
          targetCase.id,
          buildCaseUpdatesFromEditSurvey({
            existingCase: targetCase,
            survey: mobileSurvey,
            editMeta,
            fullAudioUrl,
            fullAudioDuration,
          })
        );
        toastSuccess(
          `تم حفظ تعديلات بيانات الحالة (${mobileSurvey.section2.fullName.trim()}) بنجاح`
        );
        onClose();
        return;
      }

      const readiness = checkSubmissionReadiness({
        mobileSurvey,
        liveCompleteness,
        duplicateNationalIdMatch,
      });

      if (!readiness.isReady) {
        setShowIncompleteSubmitModal(true);
        return;
      }
      executeSurveySubmit(false);
    },
    [
      validateReadinessIdentity,
      isEditMode,
      targetCase,
      mobileSurvey,
      goToStep,
      showToast,
      updateCase,
      editMeta,
      fullAudioUrl,
      fullAudioDuration,
      toastSuccess,
      onClose,
      liveCompleteness,
      duplicateNationalIdMatch,
      setShowIncompleteSubmitModal,
      executeSurveySubmit,
    ]
  );

  return { handleSaveDraft, executeSurveySubmit, handleFinalSubmit };
}
