'use client';

import React, { useMemo } from 'react';
import { ChevronLeft, Plus } from 'lucide-react';
import type { BeneficiaryCase, MonthlyAllocation } from '@/types';
import {
  CASE_STATUS_META,
  normalizeCaseStatus,
  type CanonicalCaseStatus,
} from '@/lib/case-status';
import { buildCycleCustodyDeliveryItem } from '@/lib/delivery-proof-helpers';
import { InfoTooltip } from '@/components/common/info-tooltip';
import { FamiliesStatusModal } from '@/components/dashboard/families-status-modal';

export function formatFamiliesCount(count: number, zeroLabel = '0 أسرة'): string {
  const safeCount = Math.max(0, Math.round(count));
  if (safeCount === 0) return zeroLabel;
  if (safeCount === 1) return 'أسرة واحدة';
  if (safeCount === 2) return 'أسرتان';
  if (safeCount >= 3 && safeCount <= 10) return `${safeCount} أسر`;
  return `${safeCount} أسرة`;
}

export interface FamiliesPipelineCardProps {
  cases: BeneficiaryCase[];
  dashboardCycle?: MonthlyAllocation;
  deliveredCustodyIds: string[];
  deliveredDates: Record<string, string>;
  getDeliveredDate: (
    caseId: string,
    period?: string,
    custodyItemId?: string
  ) => string | undefined;
  totalCases: number;
  eligibleCases: number;
  activeEligibleStandardCases: number;
  approvedExceptionCases: number;
  underInvestigationCases: number;
  closedCases: number;
  fundedFamiliesCount: number;
  totalAllocated: number;
  coveragePercentage: number;
  isAllocationApproved: boolean;
  dashboardCycleTitle: string;
  dashboardCyclePeriodLabel: string;
  isModalOpen: boolean;
  onOpenModal: () => void;
  onCloseModal: () => void;
  onOpenNewCase: () => void;
  onSelectCase: (caseId: string) => void;
  onOpenAwaitingApprovalCases: () => void;
  onOpenAllCases: () => void;
}

export function FamiliesPipelineCard({
  cases,
  dashboardCycle,
  deliveredCustodyIds,
  deliveredDates,
  getDeliveredDate,
  totalCases,
  eligibleCases,
  activeEligibleStandardCases,
  approvedExceptionCases,
  underInvestigationCases,
  closedCases,
  fundedFamiliesCount,
  totalAllocated,
  coveragePercentage,
  isAllocationApproved,
  dashboardCycleTitle,
  dashboardCyclePeriodLabel,
  isModalOpen,
  onOpenModal,
  onCloseModal,
  onOpenNewCase,
  onSelectCase,
  onOpenAwaitingApprovalCases,
  onOpenAllCases,
}: FamiliesPipelineCardProps) {
  const {
    eligibleCasesList,
    nonEligibleCases,
    needsUpdateCasesCount,
    awaitingReviewCasesCount,
    canonicalStatusCounts,
    activeCasesCount,
  } = useMemo(() => {
    const ready: BeneficiaryCase[] = [];
    const notReady: BeneficiaryCase[] = [];
    let needsUpdate = 0;
    let awaitingReview = 0;
    const statusCounts: Record<CanonicalCaseStatus, number> = {
      approved: 0,
      needs_update: 0,
      pending_review: 0,
      needs_revision: 0,
      draft: 0,
      deleted: 0,
    };

    for (const c of cases) {
      const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
      statusCounts[canonical] += 1;
      if (canonical === 'deleted') continue;

      if (canonical === 'approved') {
        ready.push(c);
      } else {
        notReady.push(c);
        if (canonical === 'needs_update') needsUpdate += 1;
        if (canonical === 'pending_review' || canonical === 'needs_revision') {
          awaitingReview += 1;
        }
      }
    }

    return {
      eligibleCasesList: ready,
      nonEligibleCases: notReady,
      needsUpdateCasesCount: needsUpdate,
      awaitingReviewCasesCount: awaitingReview,
      canonicalStatusCounts: statusCounts,
      activeCasesCount: ready.length + notReady.length,
    };
  }, [cases]);

  const deliverySummary = useMemo(() => {
    if (!dashboardCycle) {
      return { deliveredCount: 0, totalCount: 0, percent: 0 };
    }
    const caseById = new Map(cases.map((c) => [c.id, c]));
    const deliveredIdSet = new Set(deliveredCustodyIds);
    const fundedItems = dashboardCycle.items.filter(
      (item) => !item.isExcluded && Math.max(0, Number(item.approvedAmount) || 0) > 0
    );

    let deliveredCount = 0;
    for (const item of fundedItems) {
      const custodyId = `cycle-${dashboardCycle.id}-${item.id}`;
      const periodKey = `${dashboardCycle.period}::${item.caseId}`;
      const resolvedDate =
        getDeliveredDate(item.caseId, dashboardCycle.period, custodyId) || item.deliveredDate;
      const isDelivered = Boolean(
        deliveredIdSet.has(custodyId) ||
          deliveredDates[custodyId] ||
          deliveredDates[periodKey] ||
          resolvedDate
      );
      const custodyItem = buildCycleCustodyDeliveryItem({
        allocation: dashboardCycle,
        item,
        caseObj: caseById.get(item.caseId),
        isDelivered,
        deliveredDate: resolvedDate,
      });
      if (custodyItem.status === 'delivered') {
        deliveredCount += 1;
      }
    }

    const totalCount = fundedItems.length;
    const percent = totalCount > 0 ? Math.round((deliveredCount / totalCount) * 100) : 0;
    return { deliveredCount, totalCount, percent };
  }, [dashboardCycle, cases, deliveredCustodyIds, deliveredDates, getDeliveredDate]);

  const hasDashboardCycle = Boolean(dashboardCycle);
  const hasDeliveredFamilies =
    hasDashboardCycle && totalCases > 0 && isAllocationApproved && deliverySummary.deliveredCount > 0;
  const effectiveCoveragePercentage =
    hasDashboardCycle && totalCases > 0 ? coveragePercentage : 0;

  const approvedCasesCount = eligibleCasesList.length;
  const totalStatusCases = activeCasesCount || 1;
  const statusDistribution: Array<{
    id: CanonicalCaseStatus;
    label: string;
    count: number;
    percent: number;
    exactPercent: number;
    barClassName: string;
    dotClassName: string;
    badgeHoverBgClassName: string;
    badgeHoverTextClassName: string;
  }> = [
    {
      id: 'approved',
      label: CASE_STATUS_META.approved.label,
      count: canonicalStatusCounts.approved,
      percent: Math.round((canonicalStatusCounts.approved / totalStatusCases) * 100),
      exactPercent: (canonicalStatusCounts.approved / totalStatusCases) * 100,
      barClassName: 'bg-[#005756]',
      dotClassName: 'bg-[#005756]',
      badgeHoverBgClassName: 'group-hover:bg-[var(--brand-tint)]',
      badgeHoverTextClassName: 'group-hover:text-[var(--brand-primary)]',
    },
    {
      id: 'needs_update',
      label: CASE_STATUS_META.needs_update.label,
      count: canonicalStatusCounts.needs_update,
      percent: Math.round((canonicalStatusCounts.needs_update / totalStatusCases) * 100),
      exactPercent: (canonicalStatusCounts.needs_update / totalStatusCases) * 100,
      barClassName: 'bg-amber-500',
      dotClassName: 'bg-amber-500',
      badgeHoverBgClassName: 'group-hover:bg-amber-50',
      badgeHoverTextClassName: 'group-hover:text-amber-700',
    },
    {
      id: 'pending_review',
      label: CASE_STATUS_META.pending_review.label,
      count: canonicalStatusCounts.pending_review,
      percent: Math.round((canonicalStatusCounts.pending_review / totalStatusCases) * 100),
      exactPercent: (canonicalStatusCounts.pending_review / totalStatusCases) * 100,
      barClassName: 'bg-slate-500',
      dotClassName: 'bg-slate-500',
      badgeHoverBgClassName: 'group-hover:bg-slate-100',
      badgeHoverTextClassName: 'group-hover:text-slate-700',
    },
    {
      id: 'needs_revision',
      label: CASE_STATUS_META.needs_revision.label,
      count: canonicalStatusCounts.needs_revision,
      percent: Math.round((canonicalStatusCounts.needs_revision / totalStatusCases) * 100),
      exactPercent: (canonicalStatusCounts.needs_revision / totalStatusCases) * 100,
      barClassName: 'bg-amber-300',
      dotClassName: 'bg-amber-300',
      badgeHoverBgClassName: 'group-hover:bg-amber-50',
      badgeHoverTextClassName: 'group-hover:text-amber-700',
    },
    {
      id: 'draft',
      label: CASE_STATUS_META.draft.label,
      count: canonicalStatusCounts.draft,
      percent: Math.round((canonicalStatusCounts.draft / totalStatusCases) * 100),
      exactPercent: (canonicalStatusCounts.draft / totalStatusCases) * 100,
      barClassName: 'bg-slate-300',
      dotClassName: 'bg-slate-300',
      badgeHoverBgClassName: 'group-hover:bg-slate-100',
      badgeHoverTextClassName: 'group-hover:text-slate-500',
    },
  ];

  return (
    <>
      <div className="p-5 sm:p-6 bg-white rounded-xl border border-slate-200/80 shadow-none space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                موقف الأسر هذا الشهر (إجمالي {formatFamiliesCount(totalCases)})
              </h3>
              <InfoTooltip
                title="توزيع الأسر المسجلة"
                badge={hasDashboardCycle ? dashboardCyclePeriodLabel : 'لا توجد دورة صرف حالياً'}
                badgeColor="slate"
                icon="help"
                iconSize={13}
                content={
                  <div className="space-y-1.5 text-xs">
                    <p>
                      ملخص حالة الأسر المسجلة ({formatFamiliesCount(totalCases)}) بعد المراجعة
                      الميدانية:
                    </p>
                    <div className="pt-1 border-t border-slate-800 space-y-1 text-[11px]">
                      <div>
                        • <strong>{formatFamiliesCount(approvedCasesCount)} معتمدة:</strong>{' '}
                        مستوفية للبحث وجاهزة للصرف.
                      </div>
                      <div>
                        •{' '}
                        <strong>
                          {formatFamiliesCount(needsUpdateCasesCount)} تحديث البيانات:
                        </strong>{' '}
                        موقوفة لحين إتمام زيارة التحديث الدوري.
                      </div>
                      <div>
                        •{' '}
                        <strong>
                          {formatFamiliesCount(underInvestigationCases)} قيد البحث والمراجعة:
                        </strong>{' '}
                        مسودة أو قيد المراجعة أو استكمال البيانات.
                      </div>
                      <div>
                        • <strong>{formatFamiliesCount(closedCases)} محذوفة:</strong> ملفات
                        محذوفة محفوظة للأرشفة والتدقيق.
                      </div>
                    </div>
                  </div>
                }
              />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              متابعة وضع كل أسرة من التسجيل حتى تسليم المساعدة
            </p>
          </div>

          <div className="flex items-center gap-3.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={onOpenNewCase}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus size={14} aria-hidden="true" />
              <span>إضافة حالة</span>
            </button>
            <button
              type="button"
              onClick={onOpenModal}
              className="inline-flex items-center gap-1 text-xs text-[#005756] font-semibold hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>عرض التفاصيل</span>
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 5-Stage Minimalist Pipeline Strip with hairline vertical dividers on desktop */}
        <div className="pt-5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-5 lg:gap-0 lg:[&>*:not(:first-child)]:border-s lg:[&>*:not(:first-child)]:border-slate-200/70">
          <div className="flex flex-col justify-start gap-1.5 lg:pe-5">
            <span className="text-xs font-medium text-slate-500">كل الأسر المسجلة</span>
            <span className="text-xl font-bold text-slate-900 tracking-tight tabular-nums leading-tight">
              {formatFamiliesCount(totalCases)}
            </span>
            <span className="text-[11px] text-slate-400">قاعدة البيانات</span>
          </div>

          <div className="flex flex-col justify-start gap-1.5 lg:px-5">
            <span className="text-xs font-medium text-slate-500">جاهزة للصرف</span>
            <span className="text-xl font-bold text-slate-900 tracking-tight tabular-nums leading-tight">
              {formatFamiliesCount(eligibleCases)}
            </span>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {activeEligibleStandardCases} أساسي + {approvedExceptionCases} استثناء
            </span>
          </div>

          <div className="flex flex-col justify-start gap-1.5 lg:px-5">
            <span className="text-xs font-medium text-slate-500">مشمولة في الدورة</span>
            <span className="text-xl font-bold text-slate-900 tracking-tight tabular-nums leading-tight">
              {formatFamiliesCount(hasDashboardCycle ? fundedFamiliesCount : 0)}
            </span>
            <div className="space-y-0.5 min-w-0">
              <span className="text-[11px] text-slate-400 truncate block">
                {hasDashboardCycle && totalCases > 0
                  ? `${dashboardCyclePeriodLabel}${!isAllocationApproved ? ' · مسودة' : ''}`
                  : 'لا توجد دورة صرف حالياً'}
              </span>
              <span
                className="text-[11px] text-slate-500 block tabular-nums truncate"
                suppressHydrationWarning
              >
                {(hasDashboardCycle ? totalAllocated : 0).toLocaleString('en-US')} ج.م · تغطية{' '}
                {effectiveCoveragePercentage}%
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-start gap-1.5 lg:px-5">
            <span className="text-xs font-medium text-slate-500">أسر استلمت الدعم</span>
            <span className="text-xl font-bold text-[#005756] tracking-tight tabular-nums leading-tight">
              {hasDeliveredFamilies ? (
                <>
                  <span dir="ltr" className="inline-block tabular-nums">
                    {deliverySummary.deliveredCount}
                  </span>{' '}
                  من{' '}
                  <span dir="ltr" className="inline-block tabular-nums">
                    {deliverySummary.totalCount}
                  </span>
                </>
              ) : (
                '0 أسرة'
              )}
            </span>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {!hasDashboardCycle || totalCases === 0 || !isAllocationApproved
                ? 'بانتظار اعتماد دورة'
                : `إتمام التسليم ${deliverySummary.percent}%`}
            </span>
          </div>

          <div className="col-span-2 sm:col-span-1 flex flex-col justify-start gap-1.5 pt-4 border-t border-slate-100 sm:pt-0 sm:border-t-0 lg:ps-5">
            <span className="text-xs font-medium text-amber-700">غير جاهزة للصرف</span>
            <span className="text-xl font-bold text-slate-900 tracking-tight tabular-nums leading-tight">
              {formatFamiliesCount(nonEligibleCases.length)}
            </span>
            <button
              type="button"
              onClick={onOpenModal}
              className="w-fit inline-flex items-center gap-0.5 text-[11px] text-amber-700 hover:text-amber-800 hover:underline font-medium cursor-pointer transition-colors"
            >
              <span>عرض الأسباب</span>
              <ChevronLeft size={12} />
            </button>
          </div>
        </div>

        {/* Case Status Distribution Sub-section (Active Canonical Statuses Only) */}
        <div className="pt-5 border-t border-slate-100 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-semibold text-slate-700 tracking-tight">
              توزيع حالات الملفات
            </h4>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 tabular-nums">
              <span>{formatFamiliesCount(activeCasesCount)}</span>
              {canonicalStatusCounts.deleted > 0 && (
                <>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="text-slate-400">
                    {formatFamiliesCount(canonicalStatusCounts.deleted)} محذوفة بالأرشيف
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
            {statusDistribution
              .filter((item) => item.count > 0)
              .map((item) => (
                <div
                  key={item.id}
                  style={{ width: `${item.exactPercent}%` }}
                  className={`${item.barClassName} h-full border-s-2 border-white first:border-s-0 first:rounded-s-full last:rounded-e-full transition-all`}
                  title={`${item.label}: ${formatFamiliesCount(item.count)} (${item.percent}%)`}
                />
              ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-3">
            {statusDistribution.map((item) => {
              const isActive = item.count > 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={onOpenModal}
                  className="group flex flex-col gap-0.5 border-0 bg-transparent p-0 text-right cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 rounded-md"
                >
                  <div className="relative h-6 flex items-center min-w-0">
                    <span className="relative inline-flex items-center h-6 max-w-full ps-4 pe-2.5">
                      <span
                        className={`absolute top-1/2 -translate-y-1/2 start-0 h-2 w-2 rounded-full pointer-events-none ${item.dotClassName} ${
                          isActive
                            ? `transition-all duration-[230ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none group-hover:start-1.5 group-hover:w-[calc(100%-6px)] group-hover:h-6 ${item.badgeHoverBgClassName}`
                            : 'opacity-35'
                        }`}
                        aria-hidden="true"
                      />
                      <span
                        className={`relative z-10 text-xs truncate transition-colors duration-[230ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                          isActive
                            ? `font-medium text-slate-600 ${item.badgeHoverTextClassName}`
                            : 'font-normal text-slate-400 group-hover:text-slate-600'
                        }`}
                      >
                        {item.label}
                      </span>
                    </span>
                  </div>
                  <div className="ps-4 flex items-baseline gap-1.5 tabular-nums">
                    <span
                      className={
                        isActive
                          ? 'text-sm font-bold text-slate-900'
                          : 'text-sm font-medium text-slate-400'
                      }
                    >
                      {formatFamiliesCount(item.count)}
                    </span>
                    <span
                      className={`text-xs font-normal ${
                        isActive ? 'text-slate-400' : 'text-slate-300'
                      }`}
                    >
                      ({item.percent}%)
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <FamiliesStatusModal
        isOpen={isModalOpen}
        onClose={onCloseModal}
        totalCases={totalCases}
        eligibleCases={eligibleCases}
        activeEligibleStandardCases={activeEligibleStandardCases}
        approvedExceptionCases={approvedExceptionCases}
        fundedFamiliesCount={fundedFamiliesCount}
        totalAllocated={totalAllocated}
        isAllocationApproved={isAllocationApproved}
        hasDashboardCycle={hasDashboardCycle}
        dashboardCycleTitle={dashboardCycleTitle}
        eligibleCasesList={eligibleCasesList}
        nonEligibleCases={nonEligibleCases}
        awaitingReviewCasesCount={awaitingReviewCasesCount}
        formatFamiliesCount={formatFamiliesCount}
        onSelectCase={onSelectCase}
        onOpenAwaitingApprovalCases={onOpenAwaitingApprovalCases}
        onOpenAllCases={onOpenAllCases}
      />
    </>
  );
}
