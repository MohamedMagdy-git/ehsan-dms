'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { HomeView } from '@/components/researcher/home-view';
import { CasesList } from '@/components/researcher/cases-list';
import { CaseDetail } from '@/components/researcher/case-detail';
import { CaseChecklist } from '@/components/researcher/case-checklist';
import { IntakeView } from '@/components/researcher/intake-view';
import { MoreView, ScheduleView } from '@/components/researcher/researcher-extra-views';
import {
  ResearcherShell,
  ResearcherTabId,
  ResearcherViewMode,
} from '@/components/researcher/researcher-shell';
import { formatCaseCode } from '@/lib/case-code';
import { INITIAL_RESEARCHERS } from '@/data/mock-team-and-logs';
import { buildCaseRecord, caseToAnswers } from '@/lib/researcher/case-mappers';
import { INITIAL_MOCK_CASES, SAMPLE_CHECKLIST_ITEMS } from '@/lib/researcher/mock-data';
import { Case, CaseStatus, ChecklistItem, PriorityLevel } from '@/types/field-case';
import { Answers, suggestPriority } from '@/lib/researcher/intake-engine';

type TransitionDir = 'push' | 'back' | 'fade';

const TRANSITION_CLASSES: Record<TransitionDir, string> = {
  push: 'animate-in fade-in slide-in-from-right-3 duration-200 ease-out motion-reduce:animate-none',
  back: 'animate-in fade-in slide-in-from-left-3 duration-200 ease-out motion-reduce:animate-none',
  fade: 'animate-in fade-in duration-150 ease-out motion-reduce:animate-none',
};

export default function ResearcherPage() {
  const [cases, setCases] = useState<Case[]>(INITIAL_MOCK_CASES);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<ResearcherViewMode>('home');
  const [transitionDir, setTransitionDir] = useState<TransitionDir>('fade');
  const [checklistItems] = useState<ChecklistItem[]>(SAMPLE_CHECKLIST_ITEMS);

  const currentCase = useMemo(
    () => cases.find((c) => c.id === selectedCaseId),
    [cases, selectedCaseId]
  );

  const activeResearcherName = useMemo(() => {
    const assignedId = cases.find((c) => c.assignedVolunteerId)?.assignedVolunteerId;
    const matched = INITIAL_RESEARCHERS.find((r) => r.id === assignedId) ?? INITIAL_RESEARCHERS[0];
    return matched?.name ?? 'أحمد';
  }, [cases]);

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
      setCases((prev) =>
        prev.map((c) => (c.id === id && c.isUnreadAssignment ? { ...c, isUnreadAssignment: false } : c))
      );
      setSelectedCaseId(id);
      goTo('detail', 'push');
    },
    [goTo]
  );

  const handleMarkAlertsRead = useCallback(() => {
    setCases((prev) =>
      prev.map((c) => (c.isUnreadAssignment ? { ...c, isUnreadAssignment: false } : c))
    );
  }, []);

  const handleSaveDraft = useCallback(
    (answers: Answers) => {
      const { priority, gap } = suggestPriority(answers);
      const record = buildCaseRecord(currentCase, answers, CaseStatus.Draft, priority, gap, cases.length + 1);
      setCases((prev) => (currentCase ? prev.map((c) => (c.id === currentCase.id ? record : c)) : [record, ...prev]));
      setSelectedCaseId(record.id);
      goTo('cases', 'back');
    },
    [cases.length, currentCase, goTo]
  );

  const handleSubmitReview = useCallback(
    (answers: Answers, priority: PriorityLevel, gap: number) => {
      const record = buildCaseRecord(currentCase, answers, CaseStatus.UnderReview, priority, gap, cases.length + 1);
      setCases((prev) => (currentCase ? prev.map((c) => (c.id === currentCase.id ? record : c)) : [record, ...prev]));
      setSelectedCaseId(record.id);
      goTo('detail', 'back');
    },
    [cases.length, currentCase, goTo]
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
          <CasesList
            cases={listItems}
            onSelectCase={openDetail}
          />
        )}

        {currentView === 'schedule' && (
          <ScheduleView
            cases={cases}
            onSelectCase={openDetail}
          />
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
            onBack={() => goTo(currentCase ? 'detail' : 'home', 'back')}
          />
        )}
      </div>
    </ResearcherShell>
  );
}
