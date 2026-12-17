'use client';

import React, { useMemo } from 'react';
import { Users, ChevronLeft, Plus } from 'lucide-react';
import type { BeneficiaryCase, MonthlyAllocation } from '@/types';
import { normalizeCaseStatus } from '@/lib/case-status';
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
  const { eligibleCasesList, nonEligibleCases, needsUpdateCasesCount, awaitingReviewCasesCount } =
    useMemo(() => {
      const ready: BeneficiaryCase[] = [];
      const notReady: BeneficiaryCase[] = [];
      let needsUpdate = 0;
      let awaitingReview = 0;

      for (const c of cases) {
        const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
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
  const safeTotalCases = totalCases || 1;
  const approvedPercent = Math.round((approvedCasesCount / safeTotalCases) * 100);
  const needsUpdatePercent = (needsUpdateCasesCount / safeTotalCases) * 100;
  const underReviewPercent = (underInvestigationCases / safeTotalCases) * 100;
  const closedPercent = (closedCases / safeTotalCases) * 100;

  return (
    <>
      <div className="p-5 bg-white rounded-xl border border-slate-200/80 shadow-none space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-slate-50 text-slate-400 border border-slate-200/80 shrink-0">
              <Users className="w-4 h-4 text-slate-400 shrink-0" />
            </span>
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
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={onOpenNewCase}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus size={14} />
              <span>إضافة حالة</span>
            </button>
            <button
              type="button"
              onClick={onOpenModal}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-[#005756] bg-white hover:bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>عرض التفاصيل</span>
              <ChevronLeft size={14} />
            </button>
          </div>
        </div>

        {/* 5 Independent Calm Surface-Tint Pipeline Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-slate-100/75 hover:bg-slate-100 transition-colors">
            <span className="text-[11px] text-slate-500 block">كل الأسر المسجلة</span>
            <span className="text-base font-bold text-slate-800 mt-0.5 block tabular-nums">
              {formatFamiliesCount(totalCases)}
            </span>
            <span className="text-[10px] text-slate-500 block mt-0.5">قاعدة البيانات</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-100/75 hover:bg-slate-100 transition-colors">
            <span className="text-[11px] text-slate-500 block">جاهزة للصرف</span>
            <span className="text-base font-bold text-slate-800 mt-0.5 block tabular-nums">
              {formatFamiliesCount(eligibleCases)}
            </span>
            <span className="text-[10px] text-slate-500 block mt-0.5 tabular-nums">
              {activeEligibleStandardCases} أساسي + {approvedExceptionCases} استثناء
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-100/75 hover:bg-slate-100 transition-colors">
            <span className="text-[11px] text-slate-500 block">مشمولة في الدورة</span>
            <span className="text-base font-bold text-slate-800 mt-0.5 block tabular-nums">
              {formatFamiliesCount(hasDashboardCycle ? fundedFamiliesCount : 0)}
            </span>
            <span className="text-[10px] text-slate-500 truncate block mt-0.5">
              {hasDashboardCycle && totalCases > 0
                ? `${dashboardCyclePeriodLabel}${!isAllocationApproved ? ' · مسودة' : ''}`
                : 'لا توجد دورة صرف حالياً'}
            </span>
            <span
              className="text-[10px] text-slate-500 block tabular-nums truncate"
              suppressHydrationWarning
            >
              {(hasDashboardCycle ? totalAllocated : 0).toLocaleString('en-US')} ج.م · تغطية{' '}
              {effectiveCoveragePercentage}%
            </span>
          </div>

          <div
            className={`p-3 rounded-xl transition-colors ${
              hasDeliveredFamilies
                ? 'bg-[#005756]/[0.05] hover:bg-[#005756]/[0.08]'
                : 'bg-slate-50/70 hover:bg-slate-100/70'
            }`}
          >
            <span
              className={`text-[11px] font-medium block ${
                hasDeliveredFamilies ? 'text-[#005756]/90' : 'text-slate-500'
              }`}
            >
              أسر استلمت الدعم
            </span>
            <span
              className={`text-base font-bold mt-0.5 block tabular-nums ${
                hasDeliveredFamilies ? 'text-[#005756]' : 'text-slate-800'
              }`}
            >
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
            <span
              className={`text-[10px] block mt-0.5 tabular-nums ${
                hasDeliveredFamilies ? 'text-[#005756]/75' : 'text-slate-500'
              }`}
            >
              {!hasDashboardCycle || totalCases === 0 || !isAllocationApproved
                ? 'بانتظار اعتماد دورة'
                : `إتمام التسليم ${deliverySummary.percent}%`}
            </span>
          </div>

          <div className="col-span-2 sm:col-span-1 p-3 rounded-xl bg-amber-50/75 hover:bg-amber-100/60 transition-colors">
            <span className="text-[11px] text-amber-900/75 font-medium block">
              غير مشمولة حالياً
            </span>
            <span className="text-base font-bold text-slate-800 mt-0.5 block tabular-nums">
              {formatFamiliesCount(nonEligibleCases.length)}
            </span>
            <button
              type="button"
              onClick={onOpenModal}
              className="text-[10px] text-amber-900/75 hover:text-amber-950 underline font-medium cursor-pointer mt-0.5"
            >
              عرض الأسباب
            </button>
          </div>
        </div>

        {/* Calm Cohesive Progress Bar (Teal + Slate shades only) */}
        <div>
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
            <div
              style={{ width: `${(approvedCasesCount / safeTotalCases) * 100}%` }}
              className="bg-[#005756] h-full transition-all"
              title={`${formatFamiliesCount(approvedCasesCount)} معتمدة (${approvedPercent}%)`}
            />
            <div
              style={{ width: `${needsUpdatePercent}%` }}
              className="bg-slate-500 h-full transition-all"
              title={`${formatFamiliesCount(needsUpdateCasesCount)} تحديث البيانات`}
            />
            <div
              style={{ width: `${underReviewPercent}%` }}
              className="bg-slate-400 h-full transition-all"
              title={`${formatFamiliesCount(underInvestigationCases)} قيد البحث والمراجعة`}
            />
            <div
              style={{ width: `${closedPercent}%` }}
              className="bg-slate-300 h-full transition-all"
              title={`${formatFamiliesCount(closedCases)} محذوفة`}
            />
          </div>

          {/* Calm Interactive Legend Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2.5 text-xs">
            <button
              type="button"
              onClick={onOpenModal}
              className="w-full p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center justify-between gap-1.5 text-right hover:border-slate-300 hover:bg-slate-50/70 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#005756] shrink-0" />
                <span className="font-semibold text-slate-800 text-[11px] truncate">معتمدة</span>
              </div>
              <span className="font-bold text-slate-900 text-xs tabular-nums shrink-0">
                {formatFamiliesCount(approvedCasesCount)} ({approvedPercent}%)
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenModal}
              className="w-full p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center justify-between gap-1.5 text-right hover:border-slate-300 hover:bg-slate-50/70 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-500 shrink-0" />
                <span className="font-semibold text-slate-700 text-[11px] truncate">
                  تحديث البيانات
                </span>
              </div>
              <span className="font-bold text-slate-800 text-xs tabular-nums shrink-0">
                {formatFamiliesCount(needsUpdateCasesCount)}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenModal}
              className="w-full p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center justify-between gap-1.5 text-right hover:border-slate-300 hover:bg-slate-50/70 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-400 shrink-0" />
                <span className="font-semibold text-slate-700 text-[11px] truncate">
                  قيد البحث والمراجعة
                </span>
              </div>
              <span className="font-bold text-slate-800 text-xs tabular-nums shrink-0">
                {formatFamiliesCount(underInvestigationCases)}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenModal}
              className="w-full p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center justify-between gap-1.5 text-right hover:border-slate-300 hover:bg-slate-50/70 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 shrink-0" />
                <span className="font-semibold text-slate-700 text-[11px] truncate">محذوفة</span>
              </div>
              <span className="font-bold text-slate-800 text-xs tabular-nums shrink-0">
                {formatFamiliesCount(closedCases)}
              </span>
            </button>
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
