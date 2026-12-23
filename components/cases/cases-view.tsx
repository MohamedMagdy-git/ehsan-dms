'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { FilePlus2 } from 'lucide-react';
import { useApp } from '@/context/app-context';
import type { BeneficiaryCase } from '@/types';
import { CaseReviewApprovalModal } from '@/components/cases/case-review-approval-modal';
import { CANONICAL_CASE_STATUS_OPTIONS, normalizeCaseStatus } from '@/lib/case-status';
import {
  getDataUpdateIntervalDays,
  matchesPriorityFilter,
  UNIFIED_PRIORITY_FILTER_OPTIONS,
} from '@/services/scoring-engine';
import { formatFamiliesCount } from '@/components/dashboard/families-pipeline-card';
import { usePagination } from '@/hooks/use-pagination';
import { DataPagination } from '@/components/shared/data-pagination';
import { CasesDesktopTable } from './cases-desktop-table';
import { CasesFilterBar } from './cases-filter-bar';
import { CasesMobileList } from './cases-mobile-list';
import { CasesPendingReviewBanner } from './cases-pending-review-banner';

export function CasesView({ onOpenNewCase }: { onOpenNewCase?: () => void }) {
  const {
    cases,
    setSelectedCaseId,
    setEditingCase,
    permissions,
    scoringConfig,
    openFieldSurvey,
    casesTargetFilter,
    setCasesTargetFilter,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [researcherFilter, setResearcherFilter] = useState<string>('all');
  const [reviewApprovalModalCase, setReviewApprovalModalCase] = useState<BeneficiaryCase | null>(null);
  const [reviewModalInitialAction, setReviewModalInitialAction] = useState<
    'none' | 'approve' | 'return' | 'reject'
  >('none');
  const prefersReducedMotion = useReducedMotion();
  const sectionTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: 'easeOut' as const };

  const [prevTargetFilter, setPrevTargetFilter] = useState<string | null>(casesTargetFilter);
  if (casesTargetFilter && casesTargetFilter !== prevTargetFilter) {
    setPrevTargetFilter(casesTargetFilter);
    setSearchQuery('');
    setStatusFilter(casesTargetFilter);
    setPriorityFilter('all');
    setOverdueOnly(false);
    setResearcherFilter('all');
  } else if (!casesTargetFilter && prevTargetFilter !== null) {
    setPrevTargetFilter(null);
  }

  useEffect(() => {
    if (!casesTargetFilter) return;
    setCasesTargetFilter(null);
  }, [casesTargetFilter, setCasesTargetFilter]);

  const updateIntervalDays = getDataUpdateIntervalDays(scoringConfig);

  const pendingReviewCount = useMemo(
    () =>
      cases.filter(
        (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'pending_review'
      ).length,
    [cases]
  );

  const researchers = useMemo(
    () => Array.from(new Set(cases.map((c) => c.assignedResearcher))).filter(Boolean),
    [cases]
  );

  const { filteredCases, statusCounts, priorityCounts, researcherCounts } = useMemo(() => {
    const trimmedQuery = searchQuery.trim();
    const q = trimmedQuery.toLowerCase();

    const matchesSearch = (c: BeneficiaryCase) =>
      q === '' ||
      Boolean(c.primaryName && c.primaryName.toLowerCase().includes(q)) ||
      Boolean(c.secondaryName && c.secondaryName.toLowerCase().includes(q)) ||
      c.fullName.toLowerCase().includes(q) ||
      c.nationalId.includes(trimmedQuery) ||
      c.code.toLowerCase().includes(q) ||
      c.district.toLowerCase().includes(q);

    const matchesStatusValue = (canonical: string, target: string) =>
      target === 'all' ||
      (target === 'awaiting_approval'
        ? canonical === 'pending_review' || canonical === 'needs_revision'
        : canonical === target);

    const matchesOverdue = (c: BeneficiaryCase, canonical: string) =>
      !overdueOnly || canonical === 'needs_update' || Boolean(c.isVisitOverdue);

    const matchesResearcher = (c: BeneficiaryCase, target: string) =>
      target === 'all' || c.assignedResearcher === target;

    const nextStatusCounts: Record<string, number> = {
      all: 0,
      awaiting_approval: 0,
    };
    for (const opt of CANONICAL_CASE_STATUS_OPTIONS) {
      nextStatusCounts[opt.value] = 0;
    }

    const nextPriorityCounts: Record<string, number> = {};
    for (const opt of UNIFIED_PRIORITY_FILTER_OPTIONS) {
      nextPriorityCounts[opt.value] = 0;
    }

    const nextResearcherCounts: Record<string, number> = { all: 0 };
    for (const r of researchers) {
      nextResearcherCounts[r] = 0;
    }

    const matched: BeneficiaryCase[] = [];

    for (const c of cases) {
      const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
      const okSearch = matchesSearch(c);
      const okOverdue = matchesOverdue(c, canonical);
      if (!okSearch || !okOverdue) continue;

      const okStatus = matchesStatusValue(canonical, statusFilter);
      const okPriority = matchesPriorityFilter(c, priorityFilter);
      const okResearcher = matchesResearcher(c, researcherFilter);

      // Faceted count for Status dropdown (all active filters except status)
      if (okPriority && okResearcher) {
        nextStatusCounts.all += 1;
        if (canonical === 'pending_review' || canonical === 'needs_revision') {
          nextStatusCounts.awaiting_approval += 1;
        }
        nextStatusCounts[canonical] = (nextStatusCounts[canonical] ?? 0) + 1;
      }

      // Faceted count for Priority dropdown (all active filters except priority)
      if (okStatus && okResearcher) {
        nextPriorityCounts.all += 1;
        for (const opt of UNIFIED_PRIORITY_FILTER_OPTIONS) {
          if (opt.value !== 'all' && matchesPriorityFilter(c, opt.value)) {
            nextPriorityCounts[opt.value] = (nextPriorityCounts[opt.value] ?? 0) + 1;
          }
        }
      }

      // Faceted count for Researcher dropdown (all active filters except researcher)
      if (okStatus && okPriority) {
        nextResearcherCounts.all += 1;
        if (c.assignedResearcher) {
          nextResearcherCounts[c.assignedResearcher] =
            (nextResearcherCounts[c.assignedResearcher] ?? 0) + 1;
        }
      }

      if (okStatus && okPriority && okResearcher) {
        matched.push(c);
      }
    }

    return {
      filteredCases: matched,
      statusCounts: nextStatusCounts,
      priorityCounts: nextPriorityCounts,
      researcherCounts: nextResearcherCounts,
    };
  }, [cases, researchers, searchQuery, statusFilter, priorityFilter, overdueOnly, researcherFilter]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    overdueOnly ||
    researcherFilter !== 'all';

  const listTopRef = useRef<HTMLDivElement>(null);
  const paginationResetKey = `${searchQuery.trim()}|${statusFilter}|${priorityFilter}|${overdueOnly}|${researcherFilter}`;
  const {
    page,
    pageSize,
    totalItems,
    paginatedItems: paginatedCases,
    setPage,
    setPageSize,
  } = usePagination(filteredCases, {
    resetKey: paginationResetKey,
    scrollTargetRef: listTopRef,
  });

  const handleOpenReviewModal = (
    c: BeneficiaryCase,
    initialAction: 'none' | 'approve' | 'return' | 'reject' = 'none'
  ) => {
    setReviewApprovalModalCase(c);
    setReviewModalInitialAction(initialAction);
  };

  return (
    <>
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={sectionTransition}
        className="space-y-5"
      >
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">سجل الحالات</h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              بيانات الأسر المسجلة وملفاتها الميدانية · إجمالي {formatFamiliesCount(cases.length)}
              {hasActiveFilters && (
                <span className="text-[#005756] font-semibold">
                  {' '}
                  · عرض {filteredCases.length} من أصل {cases.length}
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openFieldSurvey()}
              className="w-full justify-center sm:w-auto sm:justify-start inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 shadow-none text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FilePlus2 size={15} className="text-slate-400" />
              <span>بدء بحث حالة</span>
            </button>
          </div>
        </div>

        <CasesPendingReviewBanner
          pendingReviewCount={pendingReviewCount}
          isFilteredToPendingReview={statusFilter === 'pending_review'}
          onToggleFilter={() =>
            setStatusFilter((prev) =>
              prev === 'pending_review' ? 'all' : 'pending_review'
            )
          }
        />

        <CasesFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          statusCounts={statusCounts}
          priorityFilter={priorityFilter}
          onPriorityFilterChange={setPriorityFilter}
          priorityCounts={priorityCounts}
          researcherFilter={researcherFilter}
          onResearcherFilterChange={setResearcherFilter}
          researcherCounts={researcherCounts}
          researchers={researchers}
          overdueOnly={overdueOnly}
          onOverdueOnlyChange={setOverdueOnly}
          updateIntervalDays={updateIntervalDays}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={() => {
            setSearchQuery('');
            setStatusFilter('all');
            setPriorityFilter('all');
            setOverdueOnly(false);
            setResearcherFilter('all');
          }}
        />

        <div
          ref={listTopRef}
          className="scroll-mt-4 space-y-3 md:space-y-0 md:bg-white md:rounded-xl md:border md:border-slate-200/80 md:shadow-none md:overflow-hidden"
        >
          <CasesMobileList
            cases={paginatedCases}
            totalCasesCount={cases.length}
            hasActiveFilters={hasActiveFilters}
            canManageCases={permissions.canManageCases}
            onSelectCase={setSelectedCaseId}
            onOpenReviewModal={handleOpenReviewModal}
            onOpenFieldSurvey={(id) => openFieldSurvey(id)}
            onCreateNewCase={onOpenNewCase ?? (() => openFieldSurvey())}
          />
          <CasesDesktopTable
            cases={paginatedCases}
            totalCasesCount={cases.length}
            hasActiveFilters={hasActiveFilters}
            canViewBeneficiaryPII={permissions.canViewBeneficiaryPII}
            canManageCases={permissions.canManageCases}
            onSelectCase={setSelectedCaseId}
            onEditCase={setEditingCase}
            onOpenReviewModal={handleOpenReviewModal}
            onOpenFieldSurvey={(id) => openFieldSurvey(id)}
            onCreateNewCase={onOpenNewCase ?? (() => openFieldSurvey())}
          />
          <DataPagination
            page={page}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            variant="standalone"
            className="md:hidden"
          />
          <DataPagination
            page={page}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            variant="attached"
            className="hidden md:block"
          />
        </div>
      </motion.div>

      {reviewApprovalModalCase && (
        <CaseReviewApprovalModal
          key={`${reviewApprovalModalCase.id}-${reviewModalInitialAction}`}
          caseItem={
            cases.find((c) => c.id === reviewApprovalModalCase.id) || reviewApprovalModalCase
          }
          isOpen={reviewApprovalModalCase !== null}
          initialAction={reviewModalInitialAction}
          onSuccess={() => {
            setReviewApprovalModalCase(null);
            setReviewModalInitialAction('none');
          }}
          onClose={() => {
            setReviewApprovalModalCase(null);
            setReviewModalInitialAction('none');
          }}
        />
      )}
    </>
  );
}
