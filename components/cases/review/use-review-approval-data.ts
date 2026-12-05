'use client';

import { useMemo } from 'react';
import type { BeneficiaryCase } from '@/types';
import {
  calculateFieldSurveyCompleteness,
  getCoreDocumentsStats,
} from '@/lib/survey-completeness';
import { matchesPriorityFilter } from '@/services/scoring-engine';
import { normalizeCaseStatus } from '@/lib/case-status';

interface UseReviewApprovalDataParams {
  cases: BeneficiaryCase[];
  searchQuery: string;
  selectedPriority: string;
  selectedResearcher: string;
}

export function useReviewApprovalData({
  cases,
  searchQuery,
  selectedPriority,
  selectedResearcher,
}: UseReviewApprovalDataParams) {
  const pendingCases = useMemo(() => {
    return cases.filter((c) => {
      const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
      return canonical === 'pending_review' || canonical === 'needs_revision';
    });
  }, [cases]);

  const researchersList = useMemo(
    () =>
      Array.from(new Set(pendingCases.map((c) => c.assignedResearcher))).filter(Boolean),
    [pendingCases]
  );

  const filteredCases = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return pendingCases.filter((c) => {
      const matchesSearch =
        !q ||
        (c.primaryName && c.primaryName.toLowerCase().includes(q)) ||
        c.fullName.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.nationalId.includes(q) ||
        (c.assignedResearcher && c.assignedResearcher.toLowerCase().includes(q));

      return (
        matchesSearch &&
        matchesPriorityFilter(c, selectedPriority) &&
        (selectedResearcher === 'all' || c.assignedResearcher === selectedResearcher)
      );
    });
  }, [pendingCases, searchQuery, selectedPriority, selectedResearcher]);

  const pendingCount = useMemo(
    () =>
      pendingCases.filter(
        (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'pending_review'
      ).length,
    [pendingCases]
  );

  const needsRevisionCount = useMemo(
    () =>
      pendingCases.filter(
        (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'needs_revision'
      ).length,
    [pendingCases]
  );

  const readyForApprovalCount = useMemo(
    () =>
      pendingCases.filter(
        (c) =>
          normalizeCaseStatus(c.status, c.isVisitOverdue) !== 'needs_revision' &&
          calculateFieldSurveyCompleteness(c).missingCount === 0
      ).length,
    [pendingCases]
  );

  const totalPendingGap = useMemo(
    () => pendingCases.reduce((sum, c) => sum + (c.financials?.netFinancialGap || 0), 0),
    [pendingCases]
  );

  const averagePendingGap =
    pendingCases.length > 0 ? Math.round(totalPendingGap / pendingCases.length) : 0;

  const attachmentCompletionRate = useMemo(() => {
    if (pendingCases.length === 0) return 100;
    const totalPossible = pendingCases.length * 4;
    const totalActual = pendingCases.reduce(
      (acc, c) => acc + getCoreDocumentsStats(c).completed,
      0
    );
    return Math.round((totalActual / totalPossible) * 100);
  }, [pendingCases]);

  const overallSurveyCompleteness = useMemo(() => {
    if (pendingCases.length === 0) {
      return { percentage: 100, completed: 0, total: 0 };
    }
    const totals = pendingCases.reduce(
      (acc, c) => {
        const res = calculateFieldSurveyCompleteness(c);
        return {
          completed: acc.completed + res.completedFields,
          total: acc.total + res.totalFields,
        };
      },
      { completed: 0, total: 0 }
    );
    const percentage =
      totals.total > 0 ? Math.round((totals.completed / totals.total) * 100) : 100;
    return { percentage, completed: totals.completed, total: totals.total };
  }, [pendingCases]);

  return {
    researchersList,
    filteredCases,
    pendingCount,
    needsRevisionCount,
    readyForApprovalCount,
    totalPendingGap,
    averagePendingGap,
    attachmentCompletionRate,
    overallSurveyCompleteness,
  };
}
