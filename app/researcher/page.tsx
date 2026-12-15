'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { AuthProvider, useAuth } from '@/context/auth-context';
import { AppProvider, useApp } from '@/context/app-context';
import { AuthGate } from '@/components/auth/auth-gate';
import { useToast } from '@/context/toast-context';
import { HomeView } from '@/components/researcher/home-view';
import type {
  IntakeSubmitMeta,
  IntakeSubmitResult,
} from '@/components/researcher/intake-view';
import {
  ResearcherShell,
  ResearcherTabId,
  ResearcherViewMode,
} from '@/components/researcher/researcher-shell';
import { ChunkErrorBoundary } from '@/components/common/chunk-error-boundary';
import PageLoading from '@/app/loading';
import { retryDynamicImport } from '@/lib/dynamic-with-retry';

const CasesList = dynamic(
  () => retryDynamicImport(() => import('@/components/researcher/cases-list').then((m) => m.CasesList)),
  { ssr: false, loading: () => <PageLoading fullScreen={false} /> }
);
const CaseDetail = dynamic(
  () => retryDynamicImport(() => import('@/components/researcher/case-detail').then((m) => m.CaseDetail)),
  { ssr: false, loading: () => <PageLoading fullScreen={false} /> }
);
const IntakeView = dynamic(
  () => retryDynamicImport(() => import('@/components/researcher/intake-view').then((m) => m.IntakeView)),
  { ssr: false, loading: () => <PageLoading fullScreen={false} /> }
);
const DeliveryView = dynamic(
  () => retryDynamicImport(() => import('@/components/researcher/delivery-view').then((m) => m.DeliveryView)),
  { ssr: false, loading: () => <PageLoading fullScreen={false} /> }
);
const MoreView = dynamic(
  () => retryDynamicImport(() => import('@/components/researcher/researcher-extra-views').then((m) => m.MoreView)),
  { ssr: false, loading: () => <PageLoading fullScreen={false} /> }
);
import {
  buildResearcherDeliveryCycles,
  type ResearcherDeliveryEntry,
} from '@/lib/researcher/delivery-helpers';
import {
  beneficiaryCaseToUnifiedAnswers,
  resolveCaseSurveyAnswers,
} from '@/components/researcher/survey-progress-helper';
import { formatCaseCode, generateNextCaseCode } from '@/lib/case-code';
import { buildCaseStudyReportFromAnswers } from '@/lib/researcher/app-context-bridge';
import { buildCaseRecord } from '@/lib/researcher/case-mappers';
import { SAMPLE_CHECKLIST_ITEMS } from '@/lib/researcher/mock-data';
import {
  RESEARCHER_DRAFT_EVENT,
  enqueueResearcherOfflineSubmission,
} from '@/lib/researcher/offline-queue';
import { useResearcherPortalData } from '@/hooks/use-researcher-portal-data';
import {
  buildResearcherNotifications,
  markResearcherNotificationsRead,
  readResearcherReadNotificationIds,
  type ResearcherNotificationItem,
} from '@/lib/researcher/notifications';
import type { DetailTab } from '@/components/researcher/case-detail';
import { Case, CaseStatus, ChecklistItem, PriorityLevel } from '@/types/field-case';
import { Answers, suggestPriority } from '@/lib/researcher/intake-engine';

type TransitionDir = 'push' | 'back' | 'fade';

const TRANSITION_CLASSES: Record<TransitionDir, string> = {
  push: 'animate-in fade-in slide-in-from-right-3 duration-200 ease-out motion-reduce:animate-none',
  back: 'animate-in fade-in slide-in-from-left-3 duration-200 ease-out motion-reduce:animate-none',
  fade: 'animate-in fade-in duration-150 ease-out motion-reduce:animate-none',
};

function ResearcherPortalContent() {
  const { user: authUser, logout } = useAuth();
  const {
    cases: appCases, caseNotes, researcherProfiles, allocations,
    deliveredCustodyIds, deliveredDates, getDeliveredDate,
    confirmCustodyItemDelivered, revertCustodyItemDelivery, submitCaseStudyReport,
  } = useApp();
  const { showToast } = useToast();

  const [localDraftOverrides, setLocalDraftOverrides] = useState<Record<string, Case>>({});
  const [draftVersion, setDraftVersion] = useState(0);
  const [readCaseIds, setReadCaseIds] = useState<Set<string>>(() => new Set());
  const [readNotifIds, setReadNotifIds] = useState<Set<string>>(() =>
    readResearcherReadNotificationIds()
  );
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [detailInitialTab, setDetailInitialTab] = useState<DetailTab>('overview');
  const [intakeInitialStep, setIntakeInitialStep] = useState<number | undefined>(undefined);
  const [currentView, setCurrentView] = useState<ResearcherViewMode>('home');
  const [transitionDir, setTransitionDir] = useState<TransitionDir>('fade');
  const [checklistItems] = useState<ChecklistItem[]>(SAMPLE_CHECKLIST_ITEMS);

  useEffect(() => {
    const bump = () => setDraftVersion((v) => v + 1);
    window.addEventListener(RESEARCHER_DRAFT_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(RESEARCHER_DRAFT_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);

  const {
    isResearcherAccount,
    activeResearcher,
    activeResearcherName,
    activeResearcherId,
    cases,
    listItems,
  } = useResearcherPortalData({
    authUser,
    appCases,
    researcherProfiles,
    draftVersion,
    localDraftOverrides,
    readCaseIds,
    submitCaseStudyReport,
    showToast,
  });

  const currentCase = useMemo(
    () => cases.find((c) => c.id === selectedCaseId),
    [cases, selectedCaseId]
  );

  const goTo = useCallback((nextView: ResearcherViewMode, dir: TransitionDir) => {
    setTransitionDir(dir);
    setCurrentView(nextView);
  }, []);

  const handleTabChange = useCallback((tabId: ResearcherTabId) => goTo(tabId, 'fade'), [goTo]);
  const openCasesTab = useCallback(() => goTo('cases', 'fade'), [goTo]);
  const openNewCase = useCallback(() => {
    setSelectedCaseId(null);
    setIntakeInitialStep(undefined);
    goTo('intake', 'push');
  }, [goTo]);

  const notifications = useMemo(
    () => buildResearcherNotifications(cases, caseNotes, readNotifIds),
    [cases, caseNotes, readNotifIds]
  );
  const deliveryCycles = useMemo(
    () => buildResearcherDeliveryCycles({
      allocations, cases: appCases, deliveredCustodyIds, deliveredDates, getDeliveredDate,
      researcherId: activeResearcherId, researcherName: activeResearcherName, isResearcherAccount,
    }),
    [allocations, appCases, deliveredCustodyIds, deliveredDates, getDeliveredDate, activeResearcherId, activeResearcherName, isResearcherAccount]
  );
  const pendingDeliveriesCount = deliveryCycles[0]?.pendingCount ?? 0;

  const handleConfirmDelivery = useCallback(
    (entry: ResearcherDeliveryEntry, deliveredDate: string) => {
      confirmCustodyItemDelivered(entry.custodyItem, deliveredDate);
      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      showToast(entry.isDelivered ? 'تم تحديث تاريخ التسليم بنجاح' : isOffline ? 'تم حفظ تأكيد التسليم محلياً' : 'تم تأكيد التسليم بنجاح');
    },
    [confirmCustodyItemDelivered, showToast]
  );
  const handleRevertDelivery = useCallback(
    (entry: ResearcherDeliveryEntry) => {
      revertCustodyItemDelivery(entry.custodyItem);
      showToast('تم التراجع عن تأكيد التسليم');
    },
    [revertCustodyItemDelivery, showToast]
  );

  const openDetail = useCallback(
    (id: string, tab: DetailTab = 'overview') => {
      setReadCaseIds((prev) => new Set(prev).add(id));
      setSelectedCaseId(id);
      setDetailInitialTab(tab);
      setIntakeInitialStep(undefined);
      goTo('detail', 'push');
    },
    [goTo]
  );

  const handleSelectNotification = useCallback(
    (item: ResearcherNotificationItem) => {
      setReadNotifIds((prev) => markResearcherNotificationsRead(prev, [item.id]));
      openDetail(item.caseId, item.targetTab);
    },
    [openDetail]
  );

  const openVisitIntake = useCallback(
    (id: string) => {
      setReadCaseIds((prev) => new Set(prev).add(id));
      setSelectedCaseId(id);
      setIntakeInitialStep(undefined);
      goTo('intake', 'push');
    },
    [goTo]
  );

  const openIntakeAtStep = useCallback(
    (stepIndex?: number) => {
      setIntakeInitialStep(stepIndex);
      goTo('intake', 'push');
    },
    [goTo]
  );

  const handleMarkAlertsRead = useCallback(() => {
    setReadCaseIds(new Set(cases.map((c) => c.id)));
    setReadNotifIds((prev) =>
      markResearcherNotificationsRead(
        prev,
        notifications.map((item) => item.id)
      )
    );
  }, [cases, notifications]);

  const handleSaveDraft = useCallback(
    (answers: Answers) => {
      const { priority, gap } = suggestPriority(answers);
      const record = buildCaseRecord(
        currentCase,
        answers,
        CaseStatus.Draft,
        priority,
        gap,
        cases.length + 1
      );
      setLocalDraftOverrides((prev) => ({ ...prev, [record.id]: record }));
      setSelectedCaseId(record.id);
      showToast('تم حفظ المسودة محلياً بنجاح');
      goTo('cases', 'back');
    },
    [cases.length, currentCase, goTo, showToast]
  );

  const handleSubmitReview = useCallback(
    (answers: Answers, priority: PriorityLevel, gap: number, meta: IntakeSubmitMeta): IntakeSubmitResult => {
      const isExistingAppCase = Boolean(currentCase && appCases.some((c) => c.id === currentCase.id));
      const report = buildCaseStudyReportFromAnswers({
        existingCase: isExistingAppCase ? currentCase : undefined,
        answers,
        priority,
        gap,
        researcherName: activeResearcherName,
        skippedCount: meta.skippedCount,
        totalQuestions: meta.totalQuestions,
      });
      const headName = typeof answers.head_name === 'string' ? answers.head_name.trim() : '';
      const caseCode = currentCase ? formatCaseCode(currentCase.caseNo) : generateNextCaseCode(cases.length + 1);
      const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;

      if (!isOnline) {
        enqueueResearcherOfflineSubmission(report, report.caseId ?? null);
        const offlineRecord = buildCaseRecord(currentCase, answers, CaseStatus.UnderReview, priority, gap, cases.length + 1);
        setLocalDraftOverrides((prev) => ({ ...prev, [offlineRecord.id]: offlineRecord }));
        return { caseCode: formatCaseCode(offlineRecord.caseNo), isOffline: true, headName };
      }

      submitCaseStudyReport(report);
      if (currentCase) {
        setLocalDraftOverrides((prev) => {
          if (!prev[currentCase.id]) return prev;
          const next = { ...prev };
          delete next[currentCase.id];
          return next;
        });
      }
      return { caseCode, isOffline: false, headName };
    },
    [activeResearcherName, appCases, cases.length, currentCase, submitCaseStudyReport]
  );

  return (
    <ResearcherShell
      activeTab={currentView}
      casesCount={cases.length}
      pendingDeliveriesCount={pendingDeliveriesCount}
      onTabChange={handleTabChange}
      onNewCase={openNewCase}
    >
      <div
        key={`${currentView}-${selectedCaseId ?? 'root'}`}
        className={`flex-1 min-w-0 flex flex-col bg-[#F8FAFC] ${TRANSITION_CLASSES[transitionDir]}`}
      >
        {currentView === 'home' && (
          <HomeView
            cases={cases}
            notifications={notifications}
            researcherName={activeResearcherName}
            onNewCase={openNewCase}
            onOpenCases={openCasesTab}
            onSelectCase={(id) => openDetail(id, 'overview')}
            onSelectNotification={handleSelectNotification}
            onMarkAlertsRead={handleMarkAlertsRead}
          />
        )}

        {currentView === 'cases' && (
          <CasesList cases={listItems} onSelectCase={(id) => openDetail(id, 'overview')} />
        )}

        {currentView === 'delivery' && (
          <DeliveryView
            cycles={deliveryCycles}
            onConfirmDelivery={handleConfirmDelivery}
            onRevertDelivery={handleRevertDelivery}
            onSelectCase={(id) => openDetail(id, 'overview')}
          />
        )}

        {currentView === 'more' && (
          <MoreView
            researcherName={activeResearcherName}
            researcherRoleTitle={activeResearcher?.roleTitle ?? authUser.title}
            researcherPhone={activeResearcher?.phone ?? authUser.phone}
            casesCount={cases.length}
            cases={cases}
            canAccessAdmin={authUser.role === 'admin'}
            onOpenCases={openCasesTab}
            onSelectCase={(id) => openDetail(id, 'overview')}
            onStartVisit={openVisitIntake}
            onNewCase={openNewCase}
            onLogout={logout}
          />
        )}

        {currentView === 'detail' && currentCase && (
          <CaseDetail
            key={`${currentCase.id}-${detailInitialTab}`}
            caseData={currentCase}
            checklistItems={checklistItems}
            initialTab={detailInitialTab}
            onBack={() => goTo('cases', 'back')}
            onAction={() => openIntakeAtStep(undefined)}
            onOpenStep={openIntakeAtStep}
          />
        )}

        {currentView === 'intake' && (
          <IntakeView
            key={`${selectedCaseId ?? 'new'}-${intakeInitialStep ?? 'default'}`}
            caseId={selectedCaseId ?? undefined}
            initialStepIndex={intakeInitialStep}
            initialAnswers={(() => {
              if (!currentCase) return undefined;
              const matchedAppCase = !localDraftOverrides[currentCase.id]
                ? appCases.find((c) => c.id === currentCase.id)
                : undefined;
              return matchedAppCase
                ? beneficiaryCaseToUnifiedAnswers(matchedAppCase, { includeLocalDraft: true })
                : resolveCaseSurveyAnswers(currentCase, { includeLocalDraft: true });
            })()}
            onSaveDraft={handleSaveDraft}
            onSubmitReview={handleSubmitReview}
            onStartNewCase={() => { setSelectedCaseId(null); setIntakeInitialStep(undefined); }}
            onReturnHome={() => { setSelectedCaseId(null); setIntakeInitialStep(undefined); goTo('home', 'back'); }}
            onBack={() => { setIntakeInitialStep(undefined); goTo(currentCase ? 'detail' : 'home', 'back'); }}
          />
        )}
      </div>
    </ResearcherShell>
  );
}

export default function ResearcherPage() {
  return (
    <ChunkErrorBoundary>
      <AuthProvider>
        <AuthGate portal="researcher">
          <AppProvider>
            <ResearcherPortalContent />
          </AppProvider>
        </AuthGate>
      </AuthProvider>
    </ChunkErrorBoundary>
  );
}
