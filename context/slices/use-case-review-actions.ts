import React from 'react';
import { BeneficiaryCase, CaseStatus, ScoringRulesConfig } from '@/types';
import { resolveResearcherId } from '@/lib/researcher-relations';
import { normalizeCaseStatus } from '@/lib/case-status';

interface UseCaseReviewActionsParams {
  cases: BeneficiaryCase[];
  setCases: React.Dispatch<React.SetStateAction<BeneficiaryCase[]>>;
  scoringConfig: ScoringRulesConfig;
  addAuditLog: (action: string, details: string) => void;
  syncDraftAllocationsWithCases: (
    nextCases: BeneficiaryCase[],
    overrideConfig?: ScoringRulesConfig,
    targetPeriod?: string
  ) => void;
}

export function useCaseReviewActions({
  cases,
  setCases,
  scoringConfig,
  addAuditLog,
  syncDraftAllocationsWithCases,
}: UseCaseReviewActionsParams) {
  const changeCaseStatus = (id: string, status: CaseStatus, reason?: string) => {
    const canonicalStatus = normalizeCaseStatus(status, status === 'needs_update');
    const nextCases = cases.map((c) =>
      c.id === id
        ? { ...c, status: canonicalStatus, isVisitOverdue: canonicalStatus === 'needs_update' }
        : c
    );
    setCases(nextCases);
    syncDraftAllocationsWithCases(nextCases);
    addAuditLog(
      'تغيير حالة الملف',
      `تغيير حالة الملف (${id}) إلى ${canonicalStatus}${reason ? ` - السبب: ${reason}` : ''}`
    );
  };

  const approveCaseReview = (id: string, notes?: string) => {
    let caseTitle = id;
    const now = new Date().toISOString().split('T')[0];
    const nextCases = cases.map((c) => {
      if (c.id === id) {
        caseTitle = `${c.primaryName || c.fullName} (${c.code})`;
        const entry = `[${now}] تم الاعتماد الإداري لبحث الحالة رسمياً بواسطة مدير النظام وإدراجها فوراً ضمن الحالات المعتمدة للصرف.${notes ? ` [ملاحظة: ${notes}]` : ''}`;
        return {
          ...c,
          status: 'approved' as CaseStatus,
          adminRevisionNote: undefined,
          lastAssessmentDate: now,
          lastVisitDate: c.lastVisitDate || c.lastAssessmentDate || now,
          isVisitOverdue: false,
          notes: c.notes ? `${entry}\n\n${c.notes}` : entry,
        };
      }
      return c;
    });
    setCases(nextCases);
    syncDraftAllocationsWithCases(nextCases);
    addAuditLog('اعتماد رسمي لبحث حالة', `تم اعتماد بحث الحالة (${caseTitle}) رسمياً ونقلها للحالات المعتمدة للصرف`);
  };

  const returnCaseForRevision = (id: string, revisionReason: string) => {
    let caseTitle = id;
    const now = new Date().toISOString().split('T')[0];
    const cleanReason = revisionReason.trim();
    const nextCases = cases.map((c) => {
      if (c.id === id) {
        caseTitle = `${c.primaryName || c.fullName} (${c.code})`;
        const entry = `[${now}] إعادة للباحث الميداني (${c.assignedResearcher}) للاستيفاء والتعديل: "${cleanReason}"`;
        return {
          ...c,
          status: 'needs_revision' as CaseStatus,
          adminRevisionNote: cleanReason,
          isVisitOverdue: false,
          notes: c.notes ? `${entry}\n\n${c.notes}` : entry,
        };
      }
      return c;
    });
    setCases(nextCases);
    syncDraftAllocationsWithCases(nextCases);
    addAuditLog('إعادة بحث حالة للاستيفاء', `تمت إعادة الحالة (${caseTitle}) للباحث للاستيفاء والتعديل: ${cleanReason}`);
  };

  const rejectCaseReview = (id: string, rejectionReason: string) => {
    let caseTitle = id;
    const now = new Date().toISOString().split('T')[0];
    const nextCases = cases.map((c) => {
      if (c.id === id) {
        caseTitle = `${c.primaryName || c.fullName} (${c.code})`;
        const entry = `[${now}] حذف / استبعاد ملف الحالة بقرار إداري. السبب: "${rejectionReason}"`;
        return {
          ...c,
          status: 'deleted' as CaseStatus,
          adminRevisionNote: undefined,
          isVisitOverdue: false,
          notes: c.notes ? `${entry}\n\n${c.notes}` : entry,
        };
      }
      return c;
    });
    setCases(nextCases);
    syncDraftAllocationsWithCases(nextCases);
    addAuditLog('حذف / استبعاد ملف حالة', `تم حذف / استبعاد ملف الحالة (${caseTitle}) بقرار إداري: ${rejectionReason}`);
  };

  const approveCaseException = (id: string, approvedBy: string, reason: string) => {
    const now = new Date().toISOString().split('T')[0];
    const nextCases = cases.map((c) => {
      if (c.id === id) {
        return {
          ...c,
          status: 'approved' as CaseStatus,
          adminRevisionNote: undefined,
          lastVisitDate: c.lastVisitDate || c.lastAssessmentDate || now,
          isVisitOverdue: false,
          vulnerability: {
            ...c.vulnerability,
            exceptionApproved: true,
            exceptionApprovedBy: approvedBy,
            exceptionReason: reason,
          },
        };
      }
      return c;
    });
    setCases(nextCases);
    syncDraftAllocationsWithCases(nextCases);
    addAuditLog('اعتماد استثناء إداري', `تم اعتماد الحالة (${id}) كاستثناء إنساني بواسطة ${approvedBy}: ${reason}`);
  };

  const reassignResearcher = (caseId: string, newResearcher: string, reason?: string) => {
    const nextResearcherId = resolveResearcherId(newResearcher);
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? { ...c, assignedResearcher: newResearcher, researcherId: nextResearcherId }
          : c
      )
    );
    addAuditLog(
      'إعادة تعيين باحث ميداني',
      `تكليف الباحث ${newResearcher} بمسؤولية الحالة (${caseId})${reason ? ` - ${reason}` : ''}`
    );
  };

  return {
    changeCaseStatus,
    approveCaseReview,
    returnCaseForRevision,
    rejectCaseReview,
    approveCaseException,
    reassignResearcher,
    scoringConfig,
  };
}
