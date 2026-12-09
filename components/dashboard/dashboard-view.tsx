'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '@/context/app-context';
import {
  Users,
  AlertTriangle,
  Clock,
  ChevronLeft,
  CheckCircle2,
  X,
  Check,
  FileSpreadsheet,
  AlertCircle,
  Plus,
  MapPin,
} from 'lucide-react';
import { InfoTooltip } from '@/components/common/info-tooltip';
import { RoleInspirationalCard } from '@/components/common/role-inspirational-card';
import { MoneyDisplay } from '@/components/common/money-display';
import { CASE_STATUS_META, normalizeCaseStatus } from '@/lib/case-status';
import { DashboardAnalyticsCharts } from '@/components/dashboard/dashboard-analytics-charts';

function describeDonutSector(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startAngleDeg: number,
  endAngleDeg: number
): string {
  const toRad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const point = (r: number, deg: number) => {
    const rad = toRad(deg);
    return {
      x: Number((cx + r * Math.cos(rad)).toFixed(3)),
      y: Number((cy + r * Math.sin(rad)).toFixed(3)),
    };
  };

  const outerStart = point(rOuter, startAngleDeg);
  const outerEnd = point(rOuter, endAngleDeg);
  const innerEnd = point(rInner, endAngleDeg);
  const innerStart = point(rInner, startAngleDeg);
  const largeArc = endAngleDeg - startAngleDeg > 180 ? 1 : 0;

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ');
}

function formatFamiliesCount(count: number): string {
  if (count === 1) return 'أسرة واحدة';
  if (count === 2) return 'أسرتان';
  if (count >= 3 && count <= 10) return `${count} أسر`;
  return `${count} أسرة`;
}

type AuditFilterCategory = 'all' | 'cases' | 'finance' | 'settings';

function normalizeAuditDigits(val: string): string {
  return String(val || '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/٬/g, ',')
    .replace(/٫/g, '.');
}

function getAuditLogCategory(log: { action: string; details: string }): 'cases' | 'finance' | 'settings' {
  const a = log.action || '';
  if (
    a.includes('تقييم') ||
    a.includes('أوزان') ||
    a.includes('مصرف شرعي') ||
    a.includes('مرض مزمن') ||
    a.includes('باحث ميداني') ||
    a.includes('مزامنة')
  ) {
    return 'settings';
  }
  if (
    a.includes('تبرع') ||
    a.includes('دورة') ||
    a.includes('ميزانية') ||
    a.includes('التخصيص') ||
    a.includes('صرف') ||
    a.includes('عهدة')
  ) {
    return 'finance';
  }
  return 'cases';
}

function formatAuditLogsCount(count: number): string {
  if (count === 0) return 'لا توجد قرارات مسجلة';
  if (count === 1) return 'قرار واحد مسجل';
  if (count === 2) return 'قراران مسجلان';
  if (count >= 3 && count <= 10) return `${count} قرارات مسجلة`;
  return `${count} قراراً مسجلاً`;
}

export function DashboardView() {
  const {
    metrics,
    cases,
    donations,
    dashboardCycle,
    setActiveSection,
    setCasesTargetFilter,
    setSelectedCaseId,
    setIsNewCaseModalOpen,
    auditLogs,
    approveAllocation,
    currentSessionProfile,
  } = useApp();

  const [showDonationBreakdownModal, setShowDonationBreakdownModal] = useState(false);
  const [showFamiliesStatusModal, setShowFamiliesStatusModal] = useState(false);
  const [showAuditLogModal, setShowAuditLogModal] = useState(false);
  const [auditLogCategory, setAuditLogCategory] = useState<AuditFilterCategory>('all');
  const [isQuickApproveModalOpen, setIsQuickApproveModalOpen] = useState(false);
  const [isApprovingCycle, setIsApprovingCycle] = useState(false);
  const approveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelApproveBtnRef = useRef<HTMLButtonElement | null>(null);
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);
  const [hoveredSliceIndex, setHoveredSliceIndex] = useState<number | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const sectionTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: 'easeOut' as const };

  // Priority distribution data for Donut chart (Teal + Slate, calm Rose strictly for critical)
  const priorityCounts = [
    {
      name: 'حرجة وعاجلة',
      value: cases.filter((c) => c.priority === 'critical').length,
      color: '#e11d48',
      isCritical: true,
    },
    {
      name: 'مرتفعة',
      value: cases.filter((c) => c.priority === 'high').length,
      color: '#005756',
      isCritical: false,
    },
    {
      name: 'متوسطة',
      value: cases.filter((c) => c.priority === 'medium').length,
      color: '#64748b',
      isCritical: false,
    },
    {
      name: 'اعتيادية',
      value: cases.filter((c) => c.priority === 'low').length,
      color: '#cbd5e1',
      isCritical: false,
    },
  ];

  const totalPriorityCases = priorityCounts.reduce((acc, curr) => acc + curr.value, 0) || 1;
  const activePrioritySlice =
    hoveredSliceIndex !== null ? priorityCounts[hoveredSliceIndex] : null;
  const activePriorityPercent = activePrioritySlice
    ? Math.round((activePrioritySlice.value / totalPriorityCases) * 100)
    : 0;

  // Cases comparison: Monthly Deficit vs Approved Support (strictly bound to dashboardCycle)
  const caseComparisonData = cases
    .filter((c) => {
      const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
      return canonical === 'approved' || canonical === 'needs_update';
    })
    .slice(0, 6)
    .map((c) => {
      const allocItem = dashboardCycle?.items.find((i) => i.caseId === c.id);
      const proposed = allocItem
        ? allocItem.approvedAmount > 0
          ? allocItem.approvedAmount
          : allocItem.proposedAmount
        : 0;
      const gap = c.financials.netFinancialGap;
      const coverage = gap > 0 ? Math.min(100, Math.round((proposed / gap) * 100)) : 100;
      return {
        id: c.id,
        code: c.code,
        district: c.district,
        name: c.fullName.split(' ')[0] + ' ' + (c.fullName.split(' ')[1] || ''),
        fullName: c.fullName,
        gap,
        proposed,
        coverage,
      };
    });

  const maxComparisonVal = Math.max(
    ...caseComparisonData.map((d) => Math.max(d.gap, d.proposed)),
    3500
  );
  const hoveredComparisonItem =
    hoveredBarIndex !== null ? caseComparisonData[hoveredBarIndex] : null;

  // Calculate coverage percentage of active assessed need and compliance suspended metrics
  const activeEligibleItems = (dashboardCycle?.items || []).filter(
    (item) => !item.isExcluded && !item.isVisitOverdue
  );
  const overdueSuspendedItems = (dashboardCycle?.items || []).filter(
    (item) => !item.isExcluded && item.isVisitOverdue
  );

  const totalAssessedNeed = activeEligibleItems.reduce((sum, item) => sum + item.financialGap, 0);
  const totalAllocated = dashboardCycle?.summary.totalAllocated ?? 0;
  const overdueSuspendedNeed =
    dashboardCycle?.summary.totalOverdueSuspendedNeed ??
    overdueSuspendedItems.reduce(
      (sum, item) => sum + Math.max(0, item.financialGap - (item.approvedAmount || 0)),
      0
    );
  const overdueSuspendedCount =
    dashboardCycle?.summary.overdueSuspendedCasesCount ?? overdueSuspendedItems.length;

  const coveragePercentage =
    totalAssessedNeed > 0 ? Math.min(100, Math.round((totalAllocated / totalAssessedNeed) * 100)) : 100;

  const isAllocationApproved =
    dashboardCycle?.status === 'approved' || dashboardCycle?.status === 'closed';
  const dashboardCycleTitle =
    dashboardCycle?.batchTitle || dashboardCycle?.periodLabel || 'دورة الصرف الحالية';
  const dashboardCyclePeriodLabel = dashboardCycle?.periodLabel || dashboardCycleTitle;
  const fundedFamiliesCount = dashboardCycle?.summary.fundedCasesCount ?? metrics.eligibleCases;
  const cycleApprovalAmount =
    dashboardCycle?.summary.totalAllocated ?? metrics.approvedAssistanceTotal;
  const remainingAfterApproval = metrics.netTreasuryBalance - cycleApprovalAmount;
  const hasInsufficientLiquidity = remainingAfterApproval < 0;
  const canConfirmQuickApprove =
    Boolean(dashboardCycle) &&
    !isAllocationApproved &&
    !isApprovingCycle &&
    !hasInsufficientLiquidity &&
    fundedFamiliesCount > 0 &&
    cycleApprovalAmount > 0;

  const approverDisplayName = currentSessionProfile?.name
    ? `${currentSessionProfile.name} (${currentSessionProfile.badgeLabel || currentSessionProfile.title})`
    : 'أ. أحمد الجزار (رئيس المبادرة)';

  // Card 2: Dynamic featured approved exception case
  const featuredExceptionCase = cases.find((c) => Boolean(c.vulnerability?.exceptionApproved));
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

  // Card 3: Dynamic overdue field visits (needs_update)
  const overdueVisitCases = cases.filter(
    (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'needs_update'
  );
  const featuredOverdueCase = overdueVisitCases[0];

  // Modal 2: Dynamic eligible and non-eligible cases for current cycle
  const eligibleCasesList = cases.filter((c) => {
    const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
    return canonical === 'approved' || canonical === 'needs_update';
  });

  const nonEligibleCases = cases.filter((c) => {
    const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
    return canonical !== 'approved' && canonical !== 'needs_update';
  });

  const approvedCasesCount = cases.filter(
    (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'approved'
  ).length;
  const needsUpdateCasesCount = overdueVisitCases.length;
  const awaitingReviewCasesCount = cases.filter((c) => {
    const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
    return canonical === 'pending_review' || canonical === 'needs_revision';
  }).length;

  // Handle cycle approval from dashboard after in-app confirmation
  const handleQuickApproveCycle = () => {
    if (!dashboardCycle || !canConfirmQuickApprove) return;
    setIsApprovingCycle(true);
    if (approveTimerRef.current) {
      clearTimeout(approveTimerRef.current);
    }
    approveTimerRef.current = setTimeout(() => {
      approveAllocation(dashboardCycle.period, approverDisplayName);
      setIsApprovingCycle(false);
      setIsQuickApproveModalOpen(false);
      approveTimerRef.current = null;
    }, 400);
  };

  useEffect(() => {
    return () => {
      if (approveTimerRef.current) {
        clearTimeout(approveTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isQuickApproveModalOpen) {
      cancelApproveBtnRef.current?.focus();
    }
  }, [isQuickApproveModalOpen]);

  const isAnyDashboardModalOpen =
    showDonationBreakdownModal ||
    showFamiliesStatusModal ||
    isQuickApproveModalOpen ||
    showAuditLogModal;

  useEffect(() => {
    if (!isAnyDashboardModalOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isQuickApproveModalOpen) {
        if (!isApprovingCycle) {
          setIsQuickApproveModalOpen(false);
        }
      } else if (showAuditLogModal) {
        setShowAuditLogModal(false);
      } else if (showFamiliesStatusModal) {
        setShowFamiliesStatusModal(false);
      } else if (showDonationBreakdownModal) {
        setShowDonationBreakdownModal(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    isAnyDashboardModalOpen,
    isQuickApproveModalOpen,
    isApprovingCycle,
    showAuditLogModal,
    showFamiliesStatusModal,
    showDonationBreakdownModal,
  ]);

  const actualAuditLogs = auditLogs
    .filter(
      (log) =>
        log &&
        log.action !== 'توليد مقترح تخصيص للصرف' &&
        !String(log.action || '').includes('توليد مقترح تخصيص')
    )
    .map((log) => ({
      ...log,
      timestamp: normalizeAuditDigits(log.timestamp),
      action: normalizeAuditDigits(log.action),
      details: normalizeAuditDigits(log.details),
    }));

  const filteredModalAuditLogs = actualAuditLogs.filter((log) => {
    if (auditLogCategory === 'all') return true;
    return getAuditLogCategory(log) === auditLogCategory;
  });

  const handleExportExcel = async () => {
    if (dashboardCycle) {
      const { exportMonthlyAllocationToExcel } = await import('@/services/excel-export');
      await exportMonthlyAllocationToExcel(dashboardCycle, cases);
    }
  };

  const safeTotalCases = metrics.totalCases || 1;
  const approvedPercent = Math.round((approvedCasesCount / safeTotalCases) * 100);
  const needsUpdatePercent = (needsUpdateCasesCount / safeTotalCases) * 100;
  const underReviewPercent = (metrics.underInvestigationCases / safeTotalCases) * 100;
  const closedPercent = (metrics.closedCases / safeTotalCases) * 100;

  return (
    <>
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={sectionTransition}
        className="space-y-6"
      >
        {/* Inspirational Quranic Guidance Card tailored to current role */}
      <RoleInspirationalCard />

      {/* 2. Treasury KPIs Grid (4 Unified Calm Cards) */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900">موقف الخزينة العام</h2>
            <span className="text-xs text-slate-400 font-medium">· بالجنيه المصري (ج.م)</span>
          </div>
          <button
            type="button"
            onClick={() => setShowDonationBreakdownModal(true)}
            className="text-xs text-[#005756] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>عرض سجل التبرعات</span>
            <ChevronLeft size={14} />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Card 1: Total Received Donations */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-none flex flex-col justify-between hover:border-slate-300 transition-colors">
            <div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold text-slate-700 tracking-tight">
                  إجمالي التبرعات المتاحة
                </span>
                <InfoTooltip
                  title="إجمالي التبرعات المتاحة"
                  badge="دخلت الخزينة"
                  badgeColor="slate"
                  icon="help"
                  iconSize={13}
                  content={
                    <p suppressHydrationWarning>
                      إجمالي كل التبرعات المستلمة فعلياً في الخزينة الموحدة ({metrics.receivedDonationsTotal.toLocaleString('en-US')} ج.م) قبل خصم الدورات الشهرية المعتمدة.
                    </p>
                  }
                />
              </div>
              <span className="text-[11px] text-slate-500 block mt-0.5">دخلت الخزينة فعلياً</span>
            </div>
            <div className="mt-3">
              <MoneyDisplay amount={metrics.receivedDonationsTotal} size="lg" variant="neutral" />
              <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 tabular-nums">
                <span>مودعة بالكامل</span>
                <span className="text-slate-700 font-semibold">سيولة إجمالية</span>
              </div>
            </div>
          </div>

          {/* Card 2: Latest Active / Approved Cycle */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-none flex flex-col justify-between hover:border-slate-300 transition-colors">
            <div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold text-slate-700 tracking-tight">
                  {isAllocationApproved ? 'أحدث دورة معتمدة' : 'المعتمد للصرف'}
                </span>
                <InfoTooltip
                  title={isAllocationApproved ? 'أحدث دورة معتمدة' : 'المعتمد للصرف'}
                  badge={isAllocationApproved ? 'معتمدة' : 'جاهزة للاعتماد'}
                  badgeColor="slate"
                  icon="help"
                  iconSize={13}
                  content={
                    <div className="space-y-1.5 text-xs" suppressHydrationWarning>
                      <p>
                        إجمالي المساعدات في «{dashboardCycleTitle}» ({metrics.approvedAssistanceTotal.toLocaleString('en-US')} ج.م) لصالح {fundedFamiliesCount} أسر.
                      </p>
                      {metrics.approvedCyclesCount > 1 && (
                        <p className="text-slate-300 pt-1 border-t border-slate-700">
                          إجمالي جميع الدورات المعتمدة ({metrics.approvedCyclesCount} دورات): {metrics.approvedCyclesDisbursedTotal.toLocaleString('en-US')} ج.م.
                        </p>
                      )}
                      <p className="text-slate-400 text-[11px]">
                        لا تتأثر هذه البطاقة بالمسودات المفتوحة قيد الإعداد في شاشة التوزيع.
                      </p>
                    </div>
                  }
                />
              </div>
              <span className="text-[11px] text-slate-500 block mt-0.5 truncate" title={dashboardCycleTitle}>
                {dashboardCycleTitle}
              </span>
            </div>
            <div className="mt-3">
              <MoneyDisplay amount={metrics.approvedAssistanceTotal} size="lg" variant="neutral" />
              <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 tabular-nums">
                <span>الأسر المستفيدة</span>
                <span className="text-slate-700 font-semibold">{fundedFamiliesCount} أسر</span>
              </div>
            </div>
          </div>

          {/* Card 3: Actually Disbursed (Cumulative Approved Monthly Cycles Only - Phase 1) */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-none flex flex-col justify-between hover:border-slate-300 transition-colors">
            <div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold text-slate-700 tracking-tight">
                  تم صرفه فعلياً
                </span>
                <InfoTooltip
                  title="تفصيل إجمالي ما تم صرفه فعلياً"
                  badge="تراكمي معتمد"
                  badgeColor="teal"
                  icon="help"
                  iconSize={13}
                  content={
                    <div className="space-y-1.5 text-xs tabular-nums" suppressHydrationWarning>
                      <p>
                        إجمالي المبالغ الخارجة فعلياً من الخزينة الموحدة عبر الدورات الشهرية المعتمدة فقط:
                      </p>
                      <div className="bg-slate-800 p-2 rounded-lg space-y-1 text-[11px] text-slate-200">
                        <div className="flex items-center justify-between gap-3">
                          <span>الدورات الشهرية المعتمدة ({metrics.approvedCyclesCount}):</span>
                          <strong className="tabular-nums">{metrics.approvedCyclesDisbursedTotal.toLocaleString('en-US')} ج.م</strong>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        تُخصم الدورات المعتمدة فقط من الخزينة، ولا تُحتسب أي مسودات مفتوحة قيد الإعداد.
                      </p>
                    </div>
                  }
                />
              </div>
              <span className="text-[11px] text-slate-500 block mt-0.5 truncate">
                {metrics.approvedCyclesCount > 0
                  ? `${metrics.approvedCyclesCount} ${metrics.approvedCyclesCount === 1 ? 'دورة شهرية معتمدة' : 'دورات شهرية معتمدة'}`
                  : 'لم تُعتمد دورات صرف بعد'}
              </span>
            </div>
            <div className="mt-3">
              <MoneyDisplay amount={metrics.disbursedAssistanceTotal} size="lg" variant="neutral" />
              <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] tabular-nums">
                <span className="text-slate-500">الحالة</span>
                <span
                  className={`font-semibold ${
                    metrics.disbursedAssistanceTotal > 0 ? 'text-[#005756]' : 'text-slate-700'
                  }`}
                >
                  {metrics.approvedCyclesCount > 0
                    ? `${metrics.approvedCyclesCount} ${metrics.approvedCyclesCount === 1 ? 'دورة معتمدة' : 'دورات معتمدة'}`
                    : 'بانتظار الاعتماد'}
                </span>
              </div>
            </div>
          </div>

          {/* Card 4: Remaining in Treasury (Received Donations - All Actual Disbursements) */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-none flex flex-col justify-between hover:border-slate-300 transition-colors">
            <div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold text-slate-900 tracking-tight">
                  المتبقي في الخزنة
                </span>
                <InfoTooltip
                  title="المتبقي في الخزنة"
                  badge="صافي الرصيد"
                  badgeColor="teal"
                  icon="help"
                  iconSize={13}
                  content={
                    <div className="space-y-1.5 text-xs">
                      <p className="font-semibold text-slate-200">المعادلة المحاسبية:</p>
                      <div className="bg-slate-800 p-2 rounded-lg tabular-nums text-[11px] text-slate-200" suppressHydrationWarning>
                        إجمالي التبرعات ({metrics.receivedDonationsTotal.toLocaleString('en-US')}) - الدورات المعتمدة ({metrics.approvedCyclesDisbursedTotal.toLocaleString('en-US')}) = {metrics.netTreasuryBalance.toLocaleString('en-US')} ج.م
                      </div>
                      <p>
                        الرصيد الفعلي المتاح للتوزيع والصرف في الخزينة الموحدة بعد خصم الدورات الشهرية المعتمدة فقط (دون خصم المسودات غير المعتمدة).
                      </p>
                    </div>
                  }
                />
              </div>
              <span className="text-[11px] text-slate-500 block mt-0.5">متاح للتوزيع والصرف</span>
            </div>
            <div className="mt-3">
              <MoneyDisplay
                amount={metrics.netTreasuryBalance}
                size="lg"
                variant={metrics.netTreasuryBalance >= 0 ? 'teal' : 'rose'}
              />
              <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] tabular-nums">
                <span className="text-slate-500">موقف السيولة</span>
                <span
                  className={`font-bold ${
                    metrics.netTreasuryBalance >= 0 ? 'text-[#005756]' : 'text-rose-600'
                  }`}
                >
                  {metrics.netTreasuryBalance >= 0 ? 'جاهزة للصرف' : 'يوجد عجز'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Family Status & Beneficiary Pipeline (موقف الأسر هذا الشهر) */}
      <div className="p-5 bg-white rounded-xl border border-slate-200/80 shadow-none space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-slate-50 text-slate-400 border border-slate-200/80 shrink-0">
              <Users className="w-4 h-4 text-slate-400 shrink-0" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                  موقف الأسر هذا الشهر (إجمالي {metrics.totalCases} أسرة)
                </h3>
                <InfoTooltip
                  title="توزيع الأسر المسجلة"
                  badge={dashboardCyclePeriodLabel}
                  badgeColor="slate"
                  icon="help"
                  iconSize={13}
                  content={
                    <div className="space-y-1.5 text-xs">
                      <p>
                        ملخص حالة الأسر المسجلة ({metrics.totalCases} أسرة) بعد المراجعة الميدانية:
                      </p>
                      <div className="pt-1 border-t border-slate-800 space-y-1 text-[11px]">
                        <div>• <strong>{approvedCasesCount} معتمدة:</strong> مستوفية للبحث وجاهزة للصرف.</div>
                        <div>• <strong>{needsUpdateCasesCount} تحديث البيانات:</strong> معتمدة وتحتاج زيارة تحديث دوري.</div>
                        <div>• <strong>{metrics.underInvestigationCases} قيد البحث والمراجعة:</strong> مسودة أو قيد المراجعة أو استكمال البيانات.</div>
                        <div>• <strong>{metrics.closedCases} محذوفة:</strong> ملفات محذوفة محفوظة للأرشفة والتدقيق.</div>
                      </div>
                    </div>
                  }
                />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                متابعة وضع كل أسرة من التسجيل حتى تسليم المساعدة بوضوح
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setIsNewCaseModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus size={14} />
              <span>إضافة حالة</span>
            </button>
            <button
              type="button"
              onClick={() => setShowFamiliesStatusModal(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-[#005756] bg-white hover:bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>عرض التفاصيل</span>
              <ChevronLeft size={14} />
            </button>
          </div>
        </div>

        {/* Calm Uniform Pipeline Indicators */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
          <div className="p-3 bg-white rounded-xl border border-slate-200/80">
            <span className="text-[11px] text-slate-500 block">كل الأسر المسجلة</span>
            <span className="text-base font-bold text-slate-900 mt-0.5 block tabular-nums">
              <span className="tabular-nums" dir="ltr">{metrics.totalCases}</span> أسرة
            </span>
            <span className="text-[10px] text-slate-400">قاعدة البيانات</span>
          </div>

          <div className="p-3 bg-white rounded-xl border border-slate-200/80">
            <span className="text-[11px] text-slate-600 block font-medium">جاهزة للصرف</span>
            <span className="text-base font-bold text-[#005756] mt-0.5 block tabular-nums">
              <span className="tabular-nums" dir="ltr">{metrics.eligibleCases}</span> أسر
            </span>
            <span className="text-[10px] text-slate-500">
              {metrics.activeEligibleStandardCases} أساسي + {metrics.approvedExceptionCases} استثناء
            </span>
          </div>

          <div className="p-3 bg-white rounded-xl border border-slate-200/80">
            <span className="text-[11px] text-slate-500 block">مدرجة في الكشف</span>
            <span className="text-base font-bold text-slate-900 mt-0.5 block tabular-nums">
              <span className="tabular-nums" dir="ltr">{fundedFamiliesCount}</span> أسر
            </span>
            <span className="text-[10px] text-slate-400 truncate block">{dashboardCyclePeriodLabel}</span>
          </div>

          <div className="p-3 bg-white rounded-xl border border-slate-200/80">
            <span className="text-[11px] text-slate-500 block">معتمد لها الصرف</span>
            <span className="text-base font-bold text-slate-900 mt-0.5 block tabular-nums">
              <span className="tabular-nums" dir="ltr">{fundedFamiliesCount}</span> أسر
            </span>
            <span className="text-[10px] text-slate-500 tabular-nums" suppressHydrationWarning>
              {metrics.approvedAssistanceTotal.toLocaleString('en-US')} ج.م
            </span>
          </div>

          <div className="p-3 bg-white rounded-xl border border-slate-200/80">
            <span className="text-[11px] text-slate-500 block">تسليم المساعدة</span>
            <span className="text-base font-bold text-slate-900 mt-0.5 block tabular-nums">
              {isAllocationApproved ? (
                <>
                  <span className="tabular-nums" dir="ltr">{fundedFamiliesCount}</span> أسر
                </>
              ) : (
                'جاهزة للصرف'
              )}
            </span>
            <span className="text-[10px] text-slate-500">تغطية {coveragePercentage}% للعجز</span>
          </div>

          <div className="p-3 bg-white rounded-xl border border-slate-200/80">
            <span className="text-[11px] text-slate-500 block">غير مشمولة حالياً</span>
            <span className="text-base font-bold text-slate-900 mt-0.5 block tabular-nums">
              <span className="tabular-nums" dir="ltr">
                {metrics.excludedOrClosedCases + metrics.underInvestigationCases}
              </span>{' '}
              أسر
            </span>
            <button
              type="button"
              onClick={() => setShowFamiliesStatusModal(true)}
              className="text-[10px] text-slate-600 hover:text-[#005756] underline font-medium cursor-pointer"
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
              title={`${approvedCasesCount} معتمدة (${approvedPercent}%)`}
            />
            <div
              style={{ width: `${needsUpdatePercent}%` }}
              className="bg-slate-500 h-full transition-all"
              title={`${needsUpdateCasesCount} تحديث البيانات`}
            />
            <div
              style={{ width: `${underReviewPercent}%` }}
              className="bg-slate-400 h-full transition-all"
              title={`${metrics.underInvestigationCases} قيد البحث والمراجعة`}
            />
            <div
              style={{ width: `${closedPercent}%` }}
              className="bg-slate-300 h-full transition-all"
              title={`${metrics.closedCases} محذوفة`}
            />
          </div>

          {/* Calm Interactive Legend Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2.5 text-xs">
            <button
              type="button"
              onClick={() => setShowFamiliesStatusModal(true)}
              className="w-full p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center justify-between text-right hover:border-slate-300 hover:bg-slate-50/70 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#005756] shrink-0" />
                <span className="font-semibold text-slate-800 text-[11px]">معتمدة</span>
              </div>
              <span className="font-bold text-slate-900 text-xs tabular-nums">
                <span className="tabular-nums" dir="ltr">{approvedCasesCount}</span> أسر ({approvedPercent}%)
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowFamiliesStatusModal(true)}
              className="w-full p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center justify-between text-right hover:border-slate-300 hover:bg-slate-50/70 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-500 shrink-0" />
                <span className="font-semibold text-slate-700 text-[11px]">تحديث البيانات</span>
              </div>
              <span className="font-bold text-slate-800 text-xs tabular-nums">
                <span className="tabular-nums" dir="ltr">{needsUpdateCasesCount}</span> أسرة
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowFamiliesStatusModal(true)}
              className="w-full p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center justify-between text-right hover:border-slate-300 hover:bg-slate-50/70 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-400 shrink-0" />
                <span className="font-semibold text-slate-700 text-[11px]">قيد البحث والمراجعة</span>
              </div>
              <span className="font-bold text-slate-800 text-xs tabular-nums">
                <span className="tabular-nums" dir="ltr">{metrics.underInvestigationCases}</span> أسرة
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowFamiliesStatusModal(true)}
              className="w-full p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center justify-between text-right hover:border-slate-300 hover:bg-slate-50/70 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 shrink-0" />
                <span className="font-semibold text-slate-700 text-[11px]">محذوفة</span>
              </div>
              <span className="font-bold text-slate-800 text-xs tabular-nums">
                <span className="tabular-nums" dir="ltr">{metrics.closedCases}</span> أسرة
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Actionable Management Decisions & Alerts (قرارات وتنبيهات اليوم) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Card 1: Cycle Approval Decision (Strictly bound to dashboardCycle) */}
        <div className="p-5 bg-white rounded-xl border border-slate-200/80 shadow-none flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold tracking-tight ${
                  isAllocationApproved ? 'text-[#005756]' : 'text-slate-700'
                }`}
              >
                {isAllocationApproved ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                {isAllocationApproved ? 'تم اعتماد الصرف' : 'بانتظار اعتمادك'}
              </span>
              <span className="text-xs font-medium text-slate-400 truncate">
                {dashboardCyclePeriodLabel}
              </span>
            </div>

            <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
              {isAllocationApproved
                ? `${dashboardCycleTitle} معتمدة وجاهزة`
                : `${dashboardCycleTitle} جاهزة للاعتماد`}
            </h4>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed" suppressHydrationWarning>
              {isAllocationApproved
                ? `تم اعتماد صرف ${metrics.approvedAssistanceTotal.toLocaleString('en-US')} ج.م لـ ${fundedFamiliesCount} أسر بواسطة ${dashboardCycle?.approvedBy || 'الإدارة'}.`
                : `إجمالي المبلغ: ${metrics.approvedAssistanceTotal.toLocaleString('en-US')} ج.م لـ ${fundedFamiliesCount} أسر بتغطية ${coveragePercentage}% للعجز.`}
            </p>
            {metrics.approvedCyclesCount > 1 && (
              <p className="text-[11px] text-slate-500 mt-1 tabular-nums" suppressHydrationWarning>
                إجمالي الدورات المعتمدة: {metrics.approvedCyclesCount} دورات بقيمة {metrics.approvedCyclesDisbursedTotal.toLocaleString('en-US')} ج.م.
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 mt-4 flex items-center gap-2">
            {!isAllocationApproved ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsQuickApproveModalOpen(true)}
                  disabled={isApprovingCycle || !dashboardCycle}
                  className="flex-1 min-h-[40px] py-2 px-3 bg-[#005756] hover:bg-[#004746] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Check size={14} />
                  <span>{isApprovingCycle ? 'جاري الاعتماد...' : 'اعتماد الصرف'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('allocation')}
                  className="min-h-[40px] py-2 px-3.5 bg-white border border-slate-200/80 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-xl cursor-pointer transition-colors"
                >
                  مراجعة الكشف
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="flex-1 min-h-[40px] py-2 px-3 bg-[#005756] hover:bg-[#004746] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <FileSpreadsheet size={14} />
                  <span>تصدير كشف إكسل</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('allocation')}
                  className="min-h-[40px] py-2 px-3.5 bg-white border border-slate-200/80 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-xl cursor-pointer transition-colors"
                >
                  إدارة الدورات
                </button>
              </>
            )}
          </div>
        </div>

        {/* Card 2: Exceptions & Urgent Case Review */}
        <div className="p-5 bg-white rounded-xl border border-slate-200/80 shadow-none flex flex-col justify-between">
          {featuredExceptionCase ? (
            <>
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600 tracking-tight">
                    حالة استثناء معتمدة
                  </span>
                  <span className="text-xs tabular-nums text-slate-400" dir="ltr">
                    {featuredExceptionCase.code}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                  {featuredExceptionCase.fullName} · {featuredExceptionCase.district}
                </h4>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed" suppressHydrationWarning>
                  {featuredExceptionAmount > 0
                    ? `مخصص بقيمة ${featuredExceptionAmount.toLocaleString('en-US')} ج.م — `
                    : ''}
                  {featuredExceptionCase.vulnerability?.exceptionReason ||
                    featuredExceptionCase.notes ||
                    'تم اعتماد الاستثناء بناءً على تقرير المعاينة الميدانية.'}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 mt-4 flex items-center justify-between">
                <span className="text-xs text-slate-500 font-medium tabular-nums">
                  {featuredExceptionCase.vulnerability?.confidenceScore
                    ? `تقدير الباحث: ${featuredExceptionCase.vulnerability.confidenceScore}%`
                    : `الباحث: ${featuredExceptionCase.assignedResearcher}`}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedCaseId(featuredExceptionCase.id)}
                  className="text-xs text-slate-700 hover:text-[#005756] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <span>مراجعة الملف</span>
                  <ChevronLeft size={14} />
                </button>
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600 tracking-tight">
                    حالات الاستثناء
                  </span>
                  <span className="text-xs text-slate-400">محدّث</span>
                </div>
                <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                  لا توجد حالات استثناء معتمدة حالياً
                </h4>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  جميع الحالات المدرجة حالياً مستوفية للمستندات والضوابط القياسية.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 mt-4 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setActiveSection('cases')}
                  className="text-xs text-slate-700 hover:text-[#005756] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <span>عرض سجل الحالات</span>
                  <ChevronLeft size={14} />
                </button>
              </div>
            </>
          )}
        </div>

        {/* Card 3: Overdue Visits & Incomplete Documents (Calm Rose text strictly for urgent alert) */}
        <div className="p-5 bg-white rounded-xl border border-slate-200/80 shadow-none flex flex-col justify-between">
          {featuredOverdueCase ? (
            <>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 tracking-tight">
                    <AlertTriangle size={14} />
                    تأخر في الزيارة الميدانية
                  </span>
                  <span className="text-xs text-rose-600 font-bold tabular-nums">
                    {overdueVisitCases.length > 1
                      ? `${formatFamiliesCount(overdueVisitCases.length)} متأخرة`
                      : featuredOverdueCase.lastVisitDate
                        ? `آخر زيارة: ${featuredOverdueCase.lastVisitDate}`
                        : 'بانتظار الزيارة'}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                  {featuredOverdueCase.fullName} · {featuredOverdueCase.district}{' '}
                  <span className="tabular-nums text-xs font-normal text-slate-400" dir="ltr">
                    ({featuredOverdueCase.code})
                  </span>
                </h4>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {featuredOverdueCase.notes ||
                    (featuredOverdueCase.lastVisitDate
                      ? `آخر زيارة ميدانية مسجلة بتاريخ ${featuredOverdueCase.lastVisitDate}، وتحتاج زيارة متابعة لتحديث بيانات الأسرة.`
                      : 'تحتاج الحالة إلى تحديد موعد زيارة ميدانية لتحديث البيانات.')}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 mt-4 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  الباحث: {featuredOverdueCase.assignedResearcher}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveSection('research')}
                  className="text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <span>تحديد موعد زيارة</span>
                  <ChevronLeft size={14} />
                </button>
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#005756] tracking-tight">
                    <CheckCircle2 size={14} />
                    الزيارات الميدانية الدورية
                  </span>
                  <span className="text-xs text-slate-400 font-medium">محدّثة</span>
                </div>

                <h4 className="text-sm font-bold text-slate-900 mt-2.5 tracking-tight">
                  جميع الزيارات الميدانية محدّثة
                </h4>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  لا توجد أسر متأخرة عن موعد الزيارة الدورية في السجل الحالي.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 mt-4 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setActiveSection('research')}
                  className="text-xs text-[#005756] hover:underline font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <span>جدول الزيارات الميدانية</span>
                  <ChevronLeft size={14} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 5. Recharts Interactive Analytics: Monthly Spending Rates & Completed Cases */}
      <DashboardAnalyticsCharts />

      {/* 6. Interactive Visual Analytics Charts Grid (الرسوم البيانية التفاعلية) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart 1: Monthly Deficit vs Approved Support (2 cols) */}
        <div className="lg:col-span-2 p-5 md:p-6 bg-white rounded-xl border border-slate-200/80 shadow-none space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                مقارنة العجز الشهري مقابل المبلغ المعتمد
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                نسبة تغطية الدعم المعتمد للعجز الفعلي لكل أسرة
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('allocation')}
              className="text-xs text-[#005756] font-semibold hover:underline flex items-center gap-1 self-start sm:self-auto cursor-pointer"
            >
              <span>فتح التخصيص</span>
              <ChevronLeft size={14} />
            </button>
          </div>

          {/* Legend + Fixed-Height Interactive Hover Readout Strip (Zero Layout Shift) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-4 text-xs font-medium text-slate-600 shrink-0">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-slate-300 inline-block" />
                العجز الشهري
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#005756] inline-block" />
                المبلغ المعتمد
              </span>
            </div>

            <div
              aria-live="polite"
              suppressHydrationWarning
              className={`h-7 px-2.5 rounded-lg border text-[11px] flex items-center gap-2 whitespace-nowrap overflow-hidden tabular-nums pointer-events-none select-none transition-opacity duration-150 ${
                hoveredComparisonItem
                  ? 'opacity-100 visible bg-slate-50 border-slate-200/80 text-slate-700'
                  : 'opacity-0 invisible bg-slate-50 border-transparent text-transparent'
              }`}
            >
              {hoveredComparisonItem ? (
                <>
                  <span className="font-bold text-slate-900 truncate max-w-[140px]">
                    {hoveredComparisonItem.fullName}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span>
                    العجز:{' '}
                    <strong className="text-slate-800">
                      {hoveredComparisonItem.gap.toLocaleString('en-US')} ج.م
                    </strong>
                  </span>
                  <span className="text-slate-400">·</span>
                  <span>
                    المعتمد:{' '}
                    <strong className="text-[#005756]">
                      {hoveredComparisonItem.proposed.toLocaleString('en-US')} ج.م
                    </strong>
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="font-bold text-[#005756]">
                    {hoveredComparisonItem.coverage}%
                  </span>
                </>
              ) : (
                <span aria-hidden="true">-</span>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {caseComparisonData.map((item, idx) => {
              const gapPercent = Math.min(100, Math.round((item.gap / maxComparisonVal) * 100));
              const proposedPercent = Math.min(
                100,
                Math.round((item.proposed / maxComparisonVal) * 100)
              );
              const isHovered = hoveredBarIndex === idx;
              const isDimmed = hoveredBarIndex !== null && !isHovered;

              return (
                <div
                  key={item.id}
                  tabIndex={0}
                  onMouseEnter={() => setHoveredBarIndex(idx)}
                  onMouseLeave={() => setHoveredBarIndex(null)}
                  onFocus={() => setHoveredBarIndex(idx)}
                  onBlur={() => setHoveredBarIndex(null)}
                  onClick={() => setSelectedCaseId(item.id)}
                  className={`relative p-2 -mx-2 rounded-xl border transition-all duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                    isHovered
                      ? 'bg-slate-50/90 border-slate-200/80'
                      : 'border-transparent hover:bg-slate-50/60'
                  } ${isDimmed ? 'opacity-55' : 'opacity-100'}`}
                >
                  {/* Floating Hover Tooltip */}
                  {isHovered && (
                    <div
                      className="hidden sm:flex items-center gap-3 absolute left-3 -top-8 z-20 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] shadow-md pointer-events-none select-none whitespace-nowrap tabular-nums"
                      suppressHydrationWarning
                    >
                      <span className="font-bold">{item.fullName}</span>
                      <span className="text-slate-400">|</span>
                      <span>العجز: {item.gap.toLocaleString('en-US')} ج.م</span>
                      <span>المعتمد: {item.proposed.toLocaleString('en-US')} ج.م</span>
                      <span className="text-teal-300 font-bold">({item.coverage}%)</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs mb-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800 tracking-tight">{item.name}</span>
                      <span className="text-[11px] text-slate-400 hidden sm:inline">
                        {item.district}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1.5 tabular-nums">
                      <span className="flex items-center gap-1">
                        <span>معتمد:</span>
                        <MoneyDisplay amount={item.proposed} size="xs" variant="teal" />
                      </span>
                      <span>/</span>
                      <span className="flex items-center gap-1">
                        <span>العجز:</span>
                        <MoneyDisplay amount={item.gap} size="xs" variant="neutral" />
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    {/* Monthly Deficit bar */}
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-slate-300 rounded-full transition-all duration-300"
                        style={{ width: `${gapPercent}%` }}
                      />
                    </div>
                    {/* Approved Support bar */}
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#005756] rounded-full transition-all duration-300"
                        style={{ width: `${proposedPercent}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3 bg-slate-50/70 rounded-xl text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2 border border-slate-200/80">
            <span className="flex items-center gap-1.5">
              <span>إجمالي العجز للأسر الجاهزة للصرف:</span>
              <MoneyDisplay
                amount={dashboardCycle?.summary.totalAssessedNeed ?? 0}
                size="xs"
                variant="neutral"
              />
            </span>
            <span className="tabular-nums">
              نسبة التغطية المعتمدة:{' '}
              <strong className="text-[#005756] font-bold">
                {coveragePercentage}% {coveragePercentage >= 100 ? '(تغطية كاملة)' : ''}
              </strong>
            </span>
          </div>

          {overdueSuspendedCount > 0 && (
            <div className="p-3 bg-white rounded-xl text-xs text-slate-600 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
              <span suppressHydrationWarning>
                <strong className="text-rose-600">موقوفة للمتابعة:</strong> توجد{' '}
                {overdueSuspendedCount} {overdueSuspendedCount === 1 ? 'حالة' : 'حالات'} بمبلغ
                موقوف ({overdueSuspendedNeed.toLocaleString('en-US')} ج.م) لحين تحديث الزيارة
                الميدانية.
              </span>
              <span className="text-[11px] font-medium text-slate-500 shrink-0">
                لا تُخصم من المتاح في الخزنة
              </span>
            </div>
          )}
        </div>

        {/* Chart 2: Interactive Priority Breakdown Donut (1 col) */}
        <div className="p-5 md:p-6 bg-white rounded-xl border border-slate-200/80 shadow-none space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              توزيع الحالات حسب الأولوية
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              توزيع الأسر المسجلة وفق درجة الاحتياج والأولوية
            </p>
          </div>

          {/* Interactive SVG Donut Ring Chart (Exact Non-Overlapping Annular Sectors) */}
          <div className="py-2 flex flex-col items-center justify-center">
            <div
              className="relative w-44 h-44 flex items-center justify-center"
              onMouseLeave={() => setHoveredSliceIndex(null)}
            >
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full overflow-visible"
                onMouseLeave={() => setHoveredSliceIndex(null)}
              >
                {(() => {
                  const nonZeroSlicesCount = priorityCounts.filter((s) => s.value > 0).length;
                  let currentAngle = 0;

                  return priorityCounts.map((slice, i) => {
                    if (slice.value <= 0) return null;

                    const angleSpan = (slice.value / totalPriorityCases) * 360;
                    const startAngle = currentAngle;
                    const endAngle = currentAngle + angleSpan;
                    currentAngle = endAngle;

                    const isActive = hoveredSliceIndex === i;
                    const isDimmed = hoveredSliceIndex !== null && !isActive;

                    // Handle single 100% slice cleanly without zero-length arc collapse
                    if (angleSpan >= 359.9) {
                      return (
                        <circle
                          key={slice.name}
                          cx="50"
                          cy="50"
                          r="37"
                          fill="none"
                          stroke={slice.color}
                          strokeWidth={isActive ? 17 : 14}
                          pointerEvents="stroke"
                          opacity={isDimmed ? 0.35 : 1}
                          className="transition-all duration-150 cursor-pointer outline-none"
                          onMouseEnter={() => setHoveredSliceIndex(i)}
                          onMouseLeave={() => setHoveredSliceIndex(null)}
                          onFocus={() => setHoveredSliceIndex(i)}
                          onBlur={() => setHoveredSliceIndex(null)}
                        />
                      );
                    }

                    const gap = nonZeroSlicesCount > 1 && angleSpan > 3 ? 1.4 : 0;
                    const sectorPath = describeDonutSector(
                      50,
                      50,
                      isActive ? 29 : 30.5,
                      isActive ? 47 : 44.5,
                      startAngle + gap / 2,
                      endAngle - gap / 2
                    );

                    return (
                      <path
                        key={slice.name}
                        d={sectorPath}
                        fill={slice.color}
                        pointerEvents="fill"
                        opacity={isDimmed ? 0.35 : 1}
                        className="transition-all duration-150 cursor-pointer outline-none"
                        onMouseEnter={() => setHoveredSliceIndex(i)}
                        onMouseLeave={() => setHoveredSliceIndex(null)}
                        onFocus={() => setHoveredSliceIndex(i)}
                        onBlur={() => setHoveredSliceIndex(null)}
                      />
                    );
                  });
                })()}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none text-center px-4">
                {activePrioritySlice ? (
                  <>
                    <span
                      className={`text-2xl font-bold leading-none tabular-nums tracking-tight pointer-events-none ${
                        activePrioritySlice.isCritical ? 'text-rose-600' : 'text-slate-900'
                      }`}
                    >
                      {activePrioritySlice.value}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-700 mt-1 pointer-events-none">
                      {activePrioritySlice.name}
                    </span>
                    <span className="text-[10px] font-medium text-slate-400 tabular-nums mt-0.5 pointer-events-none">
                      {activePriorityPercent}% من الإجمالي
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-2xl font-bold text-slate-900 leading-none tabular-nums tracking-tight pointer-events-none">
                      {cases.length}
                    </span>
                    <span className="text-[11px] text-slate-500 mt-1 font-medium pointer-events-none">
                      كل الحالات
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div
            className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 text-xs"
            onMouseLeave={() => setHoveredSliceIndex(null)}
          >
            {priorityCounts.map((p, idx) => {
              const percent = Math.round((p.value / totalPriorityCases) * 100);
              const isActive = hoveredSliceIndex === idx;
              return (
                <button
                  key={p.name}
                  type="button"
                  onMouseEnter={() => setHoveredSliceIndex(idx)}
                  onMouseLeave={() => setHoveredSliceIndex(null)}
                  onFocus={() => setHoveredSliceIndex(idx)}
                  onBlur={() => setHoveredSliceIndex(null)}
                  onClick={() =>
                    setHoveredSliceIndex((prev) => (prev === idx ? null : idx))
                  }
                  className={`flex items-center justify-between gap-1.5 p-2 rounded-lg border text-right transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-slate-50 border-slate-300'
                      : 'bg-white border-transparent hover:bg-slate-50/70'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: p.color }}
                    />
                    <span className="text-slate-700 truncate text-[11px] font-medium">{p.name}</span>
                  </span>
                  <span className="font-bold text-slate-900 tabular-nums text-[11px] shrink-0">
                    {p.value} <span className="text-slate-400 font-normal">({percent}%)</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 6. Operational Follow-up & Audit Trail (حالات المتابعة السريعة وسجل القرارات) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Urgent Follow-up Cases List */}
        <div className="p-5 md:p-6 bg-white rounded-xl border border-slate-200/80 shadow-none space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                حالات تحتاج متابعة سريعة
              </h3>
              <p className="text-xs text-slate-500">
                حالات حرجة أو أوراق ناقصة أو تأخر عن الزيارة الميدانية
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('cases')}
              className="text-xs text-[#005756] font-semibold hover:underline cursor-pointer shrink-0"
            >
              عرض كل الحالات
            </button>
          </div>

          <div className="space-y-2.5">
            {cases
              .filter(
                (c) =>
                  c.priority === 'critical' ||
                  c.isVisitOverdue ||
                  c.vulnerability.incompleteDocuments
              )
              .slice(0, 4)
              .map((c) => (
                <div
                  key={c.id}
                  onClick={() => setSelectedCaseId(c.id)}
                  className="p-3.5 rounded-xl border border-slate-200/80 hover:border-[#005756]/50 hover:bg-slate-50/70 cursor-pointer transition-colors flex items-center justify-between gap-3 group"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900 group-hover:text-[#005756] truncate">
                        {c.fullName}
                      </span>
                      <span className="text-xs tabular-nums text-slate-400 shrink-0">({c.code})</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={11} className="text-slate-400" />
                        {c.district}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>الباحث: {c.assignedResearcher}</span>
                      {c.isVisitOverdue && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-rose-600 font-semibold text-[11px]">
                            متأخرة عن الزيارة
                          </span>
                        </>
                      )}
                      {c.vulnerability.incompleteDocuments && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-600 font-medium text-[11px]">
                            أوراق ناقصة
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="text-left shrink-0">
                    <span
                      className="text-xs font-bold text-slate-900 block tabular-nums"
                      suppressHydrationWarning
                    >
                      {c.financials.netFinancialGap.toLocaleString('en-US')} ج.م
                    </span>
                    <span className="text-[11px] text-slate-400">العجز الشهري</span>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Operational Audit Log */}
        <div className="p-5 md:p-6 bg-white rounded-xl border border-slate-200/80 shadow-none space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                سجل القرارات والإجراءات
              </h3>
              <p className="text-xs text-slate-500">
                آخر قرارات الاعتماد والتعديلات المالية في المبادرة
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAuditLogCategory('all');
                setShowAuditLogModal(true);
              }}
              className="text-xs text-[#005756] hover:underline font-semibold cursor-pointer shrink-0"
            >
              عرض الكل
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {actualAuditLogs.slice(0, 4).map((log, idx) => (
              <div
                key={`${log.id}-${idx}`}
                className="py-3 first:pt-1 last:pb-1 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{log.action}</span>
                  <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                    {log.timestamp}
                  </span>
                </div>
                <p className="text-slate-600 text-xs leading-relaxed tabular-nums">{log.details}</p>
                <p className="text-[11px] text-slate-500 font-medium">بواسطة: {log.user}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      </motion.div>

      {/* Modal 1: Unified Monthly Donations Summary Modal */}
      {showDonationBreakdownModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="donation-breakdown-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setShowDonationBreakdownModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200/80 shadow-lg overflow-hidden flex flex-col max-h-[90vh] text-right"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
              <div>
                <h3 id="donation-breakdown-modal-title" className="text-lg font-bold text-slate-800">
                  ملخص تبرعات الشهر
                </h3>
                <p className="text-xs text-slate-500 mt-1 tabular-nums" suppressHydrationWarning>
                  إجمالي التبرعات المستلمة بالخزينة: {metrics.receivedDonationsTotal.toLocaleString('en-US')} ج.م
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDonationBreakdownModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
                aria-label="إغلاق"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto text-xs text-slate-700 leading-relaxed">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 text-xs">
                    التبرعات المستلمة في الخزينة ({donations.filter((d) => d.status === 'received').length})
                  </span>
                  <MoneyDisplay amount={metrics.receivedDonationsTotal} size="sm" variant="teal" />
                </div>

                <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl bg-white">
                  {donations
                    .filter((d) => d.status === 'received')
                    .map((d) => (
                      <div
                        key={d.id}
                        className="p-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">{d.donorName}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {d.receivedDate}
                            {d.manualReceiptNo ? ` · إيصال ${d.manualReceiptNo}` : ''}
                            {d.notes ? ` · ${d.notes}` : ''}
                          </p>
                        </div>
                        <MoneyDisplay
                          amount={d.amount}
                          size="xs"
                          variant="neutral"
                          className="shrink-0"
                        />
                      </div>
                    ))}
                </div>
              </div>

              {metrics.pledgedDonationsTotal > 0 && (
                <div className="px-3.5 py-2.5 bg-slate-50/70 rounded-xl border border-slate-200/80 flex items-center justify-between text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Clock size={15} className="text-slate-400 shrink-0" />
                    <span>تعهدات منتظرة قيد التحصيل:</span>
                  </div>
                  <MoneyDisplay amount={metrics.pledgedDonationsTotal} size="xs" variant="neutral" />
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowDonationBreakdownModal(false)}
                className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
              >
                إغلاق
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDonationBreakdownModal(false);
                  setActiveSection('donations');
                }}
                className="px-4 py-2 text-xs font-bold bg-[#005756] text-white rounded-xl hover:bg-[#004746] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
              >
                فتح سجل التبرعات
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Families Status & Distribution Modal */}
      {showFamiliesStatusModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setShowFamiliesStatusModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[90vh] text-right"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
              <div>
                <h3 className="text-lg font-bold text-slate-800">
                  توزيع الأسر المسجلة (إجمالي {metrics.totalCases} أسرة)
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  توضيح الحالات الجاهزة للصرف والأسباب الخاصة بباقي الأسر لـ «{dashboardCycleTitle}»
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFamiliesStatusModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
                aria-label="إغلاق"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto text-xs text-slate-700">
              <div className="px-3.5 py-2.5 bg-slate-50 border border-slate-200/80 rounded-xl text-[11px] text-slate-600 space-y-1 leading-relaxed">
                <p className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <Check size={14} className="text-slate-400 shrink-0" />
                  <span>ملخص استحقاق الأسر في «{dashboardCycleTitle}»</span>
                </p>
                <p suppressHydrationWarning>
                  من بين {metrics.totalCases} أسرة مسجلة، توجد {metrics.eligibleCases} أسر جاهزة للصرف ({metrics.activeEligibleStandardCases} أساسي + {metrics.approvedExceptionCases} استثناء معتمد) بإجمالي مخصص ({metrics.approvedAssistanceTotal.toLocaleString('en-US')} ج.م)، بينما باقي الحالات مؤجلة أو قيد المراجعة للأسباب الموضحة أدناه.
                </p>
              </div>

              {/* Category 1: Funded Cases */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-700 text-xs flex items-center gap-2">
                    <span className="w-2 h-2 rounded-xs bg-[#005756] inline-block" />
                    <span>المجموعة الأولى: {metrics.eligibleCases} أسر جاهزة ومشمولة بالصرف</span>
                  </h4>
                  <span className="text-[11px] font-bold text-slate-700 bg-slate-50 px-2.5 py-0.5 rounded-md border border-slate-200 inline-flex items-center gap-1">
                    <span>المعتمد:</span>
                    <MoneyDisplay amount={metrics.approvedAssistanceTotal} size="xs" variant="teal" />
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  {eligibleCasesList.map((c) => {
                    const canonicalStatus = normalizeCaseStatus(c.status, c.isVisitOverdue);
                    const statusMeta = CASE_STATUS_META[canonicalStatus];
                    return (
                      <div
                        key={c.id}
                        onClick={() => {
                          setShowFamiliesStatusModal(false);
                          setSelectedCaseId(c.id);
                        }}
                        className="p-2.5 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 hover:border-[#005756]/40 transition-colors cursor-pointer space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-slate-800 text-[11px] truncate">
                            {c.fullName}
                          </span>
                          <span className="text-[10px] tabular-nums text-slate-500 shrink-0">{c.code}</span>
                        </div>
                        <div className="flex items-center justify-between gap-1 text-[10px] text-slate-500">
                          <span className="truncate">{c.district}</span>
                          <span className={statusMeta.badgeClassName}>{statusMeta.label}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Category 2: Non-Eligible (Draft / Pending Review / Needs Revision / Deleted) */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-700 text-xs flex items-center gap-2">
                    <span className="w-2 h-2 rounded-xs bg-slate-400 inline-block" />
                    <span>
                      المجموعة الثانية: {formatFamiliesCount(nonEligibleCases.length)} غير مشمولة في{' '}
                      {dashboardCyclePeriodLabel}
                    </span>
                  </h4>
                  <span className="text-[11px] text-slate-500">مراجعة إدارية</span>
                </div>

                {nonEligibleCases.length > 0 ? (
                  <div className="space-y-2 text-xs">
                    {nonEligibleCases.map((c) => {
                      const canonicalStatus = normalizeCaseStatus(c.status, c.isVisitOverdue);
                      const statusMeta = CASE_STATUS_META[canonicalStatus];
                      return (
                        <div
                          key={c.id}
                          onClick={() => {
                            setShowFamiliesStatusModal(false);
                            setSelectedCaseId(c.id);
                          }}
                          className="p-3 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-200 hover:border-[#005756]/40 transition-colors cursor-pointer space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-slate-800">
                                {c.fullName}{' '}
                                <span className="tabular-nums text-xs font-normal text-slate-500">
                                  ({c.code})
                                </span>
                              </span>
                              <span className={statusMeta.badgeClassName}>
                                {statusMeta.label}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-500 font-medium shrink-0">
                              {c.district}
                            </span>
                          </div>
                          <p className="text-slate-600 text-[11.5px] leading-relaxed">
                            <strong>السبب:</strong>{' '}
                            {c.notes?.trim() ||
                              c.adminRevisionNote?.trim() ||
                              c.researcherJustification?.trim() ||
                              'قيد المراجعة الإدارية واستكمال البيانات الميدانية.'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 text-center text-xs text-slate-500">
                    جميع الأسر المسجلة مشمولة حالياً في كشف الصرف.
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowFamiliesStatusModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-xl hover:bg-slate-200/70 transition-colors cursor-pointer"
              >
                إغلاق
              </button>
              {awaitingReviewCasesCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setShowFamiliesStatusModal(false);
                    setCasesTargetFilter('awaiting_approval');
                    setActiveSection('cases');
                  }}
                  className="px-4 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer tabular-nums"
                >
                  مراجعة الحالات المنتظرة ({awaitingReviewCasesCount})
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowFamiliesStatusModal(false);
                  setActiveSection('cases');
                }}
                className="px-5 py-2 text-xs font-bold bg-[#005756] text-white rounded-xl hover:bg-[#004746] transition-colors cursor-pointer"
              >
                عرض سجل الحالات
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Quick Cycle Approval Confirmation Modal */}
      {isQuickApproveModalOpen && dashboardCycle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-approve-modal-title"
          aria-describedby="quick-approve-modal-desc"
          className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => {
            if (!isApprovingCycle) {
              setIsQuickApproveModalOpen(false);
            }
          }}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full border border-slate-200/80 shadow-lg overflow-hidden flex flex-col max-h-[90vh] text-right"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
              <div>
                <h3 id="quick-approve-modal-title" className="text-lg font-bold text-slate-800">
                  تأكيد اعتماد كشف الصرف الشهري
                </h3>
                <p id="quick-approve-modal-desc" className="text-xs text-slate-500 mt-1">
                  راجع ملخص الدورة قبل الاعتماد وإصدار عُهد التسليم للباحثين.
                </p>
              </div>
              <button
                type="button"
                disabled={isApprovingCycle}
                onClick={() => setIsQuickApproveModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
                aria-label="إغلاق"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 bg-white space-y-4 overflow-y-auto">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-slate-200/80">
                  <span className="text-slate-500 font-medium">الدورة الشهرية</span>
                  <span className="font-bold text-slate-800">
                    {dashboardCycleTitle}
                    {dashboardCyclePeriodLabel && dashboardCyclePeriodLabel !== dashboardCycleTitle
                      ? ` (${dashboardCyclePeriodLabel})`
                      : ''}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-slate-200/80">
                  <span className="text-slate-500 font-medium">عدد الأسر المدرجة في الكشف</span>
                  <span className="font-bold text-slate-800 tabular-nums">
                    {formatFamiliesCount(fundedFamiliesCount)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-slate-200/80">
                  <span className="text-slate-500 font-medium">إجمالي مبلغ الصرف</span>
                  <MoneyDisplay amount={cycleApprovalAmount} size="sm" variant="neutral" />
                </div>

                <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-slate-200/80">
                  <span className="text-slate-500 font-medium">السيولة المتاحة في الخزنة</span>
                  <MoneyDisplay amount={metrics.netTreasuryBalance} size="xs" variant="neutral" />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span
                    className={`font-medium ${
                      hasInsufficientLiquidity ? 'text-rose-600' : 'text-slate-500'
                    }`}
                  >
                    {hasInsufficientLiquidity
                      ? 'العجز عن السيولة المتاحة'
                      : 'الرصيد المتبقي بعد الصرف'}
                  </span>
                  {hasInsufficientLiquidity ? (
                    <MoneyDisplay
                      amount={Math.abs(remainingAfterApproval)}
                      size="xs"
                      variant="rose"
                    />
                  ) : (
                    <MoneyDisplay amount={remainingAfterApproval} size="xs" variant="teal" />
                  )}
                </div>
              </div>

              {hasInsufficientLiquidity ? (
                <div className="flex items-start gap-2 text-xs text-rose-600 leading-relaxed">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <p>
                    إجمالي مبلغ الصرف يتجاوز الرصيد المتاح في الخزنة. يُرجى مراجعة الكشف لتعديل
                    المبالغ أو إضافة التبرعات المستلمة أولاً.
                  </p>
                </div>
              ) : (
                <p className="text-xs text-slate-500 leading-relaxed">
                  بعد التأكيد سيتم اعتماد الكشف وتحديث عُهد الباحثين الميدانيين تلقائياً.
                </p>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <button
                ref={cancelApproveBtnRef}
                type="button"
                disabled={isApprovingCycle}
                onClick={() => setIsQuickApproveModalOpen(false)}
                className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 rounded-xl transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
              >
                تراجع
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isApprovingCycle}
                  onClick={() => {
                    setIsQuickApproveModalOpen(false);
                    setActiveSection('allocation');
                  }}
                  className="px-3.5 py-2 text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
                >
                  مراجعة الكشف بالتفصيل
                </button>
                <button
                  type="button"
                  onClick={handleQuickApproveCycle}
                  disabled={!canConfirmQuickApprove}
                  className="px-4 py-2 text-xs font-bold bg-[#005756] hover:bg-[#004746] text-white rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
                >
                  <Check size={14} />
                  <span>{isApprovingCycle ? 'جاري الاعتماد...' : 'تأكيد واعتماد الصرف'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 4: Operational Decisions & Audit Log Modal */}
      {showAuditLogModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="audit-log-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setShowAuditLogModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[85vh] text-right"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
              <div>
                <h3 id="audit-log-modal-title" className="text-lg font-bold text-slate-800">
                  سجل القرارات والإجراءات
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  آخر القرارات المعتمدة والتعديلات الفعلية في المنظومة
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAuditLogModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
                aria-label="إغلاق"
              >
                <X size={18} />
              </button>
            </div>

            {/* Filter Pills Bar */}
            <div className="px-6 py-3 bg-white border-b border-slate-100 flex flex-wrap items-center gap-2 shrink-0">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'cases', label: 'الحالات والاعتماد' },
                  { id: 'finance', label: 'المالية والتبرعات' },
                  { id: 'settings', label: 'الإعدادات والفريق' },
                ] as { id: AuditFilterCategory; label: string }[]
              ).map((tab) => {
                const isActive = auditLogCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAuditLogCategory(tab.id)}
                    className={`px-3 py-1.5 rounded-full text-xs transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-teal-50 text-[#005756] font-semibold'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Body / List */}
            <div className="px-6 py-3 overflow-y-auto flex-1 bg-white">
              {filteredModalAuditLogs.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {filteredModalAuditLogs.map((log, idx) => (
                    <div
                      key={`${log.id}-${idx}`}
                      className="py-3.5 first:pt-1 last:pb-1 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">{log.action}</span>
                        <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                          {log.timestamp}
                        </span>
                      </div>
                      <p className="text-slate-600 text-xs leading-relaxed tabular-nums">
                        {log.details}
                      </p>
                      <p className="text-[11px] text-slate-500 font-medium">
                        بواسطة: {log.user}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center text-xs text-slate-500">
                  لا توجد قرارات مسجلة في هذا التصنيف حتى الآن
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <span className="text-xs text-slate-500 tabular-nums">
                {formatAuditLogsCount(filteredModalAuditLogs.length)}
              </span>
              <button
                type="button"
                onClick={() => setShowAuditLogModal(false)}
                className="px-4 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
