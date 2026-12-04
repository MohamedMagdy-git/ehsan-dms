'use client';

import React, { useState, useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  CheckCircle2,
  Search,
  ArrowRight,
  LayoutGrid,
  List,
} from 'lucide-react';
import { useApp } from '@/context/app-context';
import type { BeneficiaryCase } from '@/types';
import {
  calculateFieldSurveyCompleteness,
  getCoreDocumentsStats,
} from '@/lib/survey-completeness';
import {
  UNIFIED_PRIORITY_FILTER_OPTIONS,
  matchesPriorityFilter,
} from '@/services/scoring-engine';
import { CustomSelect } from '@/components/ui/custom-select';
import { normalizeCaseStatus } from '@/lib/case-status';
import { CaseReviewApprovalModal } from './case-review-approval-modal';
import { ReviewStatsStrip } from './review/review-stats-strip';
import { ReviewCardsList } from './review/review-cards-list';
import { ReviewTable } from './review/review-table';

function formatArabicCases(count: number): string {
  if (count === 0) return 'لا توجد حالات';
  if (count === 1) return 'حالة واحدة';
  if (count === 2) return 'حالتان';
  if (count >= 3 && count <= 10) return `${count} حالات`;
  return `${count} حالة`;
}

export function CaseReviewApprovalView() {
  const { cases, setActiveSection } = useApp();
  const prefersReducedMotion = useReducedMotion();
  const sectionTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: 'easeOut' as const };

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPriority, setSelectedPriority] = useState<string>('all');
  const [selectedResearcher, setSelectedResearcher] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('table');
  const [auditCase, setAuditCase] = useState<BeneficiaryCase | null>(null);
  const [auditInitialAction, setAuditInitialAction] = useState<'none' | 'return' | 'approve'>('none');

  const pendingCases = useMemo(() => {
    return cases.filter((c) => {
      const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
      return canonical === 'pending_review' || canonical === 'needs_revision';
    });
  }, [cases]);

  const researchersList = useMemo(
    () => Array.from(new Set(pendingCases.map((c) => c.assignedResearcher))).filter(Boolean),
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

  const pendingCount = pendingCases.filter(
    (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'pending_review'
  ).length;
  const needsRevisionCount = pendingCases.filter(
    (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'needs_revision'
  ).length;
  const readyForApprovalCount = useMemo(
    () =>
      pendingCases.filter(
        (c) =>
          normalizeCaseStatus(c.status, c.isVisitOverdue) !== 'needs_revision' &&
          calculateFieldSurveyCompleteness(c).missingCount === 0
      ).length,
    [pendingCases]
  );
  const totalPendingGap = pendingCases.reduce(
    (sum, c) => sum + (c.financials?.netFinancialGap || 0),
    0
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

  const handleInspect = (c: BeneficiaryCase, action: 'none' | 'return' | 'approve') => {
    setAuditCase(c);
    setAuditInitialAction(action);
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
          <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 tabular-nums">
            <span className="font-semibold text-slate-800">ملخص المراجعة</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span>{formatArabicCases(pendingCount)} قيد المراجعة</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className={needsRevisionCount > 0 ? 'font-semibold text-amber-700' : ''}>
              استكمال البيانات: {needsRevisionCount}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setActiveSection('cases')}
            className="px-3.5 py-2 min-h-[40px] bg-white border border-slate-200/80 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowRight size={14} className="text-slate-400" />
            <span>رجوع لسجل الحالات</span>
          </button>
        </div>

        <ReviewStatsStrip
          pendingCount={pendingCount}
          readyForApprovalCount={readyForApprovalCount}
          needsRevisionCount={needsRevisionCount}
          totalPendingGap={totalPendingGap}
          averagePendingGap={averagePendingGap}
          attachmentCompletionRate={attachmentCompletionRate}
          overallSurveyCompleteness={overallSurveyCompleteness}
        />

        {/* Filter and Search Bar */}
        <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 shadow-none flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="relative">
              <Search
                size={16}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث بالاسم، الكود، أو الباحث..."
                className="w-full h-10 pr-9 pl-3 py-2 text-xs font-medium bg-slate-50/70 border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:border-[var(--brand-primary)] focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-[var(--brand-primary)] transition"
              />
            </div>

            <CustomSelect
              value={selectedPriority}
              onChange={setSelectedPriority}
              options={UNIFIED_PRIORITY_FILTER_OPTIONS}
              ariaLabel="تصفية حسب الأولوية"
              triggerClassName="h-10 text-xs font-medium bg-slate-50/70 rounded-lg"
            />

            <CustomSelect
              value={selectedResearcher}
              onChange={setSelectedResearcher}
              options={[
                { value: 'all', label: 'كل الباحثين' },
                ...researchersList.map((res) => ({ value: res, label: res })),
              ]}
              ariaLabel="تصفية حسب الباحث"
              triggerClassName="h-10 text-xs font-medium bg-slate-50/70 rounded-lg"
            />
          </div>

          <div className="hidden lg:flex items-center justify-end gap-1 shrink-0">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'table'
                    ? 'bg-white text-[var(--brand-primary)] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List size={14} />
                <span>عرض الجدول</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'cards'
                    ? 'bg-white text-[var(--brand-primary)] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid size={14} />
                <span>عرض الكروت</span>
              </button>
            </div>
          </div>
        </div>

        {filteredCases.length === 0 ? (
          <div className="p-10 text-center bg-white rounded-xl border border-slate-200/80 shadow-none space-y-2.5">
            <CheckCircle2 size={28} className="mx-auto text-slate-400" />
            <h3 className="text-sm font-semibold text-slate-800">
              لا توجد أبحاث بانتظار المراجعة حالياً
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              تمت مراجعة جميع الملفات المتاحة، أو لا توجد نتائج مطابقة للتصفية الحالية.
            </p>
          </div>
        ) : (
          <>
            <ReviewCardsList
              cases={filteredCases}
              hiddenOnDesktop={viewMode === 'table'}
              onInspect={handleInspect}
            />
            {viewMode === 'table' && (
              <ReviewTable cases={filteredCases} onInspect={handleInspect} />
            )}
          </>
        )}
      </motion.div>

      {auditCase && (
        <CaseReviewApprovalModal
          key={`${auditCase.id}-${auditInitialAction}`}
          caseItem={cases.find((c) => c.id === auditCase.id) || auditCase}
          isOpen={auditCase !== null}
          initialAction={auditInitialAction}
          onSuccess={() => {
            setAuditCase(null);
            setAuditInitialAction('none');
          }}
          onClose={() => {
            setAuditCase(null);
            setAuditInitialAction('none');
          }}
        />
      )}
    </>
  );
}
