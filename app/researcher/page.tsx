'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthProvider, useAuth } from '@/context/auth-context';
import { AppProvider, useApp } from '@/context/app-context';
import { AuthGate } from '@/components/auth/auth-gate';
import { useToast } from '@/context/toast-context';
import { HomeView } from '@/components/researcher/home-view';
import { CasesList } from '@/components/researcher/cases-list';
import { CaseDetail, type DetailTab } from '@/components/researcher/case-detail';
import {
  IntakeView,
  type IntakeDraftMeta,
  type IntakeSubmitMeta,
  type IntakeSubmitResult,
} from '@/components/researcher/intake-view';
import { DeliveryView } from '@/components/researcher/delivery-view';
import { MoreView } from '@/components/researcher/researcher-extra-views';
import {
  RESEARCHER_MAIN_TAB_ORDER,
  ResearcherShell,
  ResearcherTabId,
  ResearcherViewMode,
} from '@/components/researcher/researcher-shell';
import {
  useResearcherPortalHistory,
  type ResearcherHistoryScreen,
  type ResearcherHistoryTransition,
} from '@/components/researcher/researcher-history';
import { ChunkErrorBoundary } from '@/components/common/chunk-error-boundary';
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
import { DRAFT_CASE_CODE_LABEL, buildCaseRecord } from '@/lib/researcher/case-mappers';
import { SAMPLE_CHECKLIST_ITEMS } from '@/lib/researcher/mock-data';
import {
  RESEARCHER_DRAFT_EVENT,
  clearResearcherDraft,
  enqueueResearcherOfflineSubmission,
  readResearcherLocalDrafts,
  saveResearcherDraft,
  saveResearcherLocalDrafts,
} from '@/lib/researcher/offline-queue';
import { useResearcherPortalData } from '@/hooks/use-researcher-portal-data';
import {
  buildResearcherNotifications,
  markResearcherNotificationsRead,
  readResearcherReadNotificationIds,
  type ResearcherNotificationItem,
} from '@/lib/researcher/notifications';
import { Case, CaseStatus, ChecklistItem, PriorityLevel } from '@/types/field-case';
import { Answers, suggestPriority } from '@/lib/researcher/intake-engine';

type TransitionDir = 'push' | 'back' | 'fade' | 'tab-next' | 'tab-prev';

const TRANSITION_CLASSES: Record<TransitionDir, string> = {
  push: 'animate-in fade-in slide-in-from-right-3 duration-200 ease-out motion-reduce:animate-none',
  back: 'animate-in fade-in slide-in-from-left-3 duration-200 ease-out motion-reduce:animate-none',
  fade: 'animate-in fade-in duration-150 ease-out motion-reduce:animate-none',
  'tab-next': 'animate-in fade-in slide-in-from-left-3 duration-[180ms] ease-out motion-reduce:animate-none',
  'tab-prev': 'animate-in fade-in slide-in-from-right-3 duration-[180ms] ease-out motion-reduce:animate-none',
};

function computeNextOfficialCaseSeq(
  existingCases: ReadonlyArray<Pick<Case, 'caseNo' | 'status'>>,
  extraAppCases: ReadonlyArray<{ code?: string; status?: string }>
): number {
  let maxExistingNumber = 0;

  const inspectCode = (rawCode?: string | null) => {
    if (!rawCode) return;
    const trimmed = rawCode.trim();
    if (!trimmed || trimmed === DRAFT_CASE_CODE_LABEL) return;
    const normalized = formatCaseCode(trimmed);
    const match = /^EHS-(\d+)$/i.exec(normalized);
    if (!match) return;
    const numeric = Number(match[1]);
    if (Number.isFinite(numeric) && numeric > maxExistingNumber) {
      maxExistingNumber = numeric;
    }
  };

  for (const item of existingCases) {
    if (item.status === CaseStatus.Draft) continue;
    inspectCode(item.caseNo);
  }
  for (const item of extraAppCases) {
    if (item.status === 'draft' || item.status === 'deleted') continue;
    inspectCode(item.code);
  }

  return (maxExistingNumber > 100 ? maxExistingNumber - 100 : 0) + 1;
}

function ResearcherPortalContent() {
  const { user: authUser, isDemoMode, logout } = useAuth();
  const {
    cases: appCases, caseNotes, researcherProfiles, allocations,
    deliveredCustodyIds, deliveredDates, getDeliveredDate,
    confirmCustodyItemDelivered, revertCustodyItemDelivery, submitCaseStudyReport,
  } = useApp();
  const { showToast } = useToast();

  const [localDraftOverrides, setLocalDraftOverrides] = useState<Record<string, Case>>({});
  const localDraftsRef = useRef<Record<string, Case>>({});
  const [draftVersion, setDraftVersion] = useState(0);
  const [readCaseIds, setReadCaseIds] = useState<Set<string>>(() => new Set());
  const [readNotifIds, setReadNotifIds] = useState<Set<string>>(() =>
    readResearcherReadNotificationIds()
  );
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [detailInitialTab, setDetailInitialTab] = useState<DetailTab>('overview');
  const [intakeInitialStep, setIntakeInitialStep] = useState<number | undefined>(undefined);
  const [currentView, setCurrentView] = useState<ResearcherViewMode>('home');
  const currentViewRef = useRef<ResearcherViewMode>('home');
  const [transitionDir, setTransitionDir] = useState<TransitionDir>('fade');
  const [checklistItems] = useState<ChecklistItem[]>(() =>
    isDemoMode ? SAMPLE_CHECKLIST_ITEMS : []
  );

  useEffect(() => {
    localDraftsRef.current = localDraftOverrides;
  }, [localDraftOverrides]);

  const applyLocalDrafts = useCallback((next: Record<string, Case>) => {
    localDraftsRef.current = next;
    setLocalDraftOverrides(next);
    saveResearcherLocalDrafts(next);
  }, []);

  // Load persisted local drafts only on the client after mount to avoid SSR hydration mismatches
  useEffect(() => {
    const hydrateId = window.setTimeout(() => {
      const stored = readResearcherLocalDrafts();
      if (Object.keys(stored).length > 0) {
        localDraftsRef.current = stored;
        setLocalDraftOverrides(stored);
      }
    }, 0);
    return () => window.clearTimeout(hydrateId);
  }, []);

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
    isDemoMode,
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

  const syncScreenFromHistory = useCallback(
    (screen: ResearcherHistoryScreen, dir: ResearcherHistoryTransition) => {
      const prevView = currentViewRef.current;
      currentViewRef.current = screen.view;

      let resolvedDir: TransitionDir = dir;
      if (dir === 'fade') {
        const prevIdx = RESEARCHER_MAIN_TAB_ORDER.indexOf(prevView as ResearcherTabId);
        const nextIdx = RESEARCHER_MAIN_TAB_ORDER.indexOf(screen.view as ResearcherTabId);
        if (prevIdx !== -1 && nextIdx !== -1 && prevIdx !== nextIdx) {
          resolvedDir = nextIdx > prevIdx ? 'tab-next' : 'tab-prev';
        }
      }

      setSelectedCaseId(screen.caseId);
      setDetailInitialTab(screen.detailTab);
      setIntakeInitialStep(screen.intakeStep);
      setTransitionDir(resolvedDir);
      setCurrentView(screen.view);
    },
    []
  );

  const portalHistory = useResearcherPortalHistory(syncScreenFromHistory);

  const handleTabChange = useCallback(
    (tabId: ResearcherTabId) => portalHistory.navigateTab(tabId),
    [portalHistory]
  );
  const openCasesTab = useCallback(
    () => portalHistory.navigateTab('cases'),
    [portalHistory]
  );
  const openNewCase = useCallback(() => {
    portalHistory.pushScreen({
      view: 'intake',
      caseId: null,
      detailTab: 'overview',
      intakeStep: undefined,
    });
  }, [portalHistory]);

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
      portalHistory.pushScreen({
        view: 'detail',
        caseId: id,
        detailTab: tab,
        intakeStep: undefined,
      });
    },
    [portalHistory]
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
      portalHistory.pushScreen({
        view: 'intake',
        caseId: id,
        detailTab: 'overview',
        intakeStep: undefined,
      });
    },
    [portalHistory]
  );

  const openIntakeAtStep = useCallback(
    (stepIndex?: number) => {
      portalHistory.pushScreen({
        view: 'intake',
        caseId: selectedCaseId,
        detailTab: detailInitialTab,
        intakeStep: stepIndex,
      });
    },
    [detailInitialTab, portalHistory, selectedCaseId]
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
    (answers: Answers, meta?: IntakeDraftMeta) => {
      const { priority, gap } = suggestPriority(answers);
      const isExistingAppCase = Boolean(currentCase && appCases.some((c) => c.id === currentCase.id));
      const existingLocalDraft = currentCase ? localDraftsRef.current[currentCase.id] : undefined;
      const draftId = existingLocalDraft
        ? existingLocalDraft.id
        : currentCase
          ? currentCase.id
          : `case-draft-${Date.now()}`;
      const nextStatus =
        isExistingAppCase && currentCase ? currentCase.status : CaseStatus.Draft;
      const record = buildCaseRecord(
        existingLocalDraft ?? currentCase,
        answers,
        nextStatus,
        priority,
        gap,
        0
      );
      const finalRecord: Case = {
        ...record,
        id: draftId,
        caseNo: nextStatus === CaseStatus.Draft ? DRAFT_CASE_CODE_LABEL : record.caseNo,
      };

      saveResearcherDraft(draftId, {
        answers,
        currentIndex: meta?.currentIndex ?? 0,
        skippedKeys: meta?.skippedKeys ?? [],
      });
      if (!currentCase) {
        clearResearcherDraft(undefined);
      }

      applyLocalDrafts({ ...localDraftsRef.current, [draftId]: finalRecord });
      showToast('تم حفظ المسودة محلياً بنجاح');
      portalHistory.unwindToCases(draftId);
    },
    [appCases, applyLocalDrafts, currentCase, portalHistory, showToast]
  );

  const handleDiscardDraft = useCallback(
    (targetCaseId?: string): boolean => {
      const effectiveId = targetCaseId ?? selectedCaseId ?? undefined;
      clearResearcherDraft(effectiveId);

      if (!effectiveId) {
        return false;
      }

      const isOfficialAppCase = appCases.some((c) => c.id === effectiveId);
      const existingLocalDraft = localDraftsRef.current[effectiveId];
      if (!isOfficialAppCase && existingLocalDraft) {
        const next = { ...localDraftsRef.current };
        delete next[effectiveId];
        applyLocalDrafts(next);
        showToast('تم حذف المسودة');
        portalHistory.unwindToCases(null);
        return true;
      }

      return false;
    },
    [appCases, applyLocalDrafts, portalHistory, selectedCaseId, showToast]
  );

  const handleSubmitReview = useCallback(
    (answers: Answers, priority: PriorityLevel, gap: number, meta: IntakeSubmitMeta): IntakeSubmitResult => {
      const isExistingAppCase = Boolean(currentCase && appCases.some((c) => c.id === currentCase.id));
      const nextSeq = computeNextOfficialCaseSeq(cases, appCases);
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
      const caseCode =
        isExistingAppCase && currentCase
          ? formatCaseCode(currentCase.caseNo)
          : generateNextCaseCode(nextSeq);
      const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;

      if (!isOnline) {
        enqueueResearcherOfflineSubmission(report, report.caseId ?? null);
        const offlineRecord = buildCaseRecord(
          isExistingAppCase ? currentCase : undefined,
          answers,
          CaseStatus.UnderReview,
          priority,
          gap,
          nextSeq
        );
        const nextDrafts = { ...localDraftsRef.current };
        if (currentCase?.id && currentCase.id in nextDrafts) {
          delete nextDrafts[currentCase.id];
        }
        nextDrafts[offlineRecord.id] = offlineRecord;
        applyLocalDrafts(nextDrafts);
        clearResearcherDraft(currentCase?.id);
        if (!currentCase?.id) clearResearcherDraft(undefined);
        return { caseCode: formatCaseCode(offlineRecord.caseNo), isOffline: true, headName };
      }

      submitCaseStudyReport(report);
      if (currentCase?.id && currentCase.id in localDraftsRef.current) {
        const nextDrafts = { ...localDraftsRef.current };
        delete nextDrafts[currentCase.id];
        applyLocalDrafts(nextDrafts);
      }
      clearResearcherDraft(currentCase?.id);
      if (!currentCase?.id) clearResearcherDraft(undefined);
      return { caseCode, isOffline: false, headName };
    },
    [activeResearcherName, appCases, applyLocalDrafts, cases, currentCase, submitCaseStudyReport]
  );

  return (
    <portalHistory.Provider>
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
            onBack={portalHistory.goBack}
            onAction={() => openIntakeAtStep(undefined)}
            onOpenStep={openIntakeAtStep}
            onDeleteDraft={
              currentCase.status === CaseStatus.Draft &&
              Boolean(localDraftOverrides[currentCase.id]) &&
              !appCases.some((c) => c.id === currentCase.id)
                ? () => {
                    handleDiscardDraft(currentCase.id);
                  }
                : undefined
            }
          />
        )}

        {currentView === 'intake' && (
          <IntakeView
            key={`${selectedCaseId ?? 'new'}-${intakeInitialStep ?? 'default'}`}
            caseId={selectedCaseId ?? undefined}
            initialStepIndex={intakeInitialStep}
            initialAnswers={(() => {
              if (!currentCase) return undefined;
              const isLocalDraft =
                currentCase.status === CaseStatus.Draft &&
                Boolean(localDraftOverrides[currentCase.id]) &&
                !appCases.some((c) => c.id === currentCase.id);
              if (isLocalDraft) return undefined;
              const matchedAppCase = !localDraftOverrides[currentCase.id]
                ? appCases.find((c) => c.id === currentCase.id)
                : undefined;
              return matchedAppCase
                ? beneficiaryCaseToUnifiedAnswers(matchedAppCase, { includeLocalDraft: true })
                : resolveCaseSurveyAnswers(currentCase, { includeLocalDraft: true });
            })()}
            onSaveDraft={handleSaveDraft}
            onDiscardDraft={handleDiscardDraft}
            onSubmitReview={handleSubmitReview}
            onStartNewCase={() =>
              portalHistory.replaceScreen({
                view: 'intake',
                caseId: null,
                detailTab: 'overview',
                intakeStep: undefined,
              })
            }
            onReturnHome={portalHistory.unwindToHome}
            onBack={portalHistory.unwindScreen}
          />
        )}
      </div>
      </ResearcherShell>
    </portalHistory.Provider>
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
