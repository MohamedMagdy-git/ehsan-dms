'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { AuthProvider, useAuth } from '@/context/auth-context';
import { AppProvider, useApp } from '@/context/app-context';
import { useToast } from '@/context/toast-context';
import { HomeView } from '@/components/researcher/home-view';
import type { IntakeSubmitMeta, IntakeSubmitResult } from '@/components/researcher/intake-view';
import {
  ResearcherShell,
  ResearcherTabId,
  ResearcherViewMode,
} from '@/components/researcher/researcher-shell';

const CasesList = dynamic(() => import('@/components/researcher/cases-list').then((m) => m.CasesList));
const CaseDetail = dynamic(() => import('@/components/researcher/case-detail').then((m) => m.CaseDetail));
const CaseChecklist = dynamic(() => import('@/components/researcher/case-checklist').then((m) => m.CaseChecklist));
const IntakeView = dynamic(() => import('@/components/researcher/intake-view').then((m) => m.IntakeView));
const ScheduleView = dynamic(() => import('@/components/researcher/schedule-view').then((m) => m.ScheduleView));
const MoreView = dynamic(() => import('@/components/researcher/researcher-extra-views').then((m) => m.MoreView));
import { formatCaseCode, generateNextCaseCode } from '@/lib/case-code';
import {
  beneficiaryCaseToFieldCase,
  buildCaseStudyReportFromAnswers,
} from '@/lib/researcher/app-context-bridge';
import { buildCaseRecord, caseToAnswers } from '@/lib/researcher/case-mappers';
import { INITIAL_MOCK_CASES, SAMPLE_CHECKLIST_ITEMS } from '@/lib/researcher/mock-data';
import {
  enqueueResearcherOfflineSubmission,
  readResearcherOfflineQueue,
  removeResearcherOfflineQueueItem,
} from '@/lib/researcher/offline-queue';
import { Case, CaseStatus, ChecklistItem, PriorityLevel } from '@/types/field-case';
import { Answers, suggestPriority } from '@/lib/researcher/intake-engine';

type TransitionDir = 'push' | 'back' | 'fade';

const TRANSITION_CLASSES: Record<TransitionDir, string> = {
  push: 'animate-in fade-in slide-in-from-right-3 duration-200 ease-out motion-reduce:animate-none',
  back: 'animate-in fade-in slide-in-from-left-3 duration-200 ease-out motion-reduce:animate-none',
  fade: 'animate-in fade-in duration-150 ease-out motion-reduce:animate-none',
};

function ResearcherPortalContent() {
  const { user: authUser } = useAuth();
  const { cases: appCases, researcherProfiles, submitCaseStudyReport } = useApp();
  const { showToast } = useToast();

  const [localDraftOverrides, setLocalDraftOverrides] = useState<Record<string, Case>>({});
  const [readCaseIds, setReadCaseIds] = useState<Set<string>>(() => new Set());
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<ResearcherViewMode>('home');
  const [transitionDir, setTransitionDir] = useState<TransitionDir>('fade');
  const [checklistItems] = useState<ChecklistItem[]>(SAMPLE_CHECKLIST_ITEMS);

  const activeResearcher = useMemo(() => {
    if (authUser.role === 'researcher' && authUser.researcherId) {
      const match = researcherProfiles.find((r) => r.id === authUser.researcherId);
      if (match) return match;
    }
    const activeProfiles = researcherProfiles.filter((r) => r.status !== 'inactive');
    const withCases = activeProfiles.find((r) =>
      appCases.some(
        (c) =>
          c.status !== 'deleted' &&
          (c.researcherId === r.id || c.assignedResearcher?.trim() === r.name.trim())
      )
    );
    return withCases ?? activeProfiles[0] ?? null;
  }, [appCases, authUser.researcherId, authUser.role, researcherProfiles]);

  const activeResearcherName = activeResearcher?.name ?? authUser.name ?? 'الباحث الميداني';
  const activeResearcherId = activeResearcher?.id ?? 'res-01';

  // Map real AppContext cases assigned to the active researcher (fallback to preview mock ONLY if completely empty)
  const cases = useMemo<Case[]>(() => {
    const activeAppCases = appCases.filter((c) => c.status !== 'deleted');
    const assigned = activeAppCases.filter(
      (c) =>
        c.researcherId === activeResearcherId ||
        c.assignedResearcher?.trim() === activeResearcherName.trim()
    );
    const sourceAppCases = assigned.length > 0 ? assigned : activeAppCases;

    const baseList: Case[] =
      sourceAppCases.length > 0
        ? sourceAppCases.map((bc) => beneficiaryCaseToFieldCase(bc, activeResearcherId))
        : INITIAL_MOCK_CASES;

    const merged = baseList.map((item) => {
      const override = localDraftOverrides[item.id];
      const next = override ?? item;
      return readCaseIds.has(next.id) ? { ...next, isUnreadAssignment: false } : next;
    });

    const newLocalDrafts = Object.values(localDraftOverrides).filter(
      (draft) => !baseList.some((b) => b.id === draft.id)
    );

    return [...newLocalDrafts, ...merged];
  }, [activeResearcherId, activeResearcherName, appCases, localDraftOverrides, readCaseIds]);

  // Auto-sync queued offline submissions when network is available or reconnects
  const flushOfflineQueue = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.onLine) return;
    const queued = readResearcherOfflineQueue();
    if (queued.length === 0) return;

    let synced = 0;
    for (const item of queued) {
      try {
        submitCaseStudyReport(item.report);
        removeResearcherOfflineQueueItem(item.id);
        synced += 1;
      } catch {
        // Keep item queued for next retry
      }
    }
    if (synced > 0) {
      showToast(
        synced === 1
          ? 'تم إرسال الدراسة المحفوظة تلقائياً فور عودة الاتصال'
          : `تم إرسال (${synced}) دراسات محفوظة تلقائياً فور عودة الاتصال`
      );
    }
  }, [showToast, submitCaseStudyReport]);

  useEffect(() => {
    flushOfflineQueue();
    window.addEventListener('online', flushOfflineQueue);
    return () => window.removeEventListener('online', flushOfflineQueue);
  }, [flushOfflineQueue]);

  const currentCase = useMemo(
    () => cases.find((c) => c.id === selectedCaseId),
    [cases, selectedCaseId]
  );

  const listItems = useMemo(
    () =>
      cases.map((c) => ({
        id: c.id,
        caseNo: formatCaseCode(c.caseNo),
        familyName: c.form.head.fullName,
        phone: c.form.head.phone,
        area: c.area,
        totalMembers: c.totalMembers,
        priority: c.form.assessment.priority,
        completionScore: c.completionScore,
        lastVisit: c.lastUpdatedAt,
        status: c.status,
      })),
    [cases]
  );

  const goTo = useCallback((nextView: ResearcherViewMode, dir: TransitionDir) => {
    setTransitionDir(dir);
    setCurrentView(nextView);
  }, []);

  const handleTabChange = useCallback(
    (tabId: ResearcherTabId) => {
      goTo(tabId, 'fade');
    },
    [goTo]
  );

  const openCasesTab = useCallback(() => goTo('cases', 'fade'), [goTo]);
  const openNewCase = useCallback(() => {
    setSelectedCaseId(null);
    goTo('intake', 'push');
  }, [goTo]);

  const openDetail = useCallback(
    (id: string) => {
      setReadCaseIds((prev) => new Set(prev).add(id));
      setSelectedCaseId(id);
      goTo('detail', 'push');
    },
    [goTo]
  );

  const openVisitIntake = useCallback(
    (id: string) => {
      setReadCaseIds((prev) => new Set(prev).add(id));
      setSelectedCaseId(id);
      goTo('intake', 'push');
    },
    [goTo]
  );

  const handleMarkAlertsRead = useCallback(() => {
    setReadCaseIds(new Set(cases.map((c) => c.id)));
  }, [cases]);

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
            researcherName={activeResearcherName}
            onNewCase={openNewCase}
            onOpenCases={openCasesTab}
            onSelectCase={openDetail}
            onMarkAlertsRead={handleMarkAlertsRead}
          />
        )}

        {currentView === 'cases' && (
          <CasesList cases={listItems} onSelectCase={openDetail} />
        )}

        {currentView === 'schedule' && (
          <ScheduleView cases={cases} onSelectCase={openDetail} onStartVisit={openVisitIntake} />
        )}

        {currentView === 'more' && (
          <MoreView
            researcherName={activeResearcherName}
            casesCount={cases.length}
            onOpenCases={openCasesTab}
            onNewCase={openNewCase}
          />
        )}

        {currentView === 'detail' && currentCase && (
          <CaseDetail
            caseData={currentCase}
            checklistItems={checklistItems}
            onBack={() => goTo('cases', 'back')}
            onOpenChecklist={() => goTo('checklist', 'push')}
            onAction={() => goTo('intake', 'push')}
          />
        )}

        {currentView === 'checklist' && currentCase && (
          <CaseChecklist
            caseData={currentCase}
            items={checklistItems}
            onBack={() => goTo('detail', 'back')}
            onFixItem={() => goTo('intake', 'push')}
          />
        )}

        {currentView === 'intake' && (
          <IntakeView
            key={selectedCaseId ?? 'new'}
            caseId={selectedCaseId ?? undefined}
            initialAnswers={currentCase ? caseToAnswers(currentCase) : undefined}
            onSaveDraft={handleSaveDraft}
            onSubmitReview={handleSubmitReview}
            onStartNewCase={() => setSelectedCaseId(null)}
            onReturnHome={() => {
              setSelectedCaseId(null);
              goTo('home', 'back');
            }}
            onBack={() => goTo(currentCase ? 'detail' : 'home', 'back')}
          />
        )}
      </div>
    </ResearcherShell>
  );
}

export default function ResearcherPage() {
  return (
    <AuthProvider>
      <AppProvider>
        <ResearcherPortalContent />
      </AppProvider>
    </AuthProvider>
  );
}
