'use client';

import React, { useMemo } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import type { BeneficiaryCase, MonthlyAllocation } from '@/types';
import type { ResearchTargetTab } from '@/context/app-context.types';
import {
  CASE_STATUS_META,
  formatCaseCountArabic,
  getNextCaseLifecycleAction,
  normalizeCaseStatus,
  type CanonicalCaseStatus,
} from '@/lib/case-status';
import { formatFamiliesCount } from '@/components/dashboard/families-pipeline-card';

interface DashboardActionCardsProps {
  cases: BeneficiaryCase[];
  dashboardCycle?: MonthlyAllocation;
  dashboardCycleTitle: string;
  dashboardCyclePeriodLabel: string;
  fundedFamiliesCount: number;
  coveragePercentage: number;
  approvedAssistanceTotal: number;
  approvedCyclesCount: number;
  approvedCyclesDisbursedTotal: number;
  netTreasuryBalance: number;
  onOpenNewCase: () => void;
  onOpenNewDonation: () => void;
  onOpenAllocation: () => void;
  onNavigateToCycleAllocation: () => void;
  onOpenQuickPrint: () => void;
  onOpenCasesByFilter: (filter: string | null) => void;
  onOpenCaseDetails: (caseId: string) => void;
  onOpenResearchTab: (tab: ResearchTargetTab) => void;
}

const CARD_CLASS =
  'p-5 sm:p-6 bg-white rounded-xl border border-slate-200/80 shadow-none flex flex-col gap-4 h-full min-w-0 overflow-hidden';

const FOOTER_CLASS =
  'mt-auto pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-xs';

const QUIET_LINK_CLASS =
  'inline-flex items-center gap-1 text-xs font-semibold text-[#005756] hover:underline cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 rounded';

const COMPACT_PRIMARY_BTN_CLASS =
  'min-h-[34px] px-3 py-1.5 rounded-lg bg-[#005756] hover:bg-[#004746] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 disabled:opacity-50 disabled:cursor-not-allowed';

const BADGE_BASE_CLASS =
  'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0';

export function DashboardActionCards({
  cases,
  dashboardCycle,
  dashboardCycleTitle,
  dashboardCyclePeriodLabel,
  fundedFamiliesCount,
  coveragePercentage,
  approvedAssistanceTotal,
  approvedCyclesCount,
  approvedCyclesDisbursedTotal,
  netTreasuryBalance,
  onOpenNewCase,
  onOpenNewDonation,
  onOpenAllocation,
  onNavigateToCycleAllocation,
  onOpenQuickPrint,
  onOpenCasesByFilter,
  onOpenCaseDetails,
  onOpenResearchTab,
}: DashboardActionCardsProps) {
  const derived = useMemo(() => {
    const statusCounts: Record<Exclude<CanonicalCaseStatus, 'deleted'>, number> = {
      approved: 0,
      pending_review: 0,
      needs_revision: 0,
      needs_update: 0,
      draft: 0,
    };

    const activeCases: BeneficiaryCase[] = [];
    const approvedExceptionCases: BeneficiaryCase[] = [];
    const postVisitIncompleteDocsCases: Array<{
      caseItem: BeneficiaryCase;
      canonical: 'pending_review' | 'approved' | 'needs_update';
    }> = [];
    const overdueVisitCases: BeneficiaryCase[] = [];

    for (const caseItem of cases) {
      const canonical = normalizeCaseStatus(caseItem.status, caseItem.isVisitOverdue);
      if (canonical === 'deleted') continue;

      activeCases.push(caseItem);
      statusCounts[canonical] += 1;

      const isPostApproval = canonical === 'approved' || canonical === 'needs_update';
      const hasApprovedException = Boolean(caseItem.vulnerability?.exceptionApproved);

      if (isPostApproval && hasApprovedException) {
        approvedExceptionCases.push(caseItem);
      }

      if (
        (canonical === 'pending_review' ||
          canonical === 'approved' ||
          canonical === 'needs_update') &&
        Boolean(caseItem.vulnerability?.incompleteDocuments) &&
        !hasApprovedException
      ) {
        postVisitIncompleteDocsCases.push({ caseItem, canonical });
      }

      if (canonical === 'needs_update') {
        overdueVisitCases.push(caseItem);
      }
    }

    const featuredExceptionCase = approvedExceptionCases[0] ?? null;
    const featuredExceptionAllocItem = featuredExceptionCase
      ? dashboardCycle?.items.find((item) => item.caseId === featuredExceptionCase.id)
      : undefined;
    const featuredExceptionAmount = featuredExceptionAllocItem
      ? featuredExceptionAllocItem.approvedAmount > 0
        ? featuredExceptionAllocItem.approvedAmount
        : featuredExceptionAllocItem.proposedAmount
      : featuredExceptionCase?.financials.estimatedAssistanceNeed ??
        featuredExceptionCase?.financials.netFinancialGap ??
        0;

    let incompleteDocsTargetStatus: 'pending_review' | 'approved' | 'needs_update' =
      'pending_review';
    if (postVisitIncompleteDocsCases.some((x) => x.canonical === 'pending_review')) {
      incompleteDocsTargetStatus = 'pending_review';
    } else if (postVisitIncompleteDocsCases.some((x) => x.canonical === 'approved')) {
      incompleteDocsTargetStatus = 'approved';
    } else if (postVisitIncompleteDocsCases.some((x) => x.canonical === 'needs_update')) {
      incompleteDocsTargetStatus = 'needs_update';
    }

    const featuredOverdueCase = overdueVisitCases[0] ?? null;
    const nextCaseAction = getNextCaseLifecycleAction(cases);

    return {
      activeCasesCount: activeCases.length,
      hasActiveCases: activeCases.length > 0,
      hasApprovedCases: statusCounts.approved > 0,
      hasApprovedOrOverdueCases:
        statusCounts.approved > 0 || statusCounts.needs_update > 0,
      statusCounts,
      approvedExceptionCasesCount: approvedExceptionCases.length,
      featuredExceptionCase,
      featuredExceptionAmount,
      postVisitIncompleteDocsCases,
      incompleteDocsTargetStatus,
      overdueVisitCases,
      featuredOverdueCase,
      nextCaseAction,
    };
  }, [cases, dashboardCycle]);

  const hasTreasuryBalance = netTreasuryBalance > 0;
  const cycleStatus = dashboardCycle?.status;
  const isCycleDraft = cycleStatus === 'draft';
  const isCycleApproved = cycleStatus === 'approved';
  const isCycleClosed = cycleStatus === 'closed';

  const stageStatus = derived.nextCaseAction.targetStatus;
  const stageActionLabel =
    stageStatus === 'draft'
      ? 'عرض المسودات'
      : stageStatus === 'pending_review'
        ? 'مراجعة الملفات'
        : stageStatus === 'needs_revision'
          ? 'عرض الاستكمالات'
          : 'عرض الحالات';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
      {/* Card 1: Disbursement Cycle (دورة الصرف) */}
      <div className={CARD_CLASS}>
        {dashboardCycle && (isCycleApproved || isCycleClosed) ? (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tracking-tight min-w-0">
                  <CheckCircle2
                    size={14}
                    className={
                      isCycleApproved
                        ? 'text-[#005756] shrink-0'
                        : 'text-slate-500 shrink-0'
                    }
                    aria-hidden="true"
                  />
                  <span className="truncate">دورة الصرف</span>
                </span>
                <div className="flex items-center gap-2 shrink-0 min-w-0">
                  <span className="text-[11px] font-medium text-slate-400 truncate max-w-[100px]">
                    {dashboardCyclePeriodLabel}
                  </span>
                  <span
                    className={`${BADGE_BASE_CLASS} ${
                      isCycleApproved
                        ? CASE_STATUS_META.approved.colorClassName
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {isCycleApproved ? CASE_STATUS_META.approved.label : 'مغلقة'}
                  </span>
                </div>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                {isCycleApproved
                  ? `${dashboardCycleTitle} معتمدة وجاهزة`
                  : `${dashboardCycleTitle} مكتملة ومغلقة`}
              </h4>
              <p
                className="text-xs text-slate-600 mt-1.5 leading-relaxed tabular-nums"
                suppressHydrationWarning
              >
                {isCycleApproved
                  ? `تم اعتماد صرف ${approvedAssistanceTotal.toLocaleString('en-US')} ج.م لـ ${formatFamiliesCount(fundedFamiliesCount)} بواسطة ${dashboardCycle.approvedBy || 'الإدارة'}.`
                  : `تم صرف وإغلاق ${approvedAssistanceTotal.toLocaleString('en-US')} ج.م لـ ${formatFamiliesCount(fundedFamiliesCount)} بواسطة ${dashboardCycle.approvedBy || 'الإدارة'}.`}
              </p>
              {approvedCyclesCount > 1 && (
                <p
                  className="text-[11px] text-slate-500 mt-1.5 tabular-nums"
                  suppressHydrationWarning
                >
                  إجمالي الدورات المعتمدة: {approvedCyclesCount} دورات بقيمة{' '}
                  {approvedCyclesDisbursedTotal.toLocaleString('en-US')} ج.م.
                </p>
              )}
            </div>

            <div className={FOOTER_CLASS}>
              <button
                type="button"
                onClick={onNavigateToCycleAllocation}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#005756] cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 rounded"
              >
                <span>توزيع الميزانية</span>
              </button>
              <button
                type="button"
                onClick={onOpenQuickPrint}
                className={COMPACT_PRIMARY_BTN_CLASS}
              >
                <Printer size={13} className="shrink-0" aria-hidden="true" />
                <span>طباعة كشف الصرف</span>
              </button>
            </div>
          </>
        ) : dashboardCycle && isCycleDraft ? (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tracking-tight min-w-0">
                  <AlertCircle size={14} className="text-amber-700 shrink-0" aria-hidden="true" />
                  <span className="truncate">دورة الصرف</span>
                </span>
                <div className="flex items-center gap-2 shrink-0 min-w-0">
                  <span className="text-[11px] font-medium text-slate-400 truncate max-w-[100px]">
                    {dashboardCyclePeriodLabel}
                  </span>
                  <span className={`${BADGE_BASE_CLASS} bg-amber-50 text-amber-700`}>
                    بانتظار الاعتماد
                  </span>
                </div>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                {`${dashboardCycleTitle} جاهزة للاعتماد`}
              </h4>
              <p
                className="text-xs text-slate-600 mt-1.5 leading-relaxed tabular-nums"
                suppressHydrationWarning
              >
                إجمالي المبلغ: {approvedAssistanceTotal.toLocaleString('en-US')} ج.م لـ{' '}
                {formatFamiliesCount(fundedFamiliesCount)} بتغطية {coveragePercentage}% للعجز.
              </p>
            </div>

            <div className={`${FOOTER_CLASS} justify-end`}>
              <button
                type="button"
                onClick={onNavigateToCycleAllocation}
                className={COMPACT_PRIMARY_BTN_CLASS}
              >
                <span>مراجعة واعتماد الكشف</span>
                <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : derived.hasApprovedCases && hasTreasuryBalance ? (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tracking-tight min-w-0">
                  <CheckCircle2 size={14} className="text-[#005756] shrink-0" aria-hidden="true" />
                  <span className="truncate">دورة الصرف</span>
                </span>
                <span className={`${BADGE_BASE_CLASS} bg-[var(--brand-tint)] text-[var(--brand-primary)]`}>
                  جاهزة للتجهيز
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                يمكنك تجهيز أول دورة صرف
              </h4>
              <p
                className="text-xs text-slate-500 mt-1.5 leading-relaxed tabular-nums"
                suppressHydrationWarning
              >
                {formatCaseCountArabic(derived.statusCounts.approved)} معتمدة مع رصيد متاح{' '}
                {netTreasuryBalance.toLocaleString('en-US')} ج.م بالخزينة.
              </p>
            </div>

            <div className={`${FOOTER_CLASS} justify-end`}>
              <button
                type="button"
                onClick={onOpenAllocation}
                className={QUIET_LINK_CLASS}
              >
                <span>تجهيز دورة الصرف</span>
                <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : derived.hasApprovedCases && !hasTreasuryBalance ? (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tracking-tight min-w-0">
                  <AlertCircle size={14} className="text-slate-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">دورة الصرف</span>
                </span>
                <span className={`${BADGE_BASE_CLASS} bg-slate-100 text-slate-600`}>
                  بانتظار تبرع
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                حالات معتمدة بدون رصيد متاح
              </h4>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed tabular-nums">
                {formatCaseCountArabic(derived.statusCounts.approved)} معتمدة، ولا يوجد رصيد
                بالخزينة حالياً لتغطية الصرف.
              </p>
            </div>

            <div className={FOOTER_CLASS}>
              <button
                type="button"
                onClick={onOpenAllocation}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#005756] cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 rounded"
              >
                <span>تجهيز مسودة</span>
              </button>
              <button
                type="button"
                onClick={onOpenNewDonation}
                className={QUIET_LINK_CLASS}
              >
                <span>إضافة تبرع</span>
                <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : derived.hasActiveCases ? (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tracking-tight min-w-0">
                  <AlertCircle size={14} className="text-slate-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">دورة الصرف</span>
                </span>
                <span className={`${BADGE_BASE_CLASS} bg-slate-100 text-slate-600`}>
                  لا توجد دورة بعد
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                بانتظار اعتماد أول حالة
              </h4>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed tabular-nums">
                {derived.nextCaseAction.description}.
              </p>
              {hasTreasuryBalance && (
                <p
                  className="text-[11px] text-slate-400 mt-1.5 tabular-nums"
                  suppressHydrationWarning
                >
                  رصيد الخزينة المتاح: {netTreasuryBalance.toLocaleString('en-US')} ج.م
                </p>
              )}
            </div>

            <div className={`${FOOTER_CLASS} justify-end`}>
              <button
                type="button"
                onClick={() => onOpenCasesByFilter(stageStatus)}
                className={QUIET_LINK_CLASS}
              >
                <span>{stageActionLabel}</span>
                <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : hasTreasuryBalance ? (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tracking-tight min-w-0">
                  <AlertCircle size={14} className="text-slate-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">دورة الصرف</span>
                </span>
                <span className={`${BADGE_BASE_CLASS} bg-[var(--brand-tint)] text-[var(--brand-primary)]`}>
                  رصيد متاح
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                الخزينة جاهزة للتوزيع
              </h4>
              <p
                className="text-xs text-slate-500 mt-1.5 leading-relaxed tabular-nums"
                suppressHydrationWarning
              >
                يتوفر {netTreasuryBalance.toLocaleString('en-US')} ج.م بالخزينة — سجّل أول
                أسرة لبدء تجهيز الدورة.
              </p>
            </div>

            <div className={`${FOOTER_CLASS} justify-end`}>
              <button
                type="button"
                onClick={onOpenNewCase}
                className={QUIET_LINK_CLASS}
              >
                <span>تسجيل حالة جديدة</span>
                <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tracking-tight min-w-0">
                  <AlertCircle size={14} className="text-slate-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">دورة الصرف</span>
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                لا توجد دورة صرف حالياً
              </h4>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                سجّل أول أسرة وتبرع لبدء تجهيز دورة الصرف.
              </p>
            </div>

            <div className={`${FOOTER_CLASS} justify-end`}>
              <button
                type="button"
                onClick={onOpenNewCase}
                className={QUIET_LINK_CLASS}
              >
                <span>تسجيل حالة جديدة</span>
                <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </div>

      {/* Card 2: Exceptions & Document Readiness (حالات الاستثناء) */}
      <div className={CARD_CLASS}>
        {derived.featuredExceptionCase ? (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tracking-tight min-w-0">
                  <ShieldAlert size={14} className="text-[#005756] shrink-0" aria-hidden="true" />
                  <span className="truncate">حالات الاستثناء</span>
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="text-[11px] tabular-nums text-slate-400"
                    dir="ltr"
                  >
                    {derived.featuredExceptionCase.code}
                  </span>
                  <span className={`${BADGE_BASE_CLASS} bg-[var(--brand-tint)] text-[var(--brand-primary)]`}>
                    استثناء معتمد
                  </span>
                </div>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight truncate">
                {derived.featuredExceptionCase.fullName} ·{' '}
                {derived.featuredExceptionCase.district}
              </h4>
              <p
                className="text-xs text-slate-600 mt-1.5 leading-relaxed tabular-nums"
                suppressHydrationWarning
              >
                {derived.featuredExceptionAmount > 0
                  ? `مخصص بقيمة ${derived.featuredExceptionAmount.toLocaleString('en-US')} ج.م — `
                  : ''}
                {derived.featuredExceptionCase.vulnerability?.exceptionReason ||
                  derived.featuredExceptionCase.notes ||
                  'تم اعتماد الاستثناء بناءً على تقرير المعاينة الميدانية.'}
              </p>
            </div>

            <div className={FOOTER_CLASS}>
              <span className="text-xs text-slate-500 font-medium tabular-nums truncate min-w-0">
                {derived.approvedExceptionCasesCount > 1
                  ? `مع ${formatCaseCountArabic(derived.approvedExceptionCasesCount - 1)} أخرى`
                  : derived.featuredExceptionCase.vulnerability?.confidenceScore
                    ? `تقدير الباحث: ${derived.featuredExceptionCase.vulnerability.confidenceScore}%`
                    : `الباحث: ${derived.featuredExceptionCase.assignedResearcher}`}
              </span>
              <button
                type="button"
                onClick={() => onOpenCaseDetails(derived.featuredExceptionCase!.id)}
                className={QUIET_LINK_CLASS}
              >
                <span>مراجعة الملف</span>
                <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : derived.postVisitIncompleteDocsCases.length > 0 ? (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tracking-tight min-w-0">
                  <AlertCircle size={14} className="text-amber-700 shrink-0" aria-hidden="true" />
                  <span className="truncate">حالات الاستثناء</span>
                </span>
                <span className={`${BADGE_BASE_CLASS} bg-amber-50 text-amber-700`}>
                  أوراق ناقصة
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                {`${formatCaseCountArabic(derived.postVisitIncompleteDocsCases.length)} بأوراق غير مكتملة`}
              </h4>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                قد تحتاج استكمال مستندات أو قرار استثناء قبل إدراجها في الصرف.
              </p>
            </div>

            <div className={`${FOOTER_CLASS} justify-end`}>
              <button
                type="button"
                onClick={() =>
                  onOpenCasesByFilter(derived.incompleteDocsTargetStatus)
                }
                className={QUIET_LINK_CLASS}
              >
                <span>مراجعة الحالات</span>
                <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : !derived.hasActiveCases ? (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tracking-tight min-w-0">
                  <ShieldAlert size={14} className="text-slate-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">حالات الاستثناء</span>
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                لا توجد حالات مسجلة بعد
              </h4>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                تظهر هنا حالات الاستثناء المعتمدة أو الملفات التي تحتاج قراراً مستندياً.
              </p>
            </div>

            <div className={`${FOOTER_CLASS} justify-end`}>
              <button
                type="button"
                onClick={() => onOpenCasesByFilter(null)}
                className={QUIET_LINK_CLASS}
              >
                <span>عرض سجل الحالات</span>
                <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : !derived.hasApprovedOrOverdueCases ? (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tracking-tight min-w-0">
                  <ShieldAlert size={14} className="text-slate-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">حالات الاستثناء</span>
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                لا توجد ملفات معتمدة بعد
              </h4>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                يُراجع الاستثناء والمستندات بعد اعتماد البحث الميداني للحالات الحالية.
              </p>
            </div>

            <div className={`${FOOTER_CLASS} justify-end`}>
              <button
                type="button"
                onClick={() => onOpenCasesByFilter('all')}
                className={QUIET_LINK_CLASS}
              >
                <span>عرض سجل الحالات</span>
                <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tracking-tight min-w-0">
                  <CheckCircle2 size={14} className="text-[#005756] shrink-0" aria-hidden="true" />
                  <span className="truncate">حالات الاستثناء</span>
                </span>
                <span className={`${BADGE_BASE_CLASS} bg-slate-100 text-slate-600`}>
                  مستوفاة
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                لا توجد حالات استثناء حالياً
              </h4>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                جميع الحالات المعتمدة مستوفية للمستندات والضوابط القياسية.
              </p>
            </div>

            <div className={`${FOOTER_CLASS} justify-end`}>
              <button
                type="button"
                onClick={() => onOpenCasesByFilter('approved')}
                className={QUIET_LINK_CLASS}
              >
                <span>عرض سجل الحالات</span>
                <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </div>

      {/* Card 3: Periodic Field Visits (الزيارات الميدانية الدورية) */}
      <div className={CARD_CLASS}>
        {derived.featuredOverdueCase ? (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 tracking-tight min-w-0">
                  <AlertTriangle size={14} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">الزيارات الميدانية الدورية</span>
                </span>
                <span
                  className={`${BADGE_BASE_CLASS} ${CASE_STATUS_META.needs_update.colorClassName}`}
                >
                  {CASE_STATUS_META.needs_update.label}
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight flex items-center gap-1.5 min-w-0">
                <span className="truncate">
                  {derived.featuredOverdueCase.fullName} ·{' '}
                  {derived.featuredOverdueCase.district}
                </span>
                <span
                  className="tabular-nums text-xs font-normal text-slate-400 shrink-0"
                  dir="ltr"
                >
                  ({derived.featuredOverdueCase.code})
                </span>
              </h4>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                {derived.featuredOverdueCase.notes ||
                  (derived.featuredOverdueCase.lastVisitDate
                    ? `آخر زيارة ميدانية مسجلة بتاريخ ${derived.featuredOverdueCase.lastVisitDate}، وتحتاج زيارة متابعة لتحديث البيانات.`
                    : 'تحتاج الحالة إلى تحديد موعد زيارة ميدانية لتحديث البيانات.')}
              </p>
            </div>

            <div className={FOOTER_CLASS}>
              <span className="text-xs font-medium text-slate-500 tabular-nums truncate min-w-0">
                {derived.overdueVisitCases.length > 1
                  ? `${formatFamiliesCount(derived.overdueVisitCases.length)} متأخرة`
                  : `الباحث: ${derived.featuredOverdueCase.assignedResearcher}`}
              </span>
              <button
                type="button"
                onClick={() => onOpenResearchTab('overdue')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:underline cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/25 rounded"
              >
                <span>متابعة التحديث الدوري</span>
                <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : derived.statusCounts.draft > 0 ? (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tracking-tight min-w-0">
                  <Clock size={14} className="text-slate-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">الزيارات الميدانية الدورية</span>
                </span>
                <span className={`${BADGE_BASE_CLASS} bg-slate-100 text-slate-600`}>
                  زيارة أولى
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                {`${formatCaseCountArabic(derived.statusCounts.draft)} بانتظار الزيارة الأولى`}
              </h4>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                لم تبدأ زيارتها الميدانية الأولى بعد لإتمام دراسة الحالة.
              </p>
            </div>

            <div className={`${FOOTER_CLASS} justify-end`}>
              <button
                type="button"
                onClick={() => onOpenResearchTab('first_visit')}
                className={QUIET_LINK_CLASS}
              >
                <span>مهام الزيارة الأولى</span>
                <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : derived.statusCounts.needs_revision > 0 ? (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tracking-tight min-w-0">
                  <AlertCircle size={14} className="text-amber-700 shrink-0" aria-hidden="true" />
                  <span className="truncate">الزيارات الميدانية الدورية</span>
                </span>
                <span
                  className={`${BADGE_BASE_CLASS} ${CASE_STATUS_META.needs_revision.colorClassName}`}
                >
                  {CASE_STATUS_META.needs_revision.label}
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                {`${formatCaseCountArabic(derived.statusCounts.needs_revision)} تحتاج استكمال بيانات`}
              </h4>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                أُعيدت للباحث الميداني لاستيفاء ملاحظات أو نواقص قبل الاعتماد.
              </p>
            </div>

            <div className={`${FOOTER_CLASS} justify-end`}>
              <button
                type="button"
                onClick={() => onOpenResearchTab('revision')}
                className={QUIET_LINK_CLASS}
              >
                <span>متابعة الاستكمال</span>
                <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : derived.statusCounts.pending_review > 0 && !derived.hasApprovedCases ? (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tracking-tight min-w-0">
                  <Clock size={14} className="text-slate-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">الزيارات الميدانية الدورية</span>
                </span>
                <span
                  className={`${BADGE_BASE_CLASS} ${CASE_STATUS_META.pending_review.colorClassName}`}
                >
                  {CASE_STATUS_META.pending_review.label}
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                لا توجد زيارات معلّقة حالياً
              </h4>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                تمت الزيارات الميدانية، والملفات الحالية بانتظار مراجعتك واعتمادها.
              </p>
            </div>

            <div className={`${FOOTER_CLASS} justify-end`}>
              <button
                type="button"
                onClick={() => onOpenResearchTab('all')}
                className={QUIET_LINK_CLASS}
              >
                <span>جدول الزيارات</span>
                <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : derived.hasApprovedCases ? (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#005756] tracking-tight min-w-0">
                  <CheckCircle2 size={14} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">الزيارات الميدانية الدورية</span>
                </span>
                <span className={`${BADGE_BASE_CLASS} bg-[var(--brand-tint)] text-[var(--brand-primary)]`}>
                  محدّثة
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                جميع الزيارات الميدانية محدّثة
              </h4>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                لا توجد أسر متأخرة عن موعد الزيارة الدورية في السجل الحالي.
              </p>
            </div>

            <div className={`${FOOTER_CLASS} justify-end`}>
              <button
                type="button"
                onClick={() => onOpenResearchTab('all')}
                className={QUIET_LINK_CLASS}
              >
                <span>جدول الزيارات</span>
                <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tracking-tight min-w-0">
                  <Clock size={14} className="text-slate-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">الزيارات الميدانية الدورية</span>
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                لا توجد حالات مسجلة بعد
              </h4>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                تظهر هنا الزيارات الأولى المعلّقة ومواعيد التحديث الدوري للأسر.
              </p>
            </div>

            <div className={`${FOOTER_CLASS} justify-end`}>
              <button
                type="button"
                onClick={() => onOpenResearchTab('all')}
                className={QUIET_LINK_CLASS}
              >
                <span>جدول الزيارات</span>
                <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
