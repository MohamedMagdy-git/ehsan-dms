import React from 'react';
import {
  BeneficiaryCase,
  ScoringRulesConfig,
  AppUserRole,
  CaseStatus,
  MockAttachment,
  CaseNote,
} from '@/types';
import { resolveResearcherId } from '@/lib/researcher-relations';
import { normalizeCaseStatus } from '@/lib/case-status';
import { normalizeCaseWithLifecycle } from '@/context/app-context.helpers';
import {
  recalculateCaseAssessmentScores,
  syncCaseFromMobileSurvey,
} from '@/context/case-sync-helpers';
import { useCaseReviewActions } from './use-case-review-actions';
import { useCaseNotesActions } from './use-case-notes-actions';

export interface UseCasesActionsParams {
  cases: BeneficiaryCase[];
  setCases: React.Dispatch<React.SetStateAction<BeneficiaryCase[]>>;
  setCaseNotes: React.Dispatch<React.SetStateAction<CaseNote[]>>;
  scoringConfig: ScoringRulesConfig;
  currentUserRole: AppUserRole;
  authUser: {
    id: string;
    name: string;
    role: string;
    title?: string;
    researcherId?: string | null;
  };
  addAuditLog: (action: string, details: string) => void;
  syncDraftAllocationsWithCases: (
    nextCases: BeneficiaryCase[],
    overrideConfig?: ScoringRulesConfig,
    targetPeriod?: string
  ) => void;
}

export function useCasesActions({
  cases,
  setCases,
  setCaseNotes,
  scoringConfig,
  currentUserRole,
  authUser,
  addAuditLog,
  syncDraftAllocationsWithCases,
}: UseCasesActionsParams) {
  const addCase = (
    caseData: Omit<BeneficiaryCase, 'id' | 'code' | 'historicalAssistanceTotal' | 'isVisitOverdue'>
  ) => {
    const cleanNationalId = (caseData.nationalId || '').trim();
    if (cleanNationalId) {
      const duplicate = cases.find((c) => (c.nationalId || '').trim() === cleanNationalId);
      if (duplicate) {
        return {
          success: false,
          error: `الرقم القومي مسجل مسبقاً للحالة (${duplicate.fullName} - كود ${duplicate.code})`,
        };
      }
    }

    const primary = (caseData.primaryName || caseData.fullName || '').trim();
    const secondary = caseData.secondaryName?.trim() || undefined;
    const assignedResearcherName =
      caseData.assignedResearcher?.trim() ||
      (authUser.role === 'researcher' ? authUser.name : '');
    const resolvedResearcherId = resolveResearcherId(
      assignedResearcherName,
      caseData.researcherId ||
        (authUser.role === 'researcher' ? authUser.researcherId : undefined)
    );
    const nextNumber = cases.length + 101;
    const normalizedInitialStatus: CaseStatus = caseData.status
      ? normalizeCaseStatus(caseData.status, false)
      : 'draft';
    const newCase: BeneficiaryCase = recalculateCaseAssessmentScores(
      normalizeCaseWithLifecycle(
        {
          ...caseData,
          status: normalizedInitialStatus,
          assignedResearcher: assignedResearcherName || caseData.assignedResearcher,
          researcherId: resolvedResearcherId,
          primaryName: primary,
          secondaryName: secondary,
          fullName: primary,
          id: `case-${Date.now()}`,
          code: `EHS-${nextNumber}`,
          historicalAssistanceTotal: 0,
          isVisitOverdue: false,
        },
        scoringConfig
      ),
      scoringConfig
    );

    const nextCases = [newCase, ...cases];
    setCases(nextCases);
    if (newCase.status === 'approved' || newCase.status === 'needs_update') {
      syncDraftAllocationsWithCases(nextCases);
    }

    if (newCase.status === 'draft') {
      addAuditLog(
        'قيد طلب مساعدة جديد',
        `تم قيد ملف الحالة ${newCase.fullName} (${newCase.code}) كمسودة بانتظار استكمال البحث الميداني`
      );
    } else {
      addAuditLog('تسجيل حالة جديدة', `تم تسجيل الحالة ${newCase.fullName} بكود ${newCase.code}`);
    }
    return { success: true, caseId: newCase.id, caseCode: newCase.code };
  };

  const updateCase = (id: string, updates: Partial<BeneficiaryCase>) => {
    let updatedCaseName = id;
    const nextCases = cases.map((c) => {
      if (c.id === id) {
        let merged: BeneficiaryCase = { ...c, ...updates };
        if (updates.primaryName) {
          merged.primaryName = updates.primaryName.trim();
          merged.fullName = merged.primaryName;
        }
        if (updates.secondaryName !== undefined) {
          merged.secondaryName = updates.secondaryName.trim() || undefined;
        }
        if (merged.surveyAnswers?.mobileSurvey) {
          merged = syncCaseFromMobileSurvey(merged, merged.surveyAnswers.mobileSurvey);
          if (updates.status) merged.status = updates.status;
          if (updates.secondaryName !== undefined) {
            merged.secondaryName = updates.secondaryName.trim() || undefined;
          }
          if (updates.governorate) merged.governorate = updates.governorate;
          if (updates.district) merged.district = updates.district;
          if (updates.payoutMethod) merged.payoutMethod = updates.payoutMethod;
          if (updates.walletNumber !== undefined) merged.walletNumber = updates.walletNumber;
        }
        const normalizedMerged = normalizeCaseWithLifecycle(merged, scoringConfig);
        const scoredCase = recalculateCaseAssessmentScores(normalizedMerged, scoringConfig);
        updatedCaseName = `${scoredCase.fullName} (${scoredCase.code})`;
        return scoredCase;
      }
      return c;
    });
    setCases(nextCases);
    syncDraftAllocationsWithCases(nextCases);
    addAuditLog('تحديث بيانات حالة', `تم تحديث وتعديل بيانات الحالة: ${updatedCaseName}`);
  };

  const addCaseAttachment = (caseId: string, attachment: Omit<MockAttachment, 'id'>) => {
    const newAtt: MockAttachment = {
      ...attachment,
      id: `att-${Date.now()}`,
    };
    setCases((prev) =>
      prev.map((c) => (c.id === caseId ? { ...c, attachments: [...c.attachments, newAtt] } : c))
    );
    addAuditLog('إرفاق مستند للحالة', `تم حفظ المرفق "${attachment.title}" لملف الحالة (${caseId})`);
  };

  const reviewActions = useCaseReviewActions({
    cases,
    setCases,
    scoringConfig,
    addAuditLog,
    syncDraftAllocationsWithCases,
  });

  const notesActions = useCaseNotesActions({
    setCaseNotes,
    currentUserRole,
    authUser,
    addAuditLog,
  });

  return {
    addCase,
    updateCase,
    addCaseAttachment,
    changeCaseStatus: reviewActions.changeCaseStatus,
    approveCaseReview: reviewActions.approveCaseReview,
    returnCaseForRevision: reviewActions.returnCaseForRevision,
    rejectCaseReview: reviewActions.rejectCaseReview,
    approveCaseException: reviewActions.approveCaseException,
    reassignResearcher: reviewActions.reassignResearcher,
    addCaseNote: notesActions.addCaseNote,
    deleteCaseNote: notesActions.deleteCaseNote,
  };
}
