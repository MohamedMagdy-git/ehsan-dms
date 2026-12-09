'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { FilePlus2 } from 'lucide-react';
import { useApp } from '@/context/app-context';
import type { BeneficiaryCase } from '@/types';
import { CaseReviewApprovalModal } from '@/components/cases/case-review-approval-modal';
import { normalizeCaseStatus } from '@/lib/case-status';
import { getDataUpdateIntervalDays, matchesPriorityFilter } from '@/services/scoring-engine';
import { CasesDesktopTable } from './cases-desktop-table';
import { CasesFilterBar } from './cases-filter-bar';
import { CasesMobileList } from './cases-mobile-list';
import { CasesPendingReviewBanner } from './cases-pending-review-banner';

export function CasesView({ onOpenNewCase: _onOpenNewCase }: { onOpenNewCase?: () => void }) {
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

  const { pendingReviewCount, pendingOnlyCount, revisionCount } = useMemo(() => {
    let pendingOnly = 0;
    let revision = 0;
    for (const c of cases) {
      const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
      if (canonical === 'pending_review') pendingOnly += 1;
      else if (canonical === 'needs_revision') revision += 1;
    }
    return {
      pendingReviewCount: pendingOnly + revision,
      pendingOnlyCount: pendingOnly,
      revisionCount: revision,
    };
  }, [cases]);

  const researchers = useMemo(
    () => Array.from(new Set(cases.map((c) => c.assignedResearcher))).filter(Boolean),
    [cases]
  );

  const filteredCases = useMemo(() => {
    return cases.filter((c) => {
      const canonicalStatus = normalizeCaseStatus(c.status, c.isVisitOverdue);
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        q === '' ||
        (c.primaryName && c.primaryName.toLowerCase().includes(q)) ||
        (c.secondaryName && c.secondaryName.toLowerCase().includes(q)) ||
        c.fullName.toLowerCase().includes(q) ||
        c.nationalId.includes(searchQuery.trim()) ||
        c.code.toLowerCase().includes(q) ||
        c.district.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'awaiting_approval'
          ? canonicalStatus === 'pending_review' || canonicalStatus === 'needs_revision'
          : canonicalStatus === statusFilter);
      const matchesPriority = matchesPriorityFilter(c, priorityFilter);
      const matchesOverdue =
        !overdueOnly || canonicalStatus === 'needs_update' || Boolean(c.isVisitOverdue);
      const matchesResearcher =
        researcherFilter === 'all' || c.assignedResearcher === researcherFilter;

      return (
        matchesSearch && matchesStatus && matchesPriority && matchesOverdue && matchesResearcher
      );
    });
  }, [cases, searchQuery, statusFilter, priorityFilter, overdueOnly, researcherFilter]);

  const hasActiveFilters =
    Boolean(searchQuery) ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    overdueOnly ||
    researcherFilter !== 'all';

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
              بيانات الأسر المسجلة وملفاتها الميدانية · إجمالي {cases.length} أسرة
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
          pendingOnlyCount={pendingOnlyCount}
          revisionCount={revisionCount}
          isFilteredToAwaiting={statusFilter === 'awaiting_approval'}
          onToggleFilter={() =>
            setStatusFilter((prev) =>
              prev === 'awaiting_approval' ? 'all' : 'awaiting_approval'
            )
          }
        />

        <CasesFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          priorityFilter={priorityFilter}
          onPriorityFilterChange={setPriorityFilter}
          researcherFilter={researcherFilter}
          onResearcherFilterChange={setResearcherFilter}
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

        <div className="bg-white rounded-xl border border-slate-200/80 shadow-none overflow-hidden">
          <CasesMobileList
            cases={filteredCases}
            canManageCases={permissions.canManageCases}
            onSelectCase={setSelectedCaseId}
            onOpenReviewModal={handleOpenReviewModal}
            onOpenFieldSurvey={(id) => openFieldSurvey(id)}
          />
          <CasesDesktopTable
            cases={filteredCases}
            canViewBeneficiaryPII={permissions.canViewBeneficiaryPII}
            canManageCases={permissions.canManageCases}
            onSelectCase={setSelectedCaseId}
            onEditCase={setEditingCase}
            onOpenReviewModal={handleOpenReviewModal}
            onOpenFieldSurvey={(id) => openFieldSurvey(id)}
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
