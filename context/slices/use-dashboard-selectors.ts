import { useMemo } from 'react';
import {
  BeneficiaryCase,
  Donation,
  MonthlyAllocation,
  AppUserRole,
} from '@/types';
import { normalizeCaseStatus } from '@/lib/case-status';
import { ROLE_PROFILES } from '@/context/app-context.helpers';

export interface UseDashboardSelectorsParams {
  cases: BeneficiaryCase[];
  donations: Donation[];
  allocations: Record<string, MonthlyAllocation>;
  currentUserRole: AppUserRole;
}

export function useDashboardSelectors({
  cases,
  donations,
  allocations,
  currentUserRole,
}: UseDashboardSelectorsParams) {
  // مرجع الدورة المستقلة للرئيسية وبوابة المتبرعين (معزول تماماً عن اختيار شاشة توزيع الميزانية أو التقارير):
  // يعتمد أحدث دورة معتمدة/مغلقة، ولا يعود لمسودة إلا إذا لم تُعتمد أي دورة على النظام بعد.
  const dashboardCycle = useMemo<MonthlyAllocation | undefined>(() => {
    const allCycles = Object.values(allocations);
    if (allCycles.length === 0) return undefined;

    const getSortKey = (a: MonthlyAllocation) =>
      a.periodDate || a.executionDate || (a.approvedDate ? a.approvedDate.split(' ')[0] : '') || a.period;

    const approvedOrClosed = allCycles.filter(
      (a) => a.status === 'approved' || a.status === 'closed'
    );

    if (approvedOrClosed.length > 0) {
      return [...approvedOrClosed].sort((a, b) => {
        const byDate = getSortKey(b).localeCompare(getSortKey(a));
        if (byDate !== 0) return byDate;
        return (b.approvedDate || '').localeCompare(a.approvedDate || '');
      })[0];
    }

    // في حالة عدم اعتماد أي دورة بعد: اختيار أقرب دورة دورية مفتوحة أو أول دورة متاحة
    const regularDrafts = allCycles.filter((a) => (a.cycleType || 'regular') === 'regular');
    const pool = regularDrafts.length > 0 ? regularDrafts : allCycles;
    return [...pool].sort((a, b) => getSortKey(a).localeCompare(getSortKey(b)))[0];
  }, [allocations]);

  const currentAllocation = dashboardCycle;

  // Operational & Treasury Financial metrics (معزولة تماماً عن مسودات شاشة التخصيص)
  const metrics = useMemo(() => {
    const totalCases = cases.length;

    const approvedOrNeedsUpdateCases = cases.filter((c) => {
      const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
      return canonical === 'approved' || canonical === 'needs_update';
    });

    const approvedExceptionCases = approvedOrNeedsUpdateCases.filter(
      (c) => Boolean(c.vulnerability?.exceptionApproved)
    ).length;

    const eligibleCases = approvedOrNeedsUpdateCases.length;
    const activeEligibleStandardCases = Math.max(0, eligibleCases - approvedExceptionCases);

    const fundedCasesCount = dashboardCycle?.summary.fundedCasesCount ?? eligibleCases;

    const underInvestigationCases = cases.filter((c) => {
      const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
      return (
        canonical === 'draft' ||
        canonical === 'pending_review' ||
        canonical === 'needs_revision'
      );
    }).length;

    const temporarilyExcludedCases = 0;

    const closedCases = cases.filter(
      (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'deleted'
    ).length;

    const excludedOrClosedCases = temporarilyExcludedCases + closedCases;

    const urgentReviewCases = cases.filter((c) => {
      const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
      return (
        canonical === 'pending_review' ||
        canonical === 'needs_revision' ||
        (canonical !== 'deleted' && c.priority === 'critical')
      );
    }).length;

    const overdueVisitsCases = cases.filter(
      (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'needs_update'
    ).length;

    const incompleteDocsCases = cases.filter(
      (c) =>
        normalizeCaseStatus(c.status, c.isVisitOverdue) !== 'deleted' &&
        c.vulnerability.incompleteDocuments
    ).length;

    const receivedDonations = donations.filter((d) => d.status === 'received');
    const receivedDonationsTotal = receivedDonations.reduce((s, d) => s + d.amount, 0);

    const pledgedDonationsTotal = donations
      .filter((d) => d.status === 'pledged')
      .reduce((s, d) => s + d.amount, 0);

    // الإصدار الأول (Phase 1): إجمالي كافة الدورات الشهرية المعتمدة والمغلقة فعلياً فقط (صفر تأثير للصرف الفوري أو المقيد)
    const approvedCyclesList = Object.values(allocations).filter(
      (a) => a.status === 'approved' || a.status === 'closed'
    );
    const approvedCyclesCount = approvedCyclesList.length;
    const approvedCyclesDisbursedTotal = approvedCyclesList.reduce(
      (sum, a) => sum + (a.treasuryDeduction?.totalDeducted ?? a.summary?.totalAllocated ?? 0),
      0
    );

    // الصرف الفوري والمقيد مؤجّل لما بعد الإصدار الأول بدون أي أثر مالي
    const fastTrackDeliveredTotal = 0;
    const fastTrackPendingTotal = 0;
    const activeFastTrackTotal = 0;
    const restrictedDisbursedTotal = 0;
    const restrictedPurposeInbound = 0;
    const restrictedPurposeBalance = 0;
    const restrictedCaseInbound = 0;
    const restrictedCaseBalance = 0;
    const restrictedDonationsBalance = 0;

    // بطاقة الدورة الرئيسية (أحدث دورة معتمدة أو أول دورة جاهزة للاعتماد)
    const approvedAssistanceTotal = dashboardCycle?.summary.totalAllocated ?? 0;
    const isAllocationApproved =
      dashboardCycle?.status === 'approved' || dashboardCycle?.status === 'closed';

    // المعادلة الموحدة (Phase 1):
    // تم صرفه فعلياً = إجمالي الدورات الشهرية المعتمدة فقط
    const disbursedAssistanceTotal = approvedCyclesDisbursedTotal;
    const totalDisbursedOrAllocated = disbursedAssistanceTotal;

    // المتبقي في الخزينة === الرصيد المتاح للصرف في الميزانية === إجمالي التبرعات المستلمة - إجمالي الدورات المعتمدة فقط
    const netTreasuryBalance = receivedDonationsTotal - approvedCyclesDisbursedTotal;
    const treasuryStatus: 'surplus' | 'deficit' = netTreasuryBalance >= 0 ? 'surplus' : 'deficit';
    const unrestrictedDonationsBalance = Math.max(0, netTreasuryBalance);
    const unrestrictedAvailableBalance = Math.max(0, netTreasuryBalance);
    const totalAvailableLiquidity = Math.max(0, netTreasuryBalance);

    const totalFamiliesNeedGap = approvedOrNeedsUpdateCases.reduce(
      (sum, c) => sum + (c.financials.netFinancialGap || 0),
      0
    );

    return {
      totalCases,
      eligibleCases,
      activeEligibleStandardCases,
      approvedExceptionCases,
      fundedCasesCount,
      underInvestigationCases,
      temporarilyExcludedCases,
      closedCases,
      excludedOrClosedCases,
      urgentReviewCases,
      overdueVisitsCases,
      incompleteDocsCases,
      receivedDonationsTotal,
      unrestrictedDonationsBalance,
      restrictedDonationsBalance,
      restrictedPurposeBalance,
      restrictedCaseBalance,
      restrictedPurposeInbound,
      restrictedCaseInbound,
      restrictedDisbursedTotal,
      totalAvailableLiquidity,
      pledgedDonationsTotal,
      approvedAssistanceTotal,
      approvedCyclesCount,
      approvedCyclesDisbursedTotal,
      fastTrackDeliveredTotal,
      fastTrackPendingTotal,
      activeFastTrackTotal,
      disbursedAssistanceTotal,
      unrestrictedAvailableBalance,
      totalDisbursedOrAllocated,
      netTreasuryBalance,
      treasuryStatus,
      totalFamiliesNeedGap,
      isAllocationApproved,
    };
  }, [cases, donations, allocations, dashboardCycle]);

  // Role permissions
  const permissions = useMemo(() => {
    return {
      canApproveBudget: currentUserRole === 'admin',
      canEditAllocation: currentUserRole === 'admin' || currentUserRole === 'finance',
      canManageCases: currentUserRole === 'admin' || currentUserRole === 'researcher',
      canConfigureSettings: currentUserRole === 'admin',
      canViewBeneficiaryPII: currentUserRole === 'admin' || currentUserRole === 'researcher',
      canViewFinancialTreasury: currentUserRole === 'admin' || currentUserRole === 'finance',
    };
  }, [currentUserRole]);

  const currentSessionProfile = useMemo(() => {
    return ROLE_PROFILES[currentUserRole] || ROLE_PROFILES.admin;
  }, [currentUserRole]);

  return {
    dashboardCycle,
    currentAllocation,
    metrics,
    permissions,
    currentSessionProfile,
  };
}
