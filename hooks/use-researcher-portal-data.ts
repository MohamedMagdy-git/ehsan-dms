'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { AuthUser, BeneficiaryCase, CaseStudyReport, ResearcherProfile } from '@/types';
import type { Case } from '@/types/field-case';
import { formatCaseCode } from '@/lib/case-code';
import { beneficiaryCaseToFieldCase } from '@/lib/researcher/app-context-bridge';
import { INITIAL_MOCK_CASES } from '@/lib/researcher/mock-data';
import {
  readResearcherOfflineQueue,
  removeResearcherOfflineQueueItem,
} from '@/lib/researcher/offline-queue';
import { uploadPendingMediaInReport } from '@/lib/supabase/storage';
import { computeUnifiedSurveyProgressFromCase } from '@/components/researcher/survey-progress-helper';

interface UseResearcherPortalDataParams {
  authUser: AuthUser;
  isDemoMode: boolean;
  appCases: BeneficiaryCase[];
  researcherProfiles: ResearcherProfile[];
  draftVersion: number;
  localDraftOverrides: Record<string, Case>;
  readCaseIds: Set<string>;
  submitCaseStudyReport: (report: CaseStudyReport) => void;
  showToast: (message: string) => void;
}

export function useResearcherPortalData({
  authUser,
  isDemoMode,
  appCases,
  researcherProfiles,
  draftVersion,
  localDraftOverrides,
  readCaseIds,
  submitCaseStudyReport,
  showToast,
}: UseResearcherPortalDataParams) {
  const isResearcherAccount = authUser.role === 'researcher';

  const activeResearcher = useMemo(() => {
    if (isResearcherAccount && authUser.researcherId) {
      const match = researcherProfiles.find((r) => r.id === authUser.researcherId);
      if (match) return match;
    }
    if (isResearcherAccount) return null;

    const activeProfiles = researcherProfiles.filter((r) => r.status !== 'inactive');
    const withCases = activeProfiles.find((r) =>
      appCases.some(
        (c) =>
          c.status !== 'deleted' &&
          (c.researcherId === r.id || c.assignedResearcher?.trim() === r.name.trim())
      )
    );
    return withCases ?? activeProfiles[0] ?? null;
  }, [appCases, authUser.researcherId, isResearcherAccount, researcherProfiles]);

  const activeResearcherName = activeResearcher?.name ?? authUser.name ?? 'الباحث الميداني';
  const activeResearcherId =
    activeResearcher?.id ?? authUser.researcherId ?? (isDemoMode ? 'res-01' : '');

  const cases = useMemo<Case[]>(() => {
    void draftVersion;
    const activeAppCases = appCases.filter((c) => c.status !== 'deleted');
    const assigned = activeAppCases.filter(
      (c) =>
        (activeResearcherId !== '' && c.researcherId === activeResearcherId) ||
        c.assignedResearcher?.trim() === activeResearcherName.trim()
    );
    const sourceAppCases = isResearcherAccount
      ? assigned
      : assigned.length > 0
        ? assigned
        : activeAppCases;

    const baseList: Case[] =
      sourceAppCases.length > 0
        ? sourceAppCases.map((bc) => beneficiaryCaseToFieldCase(bc, activeResearcherId))
        : isDemoMode && !isResearcherAccount
          ? INITIAL_MOCK_CASES.map((item) => ({
              ...item,
              completionScore: computeUnifiedSurveyProgressFromCase(item, {
                includeLocalDraft: true,
              }).percentage,
            }))
          : [];

    const merged = baseList.map((item) => {
      const override = localDraftOverrides[item.id];
      const next = override
        ? {
            ...override,
            completionScore: computeUnifiedSurveyProgressFromCase(override, {
              includeLocalDraft: true,
            }).percentage,
          }
        : item;
      return readCaseIds.has(next.id) ? { ...next, isUnreadAssignment: false } : next;
    });

    const newLocalDrafts = Object.values(localDraftOverrides)
      .filter((draft) => !baseList.some((b) => b.id === draft.id))
      .map((draft) => ({
        ...draft,
        completionScore: computeUnifiedSurveyProgressFromCase(draft, {
          includeLocalDraft: true,
        }).percentage,
      }));

    return [...newLocalDrafts, ...merged];
  }, [
    activeResearcherId,
    activeResearcherName,
    appCases,
    draftVersion,
    isDemoMode,
    isResearcherAccount,
    localDraftOverrides,
    readCaseIds,
  ]);

  const isFlushingQueueRef = useRef(false);

  const flushOfflineQueue = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.onLine || isFlushingQueueRef.current) return;
    const queued = readResearcherOfflineQueue();
    if (queued.length === 0) return;

    isFlushingQueueRef.current = true;
    try {
      let synced = 0;
      for (const item of queued) {
        try {
          const preparedReport = await uploadPendingMediaInReport(item.report);
          submitCaseStudyReport(preparedReport);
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
    } finally {
      isFlushingQueueRef.current = false;
    }
  }, [showToast, submitCaseStudyReport]);

  useEffect(() => {
    const handleOnline = () => {
      void flushOfflineQueue();
    };
    void flushOfflineQueue();
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [flushOfflineQueue]);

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

  return {
    isResearcherAccount,
    activeResearcher,
    activeResearcherName,
    activeResearcherId,
    cases,
    listItems,
  };
}
