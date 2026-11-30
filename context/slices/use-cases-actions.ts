import React, { useCallback } from 'react';
import {
  BeneficiaryCase,
  ScoringRulesConfig,
  AppUserRole,
  CaseStatus,
  MockAttachment,
  CaseNote,
} from '@/types';
import {
  calculateCaseAssessment,
  derivePriorityLevel,
} from '@/services/scoring-engine';
import { resolveResearcherId } from '@/lib/researcher-relations';
import { normalizeCaseStatus } from '@/lib/case-status';
import {
  normalizeCaseWithLifecycle,
  ROLE_PROFILES,
} from '@/context/app-context.helpers';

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
    const duplicate = cases.find((c) => c.nationalId === caseData.nationalId);
    if (duplicate) {
      return {
        success: false,
        error: `الرقم القومي مسجل مسبقاً للحالة (${duplicate.fullName} - كود ${duplicate.code})`,
      };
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
    const newCase: BeneficiaryCase = normalizeCaseWithLifecycle(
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
    return { success: true, caseId: newCase.id };
  };

  const updateCase = (id: string, updates: Partial<BeneficiaryCase>) => {
    let updatedCaseName = id;
    const nextCases = cases.map((c) => {
      if (c.id === id) {
        const merged: BeneficiaryCase = { ...c, ...updates };
        if (updates.primaryName) {
          merged.primaryName = updates.primaryName.trim();
          merged.fullName = merged.primaryName;
        }
        if (updates.secondaryName !== undefined) {
          merged.secondaryName = updates.secondaryName.trim() || undefined;
        }
        const normalizedMerged = normalizeCaseWithLifecycle(merged, scoringConfig);
        const assessment = calculateCaseAssessment(normalizedMerged, scoringConfig);
        updatedCaseName = `${normalizedMerged.fullName} (${normalizedMerged.code})`;
        return {
          ...normalizedMerged,
          priorityScore: assessment.totalScore,
          priority: derivePriorityLevel(assessment.totalScore),
          assessmentFactors: assessment,
        };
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
      prev.map((c) => {
        if (c.id === caseId) {
          return {
            ...c,
            attachments: [...c.attachments, newAtt],
          };
        }
        return c;
      })
    );
    addAuditLog('إرفاق مستند للحالة', `تم حفظ المرفق "${attachment.title}" لملف الحالة (${caseId})`);
  };

  const changeCaseStatus = (id: string, status: CaseStatus, reason?: string) => {
    const canonicalStatus = normalizeCaseStatus(status, status === 'needs_update');
    const nextCases = cases.map((c) =>
      c.id === id
        ? {
            ...c,
            status: canonicalStatus,
            isVisitOverdue: canonicalStatus === 'needs_update',
          }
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
    // مزامنة فورية وحتمية لجميع مسودات الميزانية المفتوحة (الحالية والمستقبلية) مع الحفاظ على التعديلات اليدوية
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
      prev.map((c) => {
        if (c.id === caseId) {
          return {
            ...c,
            assignedResearcher: newResearcher,
            researcherId: nextResearcherId,
          };
        }
        return c;
      })
    );
    addAuditLog(
      'إعادة تعيين باحث ميداني',
      `تكليف الباحث ${newResearcher} بمسؤولية الحالة (${caseId})${reason ? ` - ${reason}` : ''}`
    );
  };

  const addCaseNote = useCallback(
    (noteData: {
      caseId: string;
      content: string;
      isPrivate: boolean;
      category?: 'general' | 'followup' | 'warning' | 'urgent';
      authorName?: string;
      authorRole?: string;
    }) => {
      const now = new Date();
      const dateFormatted = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        hour12: true,
      }).format(now);

      const profile = ROLE_PROFILES[currentUserRole];
      const newNote: CaseNote = {
        id: `note-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        caseId: noteData.caseId,
        authorName: noteData.authorName || authUser.name || profile?.name || 'مستخدم النظام',
        authorRole: noteData.authorRole || authUser.title || profile?.title || profile?.badgeLabel || 'عضو الفريق',
        authorId: currentUserRole,
        authorUserId: authUser.id,
        isPrivate: noteData.isPrivate,
        content: noteData.content.trim(),
        createdAt: dateFormatted,
        timestamp: Date.now(),
        category: noteData.category || 'general',
      };

      setCaseNotes((prev) => [newNote, ...prev]);

      addAuditLog(
        'إضافة ملاحظة على حالة',
        `تم تسجيل ملاحظة (${noteData.isPrivate ? 'خاصة بي' : 'عامة للفريق'}) للحالة (${noteData.caseId})`
      );

      return newNote;
    },
    [currentUserRole, authUser.id, authUser.name, authUser.title, setCaseNotes, addAuditLog]
  );

  const deleteCaseNote = useCallback(
    (noteId: string) => {
      setCaseNotes((prev) => prev.filter((n) => n.id !== noteId));
      addAuditLog('حذف ملاحظة حالة', `تم حذف الملاحظة رقم (${noteId})`);
    },
    [setCaseNotes, addAuditLog]
  );

  return {
    addCase,
    updateCase,
    addCaseAttachment,
    changeCaseStatus,
    approveCaseReview,
    returnCaseForRevision,
    rejectCaseReview,
    approveCaseException,
    reassignResearcher,
    addCaseNote,
    deleteCaseNote,
  };
}
