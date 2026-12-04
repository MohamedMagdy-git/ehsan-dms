'use client';

import { useCallback } from 'react';
import type { BeneficiaryCase, CaseStudyReport, UnifiedMobileSurveyData } from '@/types';
import type { SurveyCompletenessResult } from '@/lib/survey-completeness';
import type { EditCaseMetaFields, SubmittedSummaryData } from '../types';
import { buildCaseStudyReportFromMobileSurvey } from '../utils/report-builder';
import { buildCaseUpdatesFromEditSurvey } from '../utils/edit-case-mapper';
import { removeSurveyDraft } from '../utils/survey-draft-storage';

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
  saveDraftNow: () => string | null;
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
    isEditMode, targetCase, targetCaseId, currentStep, mobileSurvey, editMeta,
    fullAudioUrl, fullAudioDuration, liveCompleteness, saveDraftNow, goToStep,
    showToast, toastInfo, toastSuccess, updateCase, submitCaseStudyReport,
    setShowIncompleteSubmitModal, setSubmittedSummary, setIsSuccessSubmitted, onClose,
  } = opts;

  const handleSaveDraft = useCallback(() => {
    saveDraftNow();
    if (!isEditMode && targetCase && (targetCase.status === 'draft' || targetCase.status === 'needs_revision')) {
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
    toastInfo(`تم حفظ المسودة في القسم ${currentStep} بنجاح — يمكنك الاستكمال لاحقاً`);
  }, [saveDraftNow, isEditMode, targetCase, updateCase, mobileSurvey, liveCompleteness, currentStep, toastInfo]);

  const executeSurveySubmit = useCallback((saveMissingSnapshot = false) => {
    const reportPayload = buildCaseStudyReportFromMobileSurvey({
      surveyTargetCaseId: targetCaseId,
      mobileSurvey,
      fullAudioUrl,
      fullAudioDuration,
      fallbackCaseName: targetCase?.primaryName || targetCase?.fullName,
      completeness: saveMissingSnapshot
        ? { completenessPercentage: liveCompleteness.completenessPercentage, missingItems: liveCompleteness.missingItems }
        : undefined,
    });
    submitCaseStudyReport(reportPayload);
    removeSurveyDraft(targetCaseId);
    setShowIncompleteSubmitModal(false);
    toastSuccess('تم إرسال استمارة البحث الميداني للمراجعة والاعتماد بنجاح');
    setSubmittedSummary({
      caseName: reportPayload.caseName,
      gap: reportPayload.netFinancialGap,
      researcher: reportPayload.visitorName,
      membersCount: reportPayload.familyMembers.length,
    });
    setIsSuccessSubmitted(true);
  }, [
    targetCaseId, mobileSurvey, fullAudioUrl, fullAudioDuration, targetCase,
    liveCompleteness, submitCaseStudyReport, setShowIncompleteSubmitModal,
    toastSuccess, setSubmittedSummary, setIsSuccessSubmitted,
  ]);

  const handleFinalSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (isEditMode && targetCase) {
      if (!mobileSurvey.section2.fullName.trim()) {
        goToStep(2);
        showToast('يرجى إدخال اسم عائل الأسرة في القسم الثاني قبل الحفظ');
        return;
      }
      updateCase(targetCase.id, buildCaseUpdatesFromEditSurvey({
        existingCase: targetCase,
        survey: mobileSurvey,
        editMeta,
        fullAudioUrl,
        fullAudioDuration,
      }));
      toastSuccess(`تم حفظ تعديلات بيانات الحالة (${mobileSurvey.section2.fullName.trim()}) بنجاح`);
      onClose();
      return;
    }
    if (liveCompleteness.missingCount > 0) {
      setShowIncompleteSubmitModal(true);
      return;
    }
    executeSurveySubmit(false);
  }, [
    isEditMode, targetCase, mobileSurvey, goToStep, showToast, updateCase,
    editMeta, fullAudioUrl, fullAudioDuration, toastSuccess, onClose,
    liveCompleteness.missingCount, setShowIncompleteSubmitModal, executeSurveySubmit,
  ]);

  return { handleSaveDraft, executeSurveySubmit, handleFinalSubmit };
}
