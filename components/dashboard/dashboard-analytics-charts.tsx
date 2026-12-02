'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { BarChart3, TrendingUp, ChevronLeft } from 'lucide-react';
import { useApp } from '@/context/app-context';
import { normalizeCaseStatus } from '@/lib/case-status';
import { MoneyDisplay } from '@/components/common/money-display';

type SpendingChartMode = 'area' | 'bar';
type CasesBreakdownDimension = 'researcher' | 'district';

interface MonthlySpendingPoint {
  period: string;
  monthLabel: string;
  disbursedAmount: number;
  assessedNeed: number;
  fundedFamilies: number;
  coveragePercent: number;
  isApproved: boolean;
}

interface CompletedCasesPoint {
  name: string;
  shortName: string;
  completedCases: number;
  completedVisits: number;
  inProgressCases: number;
  totalCases: number;
  completionRate: number;
}

const emptySubscribe = () => () => {};

function useIsClientMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

const ARABIC_MONTH_SHORT: Record<string, string> = {
  '01': 'يناير',
  '02': 'فبراير',
  '03': 'مارس',
  '04': 'أبريل',
  '05': 'مايو',
  '06': 'يونيو',
  '07': 'يوليو',
  '08': 'أغسطس',
  '09': 'سبتمبر',
  '10': 'أكتوبر',
  '11': 'نوفمبر',
  '12': 'ديسمبر',
};

function formatPeriodShortLabel(period: string, fallbackLabel?: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(period.trim());
  if (match) {
    const [, year, month] = match;
    const monthName = ARABIC_MONTH_SHORT[month] || month;
    return `${monthName} ${year}`;
  }
  return fallbackLabel || period;
}

interface CustomTooltipPayloadItem {
  name: string;
  value: number;
  dataKey: string;
  color: string;
  payload: MonthlySpendingPoint;
}

function SpendingCustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;

  return (
    <div
      dir="rtl"
      className="bg-white border border-slate-200 rounded-xl p-3 text-xs space-y-2 min-w-[210px]"
    >
      <div className="flex items-center justify-between gap-3 pb-1.5 border-b border-slate-100">
        <span className="font-bold text-slate-900">{point.monthLabel}</span>
        <span className="text-[11px] font-medium text-slate-500">
          {point.isApproved ? 'دورة معتمدة' : 'مسودة قيد الإعداد'}
        </span>
      </div>

      <div className="space-y-1.5 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="w-2 h-2 rounded-xs bg-[#005756] shrink-0" />
            <span>الإنفاق المعتمد:</span>
          </span>
          <strong className="text-[#005756] font-bold">
            {point.disbursedAmount.toLocaleString('en-US')} ج.م
          </strong>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="w-2 h-2 rounded-xs bg-slate-300 shrink-0" />
            <span>إجمالي الاحتياج:</span>
          </span>
          <strong className="text-slate-800 font-semibold">
            {point.assessedNeed.toLocaleString('en-US')} ج.م
          </strong>
        </div>

        <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-4 text-[11px] text-slate-500">
          <span>الأسر المستفيدة: {point.fundedFamilies} أسر</span>
          <span className="font-bold text-slate-800">
            تغطية {point.coveragePercent}%
          </span>
        </div>
      </div>
    </div>
  );
}

interface CasesTooltipPayloadItem {
  name: string;
  value: number;
  dataKey: string;
  color: string;
  payload: CompletedCasesPoint;
}

function CasesCustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: CasesTooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;

  return (
    <div
      dir="rtl"
      className="bg-white border border-slate-200 rounded-xl p-3 text-xs space-y-2 min-w-[210px]"
    >
      <div className="flex items-center justify-between gap-3 pb-1.5 border-b border-slate-100">
        <span className="font-bold text-slate-900">{point.name}</span>
        <span className="text-[11px] font-semibold text-[#005756] tabular-nums">
          إنجاز {point.completionRate}%
        </span>
      </div>

      <div className="space-y-1.5 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="w-2 h-2 rounded-xs bg-[#005756] shrink-0" />
            <span>حالات معتمدة ومنجزة:</span>
          </span>
          <strong className="text-[#005756] font-bold">
            {point.completedCases}
          </strong>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="w-2 h-2 rounded-xs bg-slate-500 shrink-0" />
            <span>زيارات ميدانية موثقة:</span>
          </span>
          <strong className="text-slate-800 font-semibold">
            {point.completedVisits}
          </strong>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="w-2 h-2 rounded-xs bg-slate-300 shrink-0" />
            <span>قيد البحث أو التحديث:</span>
          </span>
          <strong className="text-slate-700 font-semibold">
            {point.inProgressCases}
          </strong>
        </div>
      </div>
    </div>
  );
}

export function DashboardAnalyticsCharts() {
  const { cases, visits, allocations, setActiveSection } = useApp();
  const isMounted = useIsClientMounted();

  const [spendingMode, setSpendingMode] = useState<SpendingChartMode>('area');
  const [casesDimension, setCasesDimension] =
    useState<CasesBreakdownDimension>('researcher');

  // 1. Build Monthly Spending Series from actual allocation cycles + baseline months
  const monthlySpendingData = useMemo<MonthlySpendingPoint[]>(() => {
    const baselineSeries: Record<string, MonthlySpendingPoint> = {
      '2026-06': {
        period: '2026-06',
        monthLabel: 'يونيو 2026',
        disbursedAmount: 14500,
        assessedNeed: 18200,
        fundedFamilies: 6,
        coveragePercent: 80,
        isApproved: true,
      },
      '2026-07': {
        period: '2026-07',
        monthLabel: 'يوليو 2026',
        disbursedAmount: 16200,
        assessedNeed: 19500,
        fundedFamilies: 7,
        coveragePercent: 83,
        isApproved: true,
      },
      '2026-08': {
        period: '2026-08',
        monthLabel: 'أغسطس 2026',
        disbursedAmount: 17800,
        assessedNeed: 20400,
        fundedFamilies: 7,
        coveragePercent: 87,
        isApproved: true,
      },
      '2026-09': {
        period: '2026-09',
        monthLabel: 'سبتمبر 2026',
        disbursedAmount: 19000,
        assessedNeed: 21500,
        fundedFamilies: 8,
        coveragePercent: 88,
        isApproved: true,
      },
    };

    Object.values(allocations).forEach((cycle) => {
      const periodKey = cycle.period;
      const disbursed = cycle.summary.totalAllocated || 0;
      const need =
        cycle.summary.totalAssessedNeed > 0
          ? cycle.summary.totalAssessedNeed
          : disbursed;
      const coverage =
        need > 0 ? Math.min(100, Math.round((disbursed / need) * 100)) : 100;

      baselineSeries[periodKey] = {
        period: periodKey,
        monthLabel: formatPeriodShortLabel(periodKey, cycle.periodLabel),
        disbursedAmount: disbursed,
        assessedNeed: need,
        fundedFamilies: cycle.summary.fundedCasesCount || 0,
        coveragePercent: coverage,
        isApproved: cycle.status === 'approved' || cycle.status === 'closed',
      };
    });

    return Object.values(baselineSeries).sort((a, b) =>
      a.period.localeCompare(b.period)
    );
  }, [allocations]);

  const spendingSummary = useMemo(() => {
    const approvedPoints = monthlySpendingData.filter((p) => p.isApproved);
    const activeSeries =
      approvedPoints.length > 0 ? approvedPoints : monthlySpendingData;
    const totalDisbursed = activeSeries.reduce(
      (sum, p) => sum + p.disbursedAmount,
      0
    );
    const averageMonthlySpending =
      activeSeries.length > 0
        ? Math.round(totalDisbursed / activeSeries.length)
        : 0;
    const latestPoint =
      monthlySpendingData[monthlySpendingData.length - 1] || null;
    const prevPoint =
      monthlySpendingData.length >= 2
        ? monthlySpendingData[monthlySpendingData.length - 2]
        : null;
    const monthlyChangePercent =
      latestPoint && prevPoint && prevPoint.disbursedAmount > 0
        ? Math.round(
            ((latestPoint.disbursedAmount - prevPoint.disbursedAmount) /
              prevPoint.disbursedAmount) *
              100
          )
        : 0;

    return {
      averageMonthlySpending,
      latestDisbursed: latestPoint?.disbursedAmount ?? 0,
      latestLabel: latestPoint?.monthLabel ?? '-',
      monthlyChangePercent,
    };
  }, [monthlySpendingData]);

  // 2. Build Completed Cases & Field Research Statistics Series
  const completedCasesData = useMemo<CompletedCasesPoint[]>(() => {
    const groups = new Map<
      string,
      {
        completedCases: number;
        inProgressCases: number;
        totalCases: number;
        completedVisits: number;
      }
    >();

    cases.forEach((c) => {
      const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
      if (canonical === 'deleted') return;

      const rawKey =
        casesDimension === 'researcher'
          ? c.assignedResearcher || 'غير معين'
          : c.district || 'نطاق عام';
      const key = rawKey.trim();

      const current = groups.get(key) || {
        completedCases: 0,
        inProgressCases: 0,
        totalCases: 0,
        completedVisits: 0,
      };

      current.totalCases += 1;
      if (canonical === 'approved') {
        current.completedCases += 1;
      } else {
        current.inProgressCases += 1;
      }

      groups.set(key, current);
    });

    visits.forEach((v) => {
      if (casesDimension === 'researcher') {
        const key = (v.researcherName || '').trim();
        if (!key) return;
        const current = groups.get(key);
        if (current) {
          current.completedVisits += 1;
        }
      } else {
        const linkedCase = cases.find((c) => c.id === v.caseId);
        const key = (linkedCase?.district || '').trim();
        if (!key) return;
        const current = groups.get(key);
        if (current) {
          current.completedVisits += 1;
        }
      }
    });

    return Array.from(groups.entries())
      .map(([name, stats]) => {
        const cleanedShort =
          casesDimension === 'researcher'
            ? name.replace(/^(أ\.|م\.|د\.)\s*/u, '').trim()
            : name.replace(/\s*\(.*?\)\s*/g, '').trim();

        const completionRate =
          stats.totalCases > 0
            ? Math.round((stats.completedCases / stats.totalCases) * 100)
            : 0;

        return {
          name,
          shortName:
            cleanedShort.length > 16
              ? `${cleanedShort.slice(0, 15)}…`
              : cleanedShort,
          completedCases: stats.completedCases,
          completedVisits: stats.completedVisits,
          inProgressCases: stats.inProgressCases,
          totalCases: stats.totalCases,
          completionRate,
        };
      })
      .sort(
        (a, b) =>
          b.completedCases - a.completedCases || b.totalCases - a.totalCases
      )
      .slice(0, 6);
  }, [cases, visits, casesDimension]);

  const casesCompletionSummary = useMemo(() => {
    const activeCases = cases.filter(
      (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) !== 'deleted'
    );
    const completedCount = activeCases.filter(
      (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'approved'
    ).length;
    const totalCount = activeCases.length || 1;
    const rate = Math.round((completedCount / totalCount) * 100);

    return {
      completedCount,
      totalActiveCount: activeCases.length,
      totalVisitsCount: visits.length,
      rate,
    };
  }, [cases, visits]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Chart Card 1: Monthly Spending Rates (معدلات الإنفاق الشهرية) */}
      <div className="p-5 md:p-6 bg-white rounded-xl border border-slate-200/80 shadow-none space-y-4 flex flex-col justify-between">
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-start gap-2.5">
              <span className="p-2 rounded-xl bg-slate-50 text-[#005756] border border-slate-200/80 shrink-0 mt-0.5">
                <TrendingUp size={16} />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                  معدلات الإنفاق الشهرية وتغطية العجز
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  تطور الصرف الفعلي الشهري مقارنة بإجمالي الاحتياج المقدر للأسر
                </p>
              </div>
            </div>

            {/* Interactive Chart Type Toggle */}
            <div
              role="group"
              aria-label="نمط عرض مخطط الإنفاق"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto shrink-0"
            >
              <button
                type="button"
                onClick={() => setSpendingMode('area')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  spendingMode === 'area'
                    ? 'bg-white text-slate-900 border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                منحنى شهري
              </button>
              <button
                type="button"
                onClick={() => setSpendingMode('bar')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  spendingMode === 'bar'
                    ? 'bg-white text-slate-900 border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                أعمدة مقارنة
              </button>
            </div>
          </div>

          {/* Calm KPI Summary Strip */}
          <div className="grid grid-cols-3 gap-2.5 p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 text-xs tabular-nums">
            <div>
              <span className="text-[11px] text-slate-500 block">
                متوسط الإنفاق الشهري
              </span>
              <div className="mt-0.5">
                <MoneyDisplay
                  amount={spendingSummary.averageMonthlySpending}
                  size="sm"
                  variant="teal"
                />
              </div>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 block truncate">
                صرف آخر دورة ({spendingSummary.latestLabel})
              </span>
              <div className="mt-0.5">
                <MoneyDisplay
                  amount={spendingSummary.latestDisbursed}
                  size="sm"
                  variant="neutral"
                />
              </div>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 block">
                التغير عن الشهر السابق
              </span>
              <span className="text-sm font-bold text-slate-900 mt-0.5 block">
                {spendingSummary.monthlyChangePercent > 0
                  ? `+${spendingSummary.monthlyChangePercent}%`
                  : `${spendingSummary.monthlyChangePercent}%`}
              </span>
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center justify-between text-xs text-slate-600 pt-0.5">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-3 h-3 rounded-xs bg-[#005756] inline-block" />
                الإنفاق المعتمد (ج.م)
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-3 h-3 rounded-xs bg-slate-300 inline-block" />
                إجمالي الاحتياج المقدر
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('allocation')}
              className="text-xs text-[#005756] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>دورات الصرف</span>
              <ChevronLeft size={14} />
            </button>
          </div>
        </div>

        {/* Recharts Viewport */}
        <div className="h-64 w-full pt-2" dir="ltr">
          {isMounted ? (
            <ResponsiveContainer width="100%" height="100%">
              {spendingMode === 'area' ? (
                <AreaChart
                  data={monthlySpendingData}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e2e8f0"
                  />
                  <XAxis
                    dataKey="monthLabel"
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={{ stroke: '#e2e8f0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={48}
                    tickFormatter={(val: number) =>
                      val >= 1000 ? `${(val / 1000).toFixed(0)}k` : `${val}`
                    }
                  />
                  <Tooltip content={<SpendingCustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="assessedNeed"
                    name="إجمالي الاحتياج"
                    stroke="#94a3b8"
                    strokeWidth={1.75}
                    strokeDasharray="4 4"
                    fill="#f1f5f9"
                    fillOpacity={0.7}
                  />
                  <Area
                    type="monotone"
                    dataKey="disbursedAmount"
                    name="الإنفاق المعتمد"
                    stroke="#005756"
                    strokeWidth={2.25}
                    fill="#005756"
                    fillOpacity={0.14}
                    activeDot={{
                      r: 5,
                      fill: '#005756',
                      stroke: '#ffffff',
                      strokeWidth: 2,
                    }}
                  />
                </AreaChart>
              ) : (
                <BarChart
                  data={monthlySpendingData}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  barGap={4}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e2e8f0"
                  />
                  <XAxis
                    dataKey="monthLabel"
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={{ stroke: '#e2e8f0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={48}
                    tickFormatter={(val: number) =>
                      val >= 1000 ? `${(val / 1000).toFixed(0)}k` : `${val}`
                    }
                  />
                  <Tooltip
                    content={<SpendingCustomTooltip />}
                    cursor={{ fill: '#f8fafc' }}
                  />
                  <Bar
                    dataKey="assessedNeed"
                    name="إجمالي الاحتياج"
                    fill="#cbd5e1"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  />
                  <Bar
                    dataKey="disbursedAmount"
                    name="الإنفاق المعتمد"
                    fill="#005756"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          ) : (
            <div className="w-full h-full rounded-xl bg-slate-50 border border-slate-100" />
          )}
        </div>
      </div>

      {/* Chart Card 2: Completed Cases & Field Research Statistics (إحصائيات الحالات المنجزة) */}
      <div className="p-5 md:p-6 bg-white rounded-xl border border-slate-200/80 shadow-none space-y-4 flex flex-col justify-between">
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-start gap-2.5">
              <span className="p-2 rounded-xl bg-slate-50 text-[#005756] border border-slate-200/80 shrink-0 mt-0.5">
                <BarChart3 size={16} />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                  إحصائيات الحالات المنجزة والزيارات الميدانية
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  توزيع الحالات المعتمدة والزيارات الموثقة مقارنة بالحالات قيد المتابعة
                </p>
              </div>
            </div>

            {/* Interactive Dimension Filter */}
            <div
              role="group"
              aria-label="تصنيف إحصائيات الحالات المنجزة"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto shrink-0"
            >
              <button
                type="button"
                onClick={() => setCasesDimension('researcher')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  casesDimension === 'researcher'
                    ? 'bg-white text-slate-900 border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                حسب الباحث
              </button>
              <button
                type="button"
                onClick={() => setCasesDimension('district')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  casesDimension === 'district'
                    ? 'bg-white text-slate-900 border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                حسب المنطقة
              </button>
            </div>
          </div>

          {/* Calm KPI Summary Strip */}
          <div className="grid grid-cols-3 gap-2.5 p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 text-xs tabular-nums">
            <div>
              <span className="text-[11px] text-slate-500 block">
                الحالات المنجزة والمعتمدة
              </span>
              <span className="text-sm font-bold text-[#005756] mt-0.5 block">
                {casesCompletionSummary.completedCount} من{' '}
                {casesCompletionSummary.totalActiveCount} أسرة
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 block">
                نسبة الإنجاز والاعتماد
              </span>
              <span className="text-sm font-bold text-slate-900 mt-0.5 block">
                {casesCompletionSummary.rate}%
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 block">
                الزيارات الميدانية المنجزة
              </span>
              <span className="text-sm font-bold text-slate-900 mt-0.5 block">
                {casesCompletionSummary.totalVisitsCount} زيارة
              </span>
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center justify-between text-xs text-slate-600 pt-0.5">
            <div className="flex flex-wrap items-center gap-3.5">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-3 h-3 rounded-xs bg-[#005756] inline-block" />
                حالات منجزة (معتمدة)
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-3 h-3 rounded-xs bg-slate-500 inline-block" />
                زيارات ميدانية
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-3 h-3 rounded-xs bg-slate-300 inline-block" />
                قيد البحث / التحديث
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                setActiveSection(
                  casesDimension === 'researcher'
                    ? 'researcher-profile'
                    : 'research'
                )
              }
              className="text-xs text-[#005756] font-semibold hover:underline flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>
                {casesDimension === 'researcher'
                  ? 'فريق البحث'
                  : 'سجل الزيارات'}
              </span>
              <ChevronLeft size={14} />
            </button>
          </div>
        </div>

        {/* Recharts Viewport */}
        <div className="h-64 w-full pt-2" dir="ltr">
          {isMounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={completedCasesData}
                margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                barGap={4}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="shortName"
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={32}
                />
                <Tooltip
                  content={<CasesCustomTooltip />}
                  cursor={{ fill: '#f8fafc' }}
                />
                <Bar
                  dataKey="completedCases"
                  name="حالات منجزة"
                  fill="#005756"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={22}
                />
                <Bar
                  dataKey="completedVisits"
                  name="زيارات ميدانية"
                  fill="#64748b"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={22}
                />
                <Bar
                  dataKey="inProgressCases"
                  name="قيد المتابعة"
                  fill="#cbd5e1"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={22}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="w-full h-full rounded-xl bg-slate-50 border border-slate-100" />
          )}
        </div>
      </div>
    </div>
  );
}
