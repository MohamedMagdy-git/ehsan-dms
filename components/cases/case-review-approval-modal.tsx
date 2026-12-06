'use client';

import React, { useState } from 'react';
import { MotionConfig, useReducedMotion } from 'motion/react';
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
import { buildReviewCaseDerivedData } from './review/review-modal-helpers';
import { useReviewSheet } from './review/use-review-sheet';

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
  const sheet = useReviewSheet(onClose);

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
  const derived = buildReviewCaseDerivedData(caseItem, ms);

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
    <MotionConfig reducedMotion="user">
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) sheet.handleClose();
        }}
        className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs sm:flex sm:items-center sm:justify-center sm:p-4 font-sans"
        dir="rtl"
      >
        <div
          style={{ transform: `translateY(${sheet.dragY}px)` }}
          className={`fixed inset-x-0 bottom-0 z-50 flex flex-col max-h-[90vh] bg-white rounded-t-2xl rounded-b-none shadow-2xl sm:static sm:inset-auto sm:max-h-[85vh] sm:rounded-2xl w-full max-w-4xl overflow-hidden border-t sm:border border-slate-200 ${
            !sheet.isDragging ? 'transition-transform duration-200 ease-out' : ''
          }`}
        >
          <ReviewModalHeader
            caseItem={caseItem}
            ms={ms}
            activeTab={activeTab}
            totalFields={surveyComp.totalFields}
            missingCount={surveyComp.missingItems.length}
            prefersReducedMotion={prefersReducedMotion}
            onSelectTab={setActiveTab}
            onClose={sheet.handleClose}
            onTouchStart={sheet.handleTouchStart}
            onTouchMove={sheet.handleTouchMove}
            onTouchEnd={sheet.handleTouchEnd}
          />

          <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-3 sm:p-6 space-y-5 bg-white min-w-0">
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
              effectiveVoiceUrl={derived.effectiveVoiceUrl}
              effectiveVoiceDuration={derived.effectiveVoiceDuration}
              sickMemberEntries={derived.sickMemberEntries}
              unifiedHouseholdRows={derived.unifiedHouseholdRows}
              basicIncome={derived.basicIncome}
              additionalIncome={derived.additionalIncome}
              totalIncome={derived.totalIncome}
              rentMonthlyAmount={derived.rentMonthlyAmount}
              debtsMonthlyAmount={derived.debtsMonthlyAmount}
              totalMedicalMonthlyCost={derived.totalMedicalMonthlyCost}
              totalExpenses={derived.totalExpenses}
              calculatedGap={derived.calculatedGap}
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
        />
        </div>
      </div>
    </MotionConfig>
  );
}
