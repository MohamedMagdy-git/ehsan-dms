'use client';

import React, { useState, useCallback } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { useApp } from '@/context/app-context';
import type { CaseDetailsTab } from '@/context/app-context.types';
import {
  DeliveryProofPreviewModal,
  type DeliveryProofPreviewTarget,
} from '@/components/custody/delivery-proof-modal';
import { CaseReviewApprovalModal } from '@/components/cases/case-review-approval-modal';
import { normalizeToUnifiedTab, type CaseDetailsUnifiedTab } from './details/details-types';
import { useCaseDetailsData } from './details/use-case-details-data';
import { useCaseDetailsSheet } from './details/use-case-details-sheet';
import { DetailsHeader } from './details/details-header';
import { DetailsTabBar } from './details/details-tab-bar';
import { TabOverview } from './details/tab-overview';
import { TabFamilyHealth } from './details/tab-family-health';
import { TabFinancialsSurvey } from './details/tab-financials-survey';
import { TabCompletenessDocs } from './details/tab-completeness-docs';
import { TabActivity } from './details/tab-activity';
import { DetailsDialogs } from './details/details-dialogs';

export interface CaseDetailsModalProps {
  initialTab?: CaseDetailsTab;
}

export function CaseDetailsModal({ initialTab }: CaseDetailsModalProps = {}) {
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
  const [previewProofTarget, setPreviewProofTarget] =
    useState<DeliveryProofPreviewTarget | null>(null);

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

  return (
    <MotionConfig reducedMotion="user">
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) sheet.requestClose();
        }}
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs"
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
            canViewPII={permissions.canViewBeneficiaryPII}
            canManageCases={permissions.canManageCases}
            isResearcherPOV={data.isResearcherPOV}
            isAdmin={currentUserRole === 'admin'}
            sheetSnap={sheet.sheetSnap}
            latestDeliveryProofEntry={data.latestDeliveryProofEntry}
            onPointerDown={sheet.handleSheetPointerDown}
            onPointerMove={sheet.handleSheetPointerMove}
            onPointerUp={sheet.handleSheetPointerEnd}
            onSheetKeyUp={() => sheet.setSheetSnap('full')}
            onSheetKeyDown={() => {
              if (sheet.sheetSnap === 'full') sheet.setSheetSnap('half');
              else sheet.setIsClosing(true);
            }}
            onClose={sheet.requestClose}
            onOpenReviewApproval={() => setIsReviewApprovalOpen(true)}
            onEditCase={() => setEditingCase(currentCase)}
            onOpenExceptionDialog={() => setShowExceptionDialog(true)}
            onPreviewDeliveryProof={setPreviewProofTarget}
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
                fastTrackCount={data.caseFastTrackOrders.length}
                canViewPII={permissions.canViewBeneficiaryPII}
                onPreviewDeliveryProof={setPreviewProofTarget}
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
                caseVisits={data.caseVisits}
                notes={data.accessibleCaseNotes}
                initialSubTab={selectedCaseTab === 'visits' ? 'visits' : 'notes'}
              />
            )}
          </div>

          <div className="px-4 sm:px-6 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
            <span className="text-slate-500 text-xs tabular-nums">
              كود الحالة: {currentCase.code} · اكتمال الاستمارة:{' '}
              <strong className="text-slate-800">{checklist.completenessPercentage}%</strong>
            </span>
            <button
              type="button"
              onClick={sheet.requestClose}
              className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg font-semibold text-xs transition-colors cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </motion.div>

        <DetailsDialogs
          currentCase={currentCase}
          showExceptionDialog={showExceptionDialog}
          onCloseException={() => setShowExceptionDialog(false)}
          onApproveException={(reason) => {
            approveCaseException(currentCase.id, currentUserRole === 'admin' ? 'أ. أحمد الجزار (الإدارة)' : 'المسؤول المعتمد', reason);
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
        <DeliveryProofPreviewModal target={previewProofTarget} onClose={() => setPreviewProofTarget(null)} />
        {isReviewApprovalOpen && (
          <CaseReviewApprovalModal caseItem={currentCase} isOpen={isReviewApprovalOpen} onClose={() => setIsReviewApprovalOpen(false)} />
        )}
      </div>
    </MotionConfig>
  );
}
