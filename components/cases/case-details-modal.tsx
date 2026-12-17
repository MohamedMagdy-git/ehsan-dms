'use client';

import React, { useState, useCallback } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { useApp } from '@/context/app-context';
import { useAuth } from '@/context/auth-context';
import type { CaseDetailsTab } from '@/context/app-context.types';
import { normalizeCaseStatus } from '@/lib/case-status';
import { CaseReviewApprovalModal } from '@/components/cases/case-review-approval-modal';
import { normalizeToUnifiedTab, type CaseDetailsUnifiedTab } from './details/details-types';
import { useCaseDetailsData } from './details/use-case-details-data';
import { useCaseDetailsSheet } from './details/use-case-details-sheet';
import { DetailsHeader } from './details/details-header';
import { DetailsTabBar } from './details/details-tab-bar';
import { DetailsFooter } from './details/details-footer';
import { TabOverview } from './details/tab-overview';
import { TabFamilyHealth } from './details/tab-family-health';
import { TabFinancialsSurvey } from './details/tab-financials-survey';
import { TabCompletenessDocs } from './details/tab-completeness-docs';
import { TabActivity } from './details/tab-activity';
import { DetailsDialogs } from './details/details-dialogs';
import { ModalPortal } from '@/components/ui/modal-portal';

export interface CaseDetailsModalProps {
  initialTab?: CaseDetailsTab;
}

export function CaseDetailsModal({ initialTab }: CaseDetailsModalProps = {}) {
  const { user } = useAuth();
  const {
    selectedCaseId,
    setSelectedCaseId,
    selectedCaseTab,
    setSelectedCaseTab,
    setEditingCase,
    currentUserRole,
    permissions,
    approveCaseException,
    reassignResearcher,
    addCaseAttachment,
    openFieldSurvey,
  } = useApp();

  const resolvedRequestedTab = normalizeToUnifiedTab(initialTab || selectedCaseTab || 'profile');
  const [activeTab, setActiveTab] = useState<CaseDetailsUnifiedTab>(resolvedRequestedTab);
  const [prevSelectedCaseId, setPrevSelectedCaseId] = useState<string | null>(selectedCaseId);
  const [prevRequestedTab, setPrevRequestedTab] =
    useState<CaseDetailsUnifiedTab>(resolvedRequestedTab);

  if (selectedCaseId !== prevSelectedCaseId || resolvedRequestedTab !== prevRequestedTab) {
    setPrevSelectedCaseId(selectedCaseId);
    setPrevRequestedTab(resolvedRequestedTab);
    if (selectedCaseId) setActiveTab(resolvedRequestedTab);
  }

  const [showExceptionDialog, setShowExceptionDialog] = useState(false);
  const [showReassignDialog, setShowReassignDialog] = useState(false);
  const [showAddAttachmentDialog, setShowAddAttachmentDialog] = useState(false);
  const [isReviewApprovalOpen, setIsReviewApprovalOpen] = useState(false);

  const data = useCaseDetailsData(selectedCaseId);

  const handleResetAndClose = useCallback(() => {
    setIsReviewApprovalOpen(false);
    setSelectedCaseTab('profile');
    setSelectedCaseId(null);
  }, [setSelectedCaseId, setSelectedCaseTab]);

  const sheet = useCaseDetailsSheet({
    selectedCaseId,
    hasCurrentCase: Boolean(data.currentCase),
    activeTab,
    onResetAndClose: handleResetAndClose,
  });

  if (!selectedCaseId || !data.currentCase || !data.checklist) return null;
  const { currentCase, checklist } = data;
  const canonicalStatus = normalizeCaseStatus(currentCase.status, currentCase.isVisitOverdue);
  const isPendingApproval =
    canonicalStatus === 'pending_review' || canonicalStatus === 'needs_revision';
  const showManagerReviewBtn =
    permissions.canManageCases && !data.isResearcherPOV && isPendingApproval;
  const showStartFieldSurveyBtn =
    permissions.canManageCases && !data.isResearcherPOV && canonicalStatus === 'draft';

  return (
    <ModalPortal>
      <MotionConfig reducedMotion="user">
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) sheet.requestClose();
          }}
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs"
        >
        <motion.div
          key={currentCase.id}
          initial={false}
          animate={
            sheet.isMobileViewport
              ? { y: sheet.isClosing ? sheet.fullHeight : sheet.mobileTranslateY, height: sheet.mobileHeight }
              : { y: 0, height: 'auto' }
          }
          transition={
            sheet.isMobileViewport && !sheet.isDragging
              ? { type: 'spring', stiffness: 360, damping: 34, mass: 0.85 }
              : { duration: 0 }
          }
          onAnimationComplete={() => {
            if (sheet.isClosing) sheet.finalizeClose();
          }}
          className={`bg-white ${
            sheet.isMobileViewport && sheet.sheetSnap === 'full' && !sheet.isDragging
              ? 'rounded-t-none'
              : 'rounded-t-2xl'
          } sm:rounded-2xl shadow-xl w-full max-w-4xl max-h-[100dvh] sm:max-h-[90vh] flex flex-col overflow-hidden border-t sm:border border-slate-200`}
        >
          <DetailsHeader
            currentCase={currentCase}
            isAdmin={currentUserRole === 'admin'}
            sheetSnap={sheet.sheetSnap}
            onPointerDown={sheet.handleSheetPointerDown}
            onPointerMove={sheet.handleSheetPointerMove}
            onPointerUp={sheet.handleSheetPointerEnd}
            onSheetKeyUp={() => sheet.setSheetSnap('full')}
            onSheetKeyDown={() => {
              if (sheet.sheetSnap === 'full') sheet.setSheetSnap('half');
              else sheet.setIsClosing(true);
            }}
            onClose={sheet.requestClose}
            onOpenExceptionDialog={() => setShowExceptionDialog(true)}
          />

          <DetailsTabBar
            tabs={data.tabs}
            activeTab={activeTab}
            activityCount={data.activityCount}
            tabListRef={sheet.tabListRef}
            registerTabButton={sheet.registerTabButton}
            indicatorX={sheet.indicatorX}
            indicatorWidth={sheet.indicatorWidth}
            indicatorOpacity={sheet.indicatorOpacity}
            onSelectTab={setActiveTab}
          />

          <div
            className={
              activeTab === 'activity'
                ? 'flex-1 min-h-0 flex flex-col overflow-hidden text-xs'
                : 'p-4 sm:p-6 overflow-y-auto overscroll-contain min-h-0 space-y-5 flex-1 text-xs pb-8 sm:pb-6'
            }
          >
            {activeTab === 'overview' && (
              <TabOverview
                currentCase={currentCase}
                latestNote={data.accessibleCaseNotes[0] ?? null}
                activityCount={data.activityCount}
                canViewPII={permissions.canViewBeneficiaryPII}
                isResearcherPOV={data.isResearcherPOV}
                onOpenReassignDialog={() => setShowReassignDialog(true)}
                onOpenActivity={() => setActiveTab('activity')}
              />
            )}
            {activeTab === 'family_health' && (
              <TabFamilyHealth
                currentCase={currentCase}
                members={data.members}
                canViewPII={permissions.canViewBeneficiaryPII}
              />
            )}
            {activeTab === 'financials_survey' && (
              <TabFinancialsSurvey
                currentCase={currentCase}
                totalMembersMedicalCost={data.totalMembersMedicalCost}
                beneficiaryLedger={data.beneficiaryLedger}
                canViewPII={permissions.canViewBeneficiaryPII}
              />
            )}
            {activeTab === 'completeness_docs' && (
              <TabCompletenessDocs
                currentCase={currentCase}
                checklist={checklist}
                members={data.members}
                canManageCases={permissions.canManageCases}
                onOpenSurvey={() => {
                  openFieldSurvey(currentCase.id);
                  sheet.finalizeClose();
                }}
                onEditCase={() => setEditingCase(currentCase)}
                onOpenAddAttachment={() => setShowAddAttachmentDialog(true)}
              />
            )}
            {activeTab === 'activity' && (
              <TabActivity
                caseId={currentCase.id}
                caseCode={currentCase.code}
                assignedResearcherName={currentCase.assignedResearcher}
                assignedResearcherId={currentCase.researcherId}
                caseVisits={data.caseVisits}
                notes={data.accessibleCaseNotes}
                initialSubTab={selectedCaseTab === 'visits' ? 'visits' : 'notes'}
              />
            )}
          </div>

          <DetailsFooter
            canManageCases={permissions.canManageCases}
            showManagerReviewBtn={showManagerReviewBtn}
            showStartFieldSurveyBtn={showStartFieldSurveyBtn}
            onStartFieldSurvey={() => {
              openFieldSurvey(currentCase.id);
              sheet.finalizeClose();
            }}
            onOpenReviewApproval={() => setIsReviewApprovalOpen(true)}
            onEditCase={() => setEditingCase(currentCase)}
            onClose={sheet.requestClose}
          />
        </motion.div>

        <DetailsDialogs
          currentCase={currentCase}
          showExceptionDialog={showExceptionDialog}
          onCloseException={() => setShowExceptionDialog(false)}
          onApproveException={(reason) => {
            approveCaseException(currentCase.id, user?.name?.trim() || 'الإدارة', reason);
            setShowExceptionDialog(false);
          }}
          showReassignDialog={showReassignDialog}
          onCloseReassign={() => setShowReassignDialog(false)}
          onReassignResearcher={(name) => {
            reassignResearcher(currentCase.id, name, 'تحديث إداري للمتابعة الدورية');
            setShowReassignDialog(false);
          }}
          showAddAttachmentDialog={showAddAttachmentDialog}
          onCloseAddAttachment={() => setShowAddAttachmentDialog(false)}
          onAddAttachment={(att) => addCaseAttachment(currentCase.id, att)}
        />
        {isReviewApprovalOpen && (
          <CaseReviewApprovalModal caseItem={currentCase} isOpen={isReviewApprovalOpen} onClose={() => setIsReviewApprovalOpen(false)} />
        )}
        </div>
      </MotionConfig>
    </ModalPortal>
  );
}
