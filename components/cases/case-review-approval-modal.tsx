'use client';

import React, { useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { useApp } from '@/context/app-context';
import { useToast } from '@/context/toast-context';
import type { BeneficiaryCase } from '@/types';
import {
  calculateFieldSurveyCompleteness,
  getCoreDocumentsStats,
  getResolvedMobileSurvey,
} from '@/lib/survey-completeness';
import { CaseSurveyQAList, type SurveyQAFilterMode } from '@/components/cases/case-survey-qa-list';
import { ReviewModalHeader } from './review/review-modal-header';
import { ReviewModalSummaryTab } from './review/review-modal-summary-tab';
import { ReviewModalDialogs } from './review/review-modal-dialogs';
import type { HouseholdReviewRow, SickMemberEntry } from './review/review-modal-sections';

interface CaseReviewApprovalModalProps {
  caseItem: BeneficiaryCase | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (message: string) => void;
  initialAction?: 'none' | 'approve' | 'return' | 'reject';
}

export function CaseReviewApprovalModal({
  caseItem,
  isOpen,
  onClose,
  onSuccess,
  initialAction = 'none',
}: CaseReviewApprovalModalProps) {
  const {
    approveCaseReview,
    returnCaseForRevision,
    rejectCaseReview,
    setActiveSection,
  } = useApp();
  const { toast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const surveyComp = caseItem ? calculateFieldSurveyCompleteness(caseItem) : null;

  const [activeTab, setActiveTab] = useState<'summary' | 'full_survey'>('summary');
  const [qaFilterMode, setQaFilterMode] = useState<SurveyQAFilterMode>('all');
  const [activeAction, setActiveAction] = useState<'none' | 'approve' | 'return' | 'reject'>(
    initialAction || 'none'
  );
  const [approvalNotes, setApprovalNotes] = useState('');
  const [revisionReason, setRevisionReason] = useState(() => {
    if (initialAction === 'return' && surveyComp && surveyComp.missingItems.length > 0) {
      return `يرجى استكمال وتعديل نواقص البحث الميداني:\n- ${surveyComp.missingItems.join('\n- ')}`;
    }
    return '';
  });
  const [rejectionReason, setRejectionReason] = useState('');
  const [previewDocument, setPreviewDocument] = useState<{ title: string; fileName: string } | null>(
    null
  );

  if (!isOpen || !caseItem || !surveyComp) return null;

  const ms = getResolvedMobileSurvey(caseItem);
  const coreDocs = getCoreDocumentsStats(caseItem);

  const sickMemberEntries: SickMemberEntry[] = [];
  if (ms.section2.medical.hasIllness) {
    sickMemberEntries.push({
      memberLabel: `عائل الأسرة (${ms.section2.fullName || 'العائل'})`,
      diseasesText: ms.section2.medical.diseases.join(' · ') || 'مرض مزمن',
      description: ms.section2.medical.conditionDescription || 'غير مسجل',
      monthlyCost: Number(ms.section2.medical.monthlyTreatmentCost) || 0,
      coverage: ms.section2.medical.healthCoverage || 'غير محدد',
      reportDate: ms.section2.medical.latestReportDate || 'غير مسجل',
    });
  }
  if (ms.section3.hasChildren) {
    ms.section3.children.forEach((ch, idx) => {
      if (ch.medical.hasIllness) {
        sickMemberEntries.push({
          memberLabel: `الابن/الابنة (${ch.name || idx + 1})`,
          diseasesText: ch.medical.diseases.join(' · ') || 'مرض مزمن',
          description: ch.medical.conditionDescription || 'غير مسجل',
          monthlyCost: Number(ch.medical.monthlyTreatmentCost) || 0,
          coverage: ch.medical.healthCoverage || 'غير محدد',
          reportDate: ch.medical.latestReportDate || 'غير مسجل',
        });
      }
    });
  }
  if (ms.section4.hasOtherRelatives) {
    ms.section4.relatives.forEach((rel, idx) => {
      if (rel.medical.hasIllness) {
        sickMemberEntries.push({
          memberLabel: `${rel.relationToBreadwinner} (${rel.fullNameQuad || idx + 1})`,
          diseasesText: rel.medical.diseases.join(' · ') || 'مرض مزمن',
          description: rel.medical.conditionDescription || 'غير مسجل',
          monthlyCost: Number(rel.medical.monthlyTreatmentCost) || 0,
          coverage: rel.medical.healthCoverage || 'غير محدد',
          reportDate: rel.medical.latestReportDate || 'غير مسجل',
        });
      }
    });
  }

  const totalMedicalMonthlyCost =
    sickMemberEntries.reduce((sum, item) => sum + item.monthlyCost, 0) ||
    Number(caseItem.financials?.medicalExpenses) ||
    0;
  const isRentHousing =
    ms.section5.housingType === 'إيجار قديم' || ms.section5.housingType === 'إيجار جديد';
  const rentMonthlyAmount = isRentHousing ? Number(ms.section5.monthlyRentAmount) || 0 : 0;
  const debtsMonthlyAmount = Number(ms.section5.monthlyDebtsAmount) || 0;
  const basicIncome =
    Number(ms.section5.basicMonthlyIncome) || Number(caseItem.financials?.directIncome) || 0;
  const additionalIncome =
    Number(ms.section5.additionalMonthlyIncome) || Number(caseItem.financials?.indirectIncome) || 0;
  const totalIncome = basicIncome + additionalIncome;
  const totalExpenses =
    (rentMonthlyAmount || Number(caseItem.financials?.basicExpenses) || 0) +
    debtsMonthlyAmount +
    totalMedicalMonthlyCost;
  const calculatedGap =
    caseItem.financials?.netFinancialGap ?? Math.max(0, totalExpenses - totalIncome);

  const unifiedHouseholdRows: HouseholdReviewRow[] = [
    {
      id: 'row-breadwinner',
      relation: 'عائل الأسرة',
      name: ms.section2.fullName || caseItem.primaryName || caseItem.fullName,
      maritalStatus: ms.section2.maritalStatus,
      age: Number(ms.section2.age) || 40,
      education: ms.section2.educationLevel,
      workAbility: ms.section2.workAbility,
      job: ms.section2.currentJob || ms.section2.workAbility,
    },
    ...(ms.section3.hasChildren
      ? ms.section3.children.map((ch, idx) => ({
          id: ch.id || `row-child-${idx}`,
          relation: 'الابن / الابنة',
          name: ch.name || `الابن ${idx + 1}`,
          maritalStatus: 'أعزب/عزباء',
          age: Number(ch.age) || 10,
          education: ch.educationStatus,
          workAbility: Number(ch.age) < 18 ? 'قاصر' : ch.workStatus,
          job: ch.workStatus,
        }))
      : []),
    ...(ms.section4.hasOtherRelatives
      ? ms.section4.relatives.map((rel, idx) => ({
          id: rel.id || `row-rel-${idx}`,
          relation: rel.relationToBreadwinner,
          name: rel.fullNameQuad || `فرد مقيم ${idx + 1}`,
          maritalStatus: rel.maritalStatus,
          age: Number(rel.age) || 35,
          education: rel.educationLevel,
          workAbility: rel.workAbility,
          job: rel.workAbility,
        }))
      : []),
  ];

  const voiceAttachment = caseItem.attachments?.find(
    (a) =>
      a.category === 'voice_memo' ||
      a.fileName.endsWith('.webm') ||
      a.fileName.endsWith('.mp3') ||
      a.fileName.endsWith('.wav')
  );
  const effectiveVoiceUrl = caseItem.voiceNoteUrl || voiceAttachment?.url || null;
  const effectiveVoiceDuration =
    caseItem.voiceNoteDuration || voiceAttachment?.durationSeconds || 18;

  const handleConfirmApprove = () => {
    approveCaseReview(caseItem.id, approvalNotes.trim() || undefined);
    setActiveAction('none');
    setApprovalNotes('');
    toast.success('تم اعتماد الحالة وإدراجها في كشوف الصرف بنجاح', {
      duration: 6000,
      action: {
        label: 'عرض في الميزانية',
        onClick: () => setActiveSection('allocation'),
      },
    });
    onClose();
  };

  const handleConfirmReturn = () => {
    if (!revisionReason.trim()) return;
    returnCaseForRevision(caseItem.id, revisionReason.trim());
    setActiveAction('none');
    setRevisionReason('');
    toast.info('تم إرجاع الحالة للباحث مع الملاحظات المسجلة');
    onSuccess?.('تم إرجاع الحالة بنجاح للباحث مع الملاحظات');
    onClose();
  };

  const handleConfirmReject = () => {
    if (!rejectionReason.trim()) return;
    rejectCaseReview(caseItem.id, rejectionReason.trim());
    setActiveAction('none');
    setRejectionReason('');
    toast.info('تم تحويل حالة الملف إلى «محذوفة» مع الاحتفاظ بالسجل للأرشفة والتدقيق');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-xs p-0 sm:p-4 overflow-y-auto font-sans"
      dir="rtl"
    >
      <div className="relative w-full max-w-4xl h-[92vh] sm:h-auto sm:max-h-[92vh] bg-white rounded-t-2xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden border border-slate-200">
        <ReviewModalHeader
          caseItem={caseItem}
          ms={ms}
          activeTab={activeTab}
          totalFields={surveyComp.totalFields}
          missingCount={surveyComp.missingItems.length}
          prefersReducedMotion={prefersReducedMotion}
          onSelectTab={setActiveTab}
          onClose={onClose}
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-white min-w-0">
          {activeTab === 'full_survey' ? (
            <CaseSurveyQAList
              caseData={caseItem}
              canViewPII={true}
              initialFilterMode={qaFilterMode}
              onInsertMissingQuestions={(questionsText) => {
                setRevisionReason(questionsText);
                setActiveAction('return');
              }}
            />
          ) : (
            <ReviewModalSummaryTab
              caseItem={caseItem}
              ms={ms}
              surveyComp={surveyComp}
              coreDocs={coreDocs}
              effectiveVoiceUrl={effectiveVoiceUrl}
              effectiveVoiceDuration={effectiveVoiceDuration}
              sickMemberEntries={sickMemberEntries}
              unifiedHouseholdRows={unifiedHouseholdRows}
              basicIncome={basicIncome}
              additionalIncome={additionalIncome}
              totalIncome={totalIncome}
              rentMonthlyAmount={rentMonthlyAmount}
              debtsMonthlyAmount={debtsMonthlyAmount}
              totalMedicalMonthlyCost={totalMedicalMonthlyCost}
              totalExpenses={totalExpenses}
              calculatedGap={calculatedGap}
              onOpenFullSurvey={(filter) => {
                setQaFilterMode(filter);
                setActiveTab('full_survey');
              }}
              onOpenReturnWithMissing={() => {
                if (surveyComp.missingItems.length > 0) {
                  setRevisionReason(
                    `يرجى استكمال وتعديل نواقص البحث الميداني التالية:\n- ${surveyComp.missingItems.join('\n- ')}`
                  );
                }
                setActiveAction('return');
              }}
              onPreviewDocument={setPreviewDocument}
            />
          )}
        </div>

        <ReviewModalDialogs
          caseItem={caseItem}
          ms={ms}
          surveyComp={surveyComp}
          isAttachmentsComplete={coreDocs.isComplete}
          activeAction={activeAction}
          approvalNotes={approvalNotes}
          revisionReason={revisionReason}
          rejectionReason={rejectionReason}
          previewDocument={previewDocument}
          onSetActiveAction={setActiveAction}
          onSetApprovalNotes={setApprovalNotes}
          onSetRevisionReason={setRevisionReason}
          onSetRejectionReason={setRejectionReason}
          onClosePreview={() => setPreviewDocument(null)}
          onConfirmApprove={handleConfirmApprove}
          onConfirmReturn={handleConfirmReturn}
          onConfirmReject={handleConfirmReject}
          onCloseModal={onClose}
        />
      </div>
    </div>
  );
}
