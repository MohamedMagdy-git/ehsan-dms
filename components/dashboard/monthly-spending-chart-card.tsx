'use client';

import React, { useId, useMemo, useState, useSyncExternalStore } from 'react';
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
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { TrendingUp, ChevronLeft } from 'lucide-react';
import { useApp } from '@/context/app-context';
import { MoneyDisplay } from '@/components/common/money-display';
import { EmptyState } from '@/components/shared/empty-state';

type SpendingChartMode = 'area' | 'bar';

interface MonthlySpendingPoint {
  period: string;
  monthLabel: string;
  axisMonthLabel: string;
  disbursedAmount: number;
  assessedNeed: number;
  maxValue: number;
  varianceAmount: number;
  fundedFamilies: number;
  coveragePercent: number;
  isOverNeed: boolean;
  isApproved: boolean;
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

function formatPeriodLabels(
  period: string,
  fallbackLabel?: string
): { fullLabel: string; axisLabel: string } {
  const match = /^(\d{4})-(\d{2})$/.exec(period.trim());
  if (match) {
    const [, year, month] = match;
    const monthName = ARABIC_MONTH_SHORT[month] || month;
    return {
      fullLabel: `${monthName} ${year}`,
      axisLabel: monthName,
    };
  }
  const fallback = fallbackLabel || period;
  return {
    fullLabel: fallback,
    axisLabel: fallback.split(' ')[0] || fallback,
  };
}

function formatCyclesCountArabic(count: number): string {
  const safe = Math.max(0, Math.round(count));
  if (safe === 0) return 'لا توجد دورات';
  if (safe === 1) return 'دورة واحدة';
  if (safe === 2) return 'دورتان';
  if (safe >= 3 && safe <= 10) return `${safe} دورات`;
  return `${safe} دورة`;
}

function formatFamiliesCountArabic(count: number): string {
  const safe = Math.max(0, Math.round(count));
  if (safe === 0) return '0 أسرة';
  if (safe === 1) return 'أسرة واحدة';
  if (safe === 2) return 'أسرتان';
  if (safe >= 3 && safe <= 10) return `${safe} أسر`;
  return `${safe} أسرة`;
}

interface CustomTooltipPayloadItem {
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
      className="bg-white border border-slate-200/90 rounded-xl shadow-[0_8px_24px_rgba(15,23,42,0.08)] p-3 text-xs space-y-2 min-w-[205px] max-w-[255px]"
    >
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
        <span className="font-bold text-slate-900">{point.monthLabel}</span>
        <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
          {point.isApproved ? 'دورة معتمدة' : 'مسودة'}
        </span>
      </div>

      <div className="space-y-1.5 tabular-nums text-[11px] sm:text-xs">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="w-2 h-2 rounded-full bg-[#005756] shrink-0" />
            <span>المنصرف المعتمد</span>
          </span>
          <strong className="text-[#005756] font-bold whitespace-nowrap">
            {point.disbursedAmount.toLocaleString('en-US')} ج.م
          </strong>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
            <span>الاحتياج المقدر</span>
          </span>
          <strong className="text-slate-800 font-semibold whitespace-nowrap">
            {point.assessedNeed.toLocaleString('en-US')} ج.م
          </strong>
        </div>

        <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-3 text-[11px]">
          <span className="text-slate-500">
            {formatFamiliesCountArabic(point.fundedFamilies)}
          </span>
          {point.isOverNeed ? (
            <span className="font-bold text-[#004746] whitespace-nowrap">
              تجاوز +{point.varianceAmount.toLocaleString('en-US')} ج.م
            </span>
          ) : (
            <span className="font-bold text-slate-800 whitespace-nowrap">
              تغطية {point.coveragePercent}%
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

interface OverlayCapsuleShapeProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: MonthlySpendingPoint;
}

/**
 * Renders a rounded overlay capsule where:
 * - Normally: slate-200 track = assessed need, filled inside by #005756 = disbursed amount.
 * - When disbursed > assessed need: full #005756 capsule with a darker #004746 overflow cap
 *   and a crisp white divider + side tick marking the assessed need threshold so neither hides.
 */
function OverlayCapsuleShape({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  payload,
}: OverlayCapsuleShapeProps) {
  if (!payload || width <= 0 || height <= 0) return null;

  const { assessedNeed, disbursedAmount, maxValue, isOverNeed } = payload;
  const safeMax = maxValue > 0 ? maxValue : 1;
  const baselineY = y + height;

  const needH = Math.max(0, (assessedNeed / safeMax) * height);
  const disbursedH = Math.max(0, (disbursedAmount / safeMax) * height);
  const baseRadius = Math.min(width / 2, 7);

  if (!isOverNeed) {
    const needY = baselineY - needH;
    const disbursedY = baselineY - disbursedH;
    const needR = Math.min(baseRadius, needH / 2);
    const disbursedR = Math.min(baseRadius, disbursedH / 2);

    return (
      <g>
        {needH > 0 && (
          <rect
            x={x}
            y={needY}
            width={width}
            height={needH}
            rx={needR}
            ry={needR}
            fill="#e2e8f0"
          />
        )}
        {disbursedH > 0 && (
          <rect
            x={x}
            y={disbursedY}
            width={width}
            height={disbursedH}
            rx={disbursedR}
            ry={disbursedR}
            fill="#005756"
          />
        )}
      </g>
    );
  }

  // Overspent state: both assessedNeed and disbursedAmount stay unmistakably legible
  const needY = baselineY - needH;
  const disbursedY = baselineY - disbursedH;
  const fullR = Math.min(baseRadius, disbursedH / 2);
  const clipId = `capsule-over-${payload.period.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect
            x={x}
            y={disbursedY}
            width={width}
            height={disbursedH}
            rx={fullR}
            ry={fullR}
          />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* Base portion up to assessed need */}
        <rect
          x={x}
          y={needY}
          width={width}
          height={needH}
          fill="#005756"
        />
        {/* Overflow segment above assessed need */}
        <rect
          x={x}
          y={disbursedY}
          width={width}
          height={Math.max(0, needY - disbursedY)}
          fill="#004746"
        />
        {/* Hairline white divider at assessed need threshold */}
        {needH > 2 && (
          <line
            x1={x}
            y1={needY}
            x2={x + width}
            y2={needY}
            stroke="#ffffff"
            strokeWidth={1.75}
          />
        )}
      </g>

      {/* Subtle side marker ticks indicating the assessed need level */}
      {needH > 2 && (
        <>
          <line
            x1={x - 3}
            y1={needY}
            x2={x}
            y2={needY}
            stroke="#64748b"
            strokeWidth={1.5}
            strokeLinecap="round"
          />
          <line
            x1={x + width}
            y1={needY}
            x2={x + width + 3}
            y2={needY}
            stroke="#64748b"
            strokeWidth={1.5}
            strokeLinecap="round"
          />
        </>
      )}
    </g>
  );
}

export function MonthlySpendingChartCard() {
  const { allocations, setActiveSection } = useApp();
  const isMounted = useIsClientMounted();
  const prefersReducedMotion = useReducedMotion();
  const areaGradientId = `spending-area-grad-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [spendingMode, setSpendingMode] = useState<SpendingChartMode>('area');

  const monthlySpendingData = useMemo<MonthlySpendingPoint[]>(() => {
    const cycleList = Object.values(allocations).filter(Boolean);
    const hasApprovedCycles = cycleList.some(
      (cycle) => cycle.status === 'approved' || cycle.status === 'closed'
    );
    if (!hasApprovedCycles) return [];

    const seriesMap: Record<string, MonthlySpendingPoint> = {};

    cycleList.forEach((cycle) => {
      const periodKey = cycle.period;
      const disbursed = cycle.summary.totalAllocated || 0;
      const need =
        cycle.summary.totalAssessedNeed > 0
          ? cycle.summary.totalAssessedNeed
          : disbursed;
      const coverage = need > 0 ? Math.round((disbursed / need) * 100) : 0;
      const variance = disbursed - need;
      const { fullLabel, axisLabel } = formatPeriodLabels(
        periodKey,
        cycle.periodLabel
      );

      seriesMap[periodKey] = {
        period: periodKey,
        monthLabel: fullLabel,
        axisMonthLabel: axisLabel,
        disbursedAmount: disbursed,
        assessedNeed: need,
        maxValue: Math.max(disbursed, need),
        varianceAmount: variance,
        fundedFamilies: cycle.summary.fundedCasesCount || 0,
        coveragePercent: coverage,
        isOverNeed: disbursed > need && need > 0,
        isApproved: cycle.status === 'approved' || cycle.status === 'closed',
      };
    });

    return Object.values(seriesMap).sort((a, b) =>
      a.period.localeCompare(b.period)
    );
  }, [allocations]);

  const spendingSummary = useMemo(() => {
    const approvedPoints = monthlySpendingData.filter((p) => p.isApproved);
    if (approvedPoints.length === 0) {
      return {
        hasData: false,
        approvedCount: 0,
        averageMonthlySpending: 0,
        latestApprovedDisbursed: 0,
        latestApprovedLabel: '',
        monthlyChangePercent: null as number | null,
      };
    }

    const totalDisbursed = approvedPoints.reduce(
      (sum, p) => sum + p.disbursedAmount,
      0
    );
    const averageMonthlySpending = Math.round(
      totalDisbursed / approvedPoints.length
    );
    const latestApproved = approvedPoints[approvedPoints.length - 1];
    const prevApproved =
      approvedPoints.length >= 2
        ? approvedPoints[approvedPoints.length - 2]
        : null;
    const monthlyChangePercent =
      prevApproved && prevApproved.disbursedAmount > 0
        ? Math.round(
            ((latestApproved.disbursedAmount - prevApproved.disbursedAmount) /
              prevApproved.disbursedAmount) *
              100
          )
        : null;

    return {
      hasData: true,
      approvedCount: approvedPoints.length,
      averageMonthlySpending,
      latestApprovedDisbursed: latestApproved.disbursedAmount,
      latestApprovedLabel: latestApproved.monthLabel,
      monthlyChangePercent,
    };
  }, [monthlySpendingData]);

  const isSinglePoint = monthlySpendingData.length === 1;
  const hasAnyOverNeed = monthlySpendingData.some((p) => p.isOverNeed);

  return (
    <div className="p-5 sm:p-6 bg-white rounded-xl border border-slate-200/80 shadow-none flex flex-col gap-4 h-full min-w-0">
      {/* Header: Clean Title + Mode Toggle (no bordered icon box, no duplicate links) */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-900 tracking-tight leading-snug">
            مسار الصرف الشهري
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
            مقارنة المنصرف الفعلي باحتياج الأسر
          </p>
        </div>

        <LayoutGroup id="monthly-spending-mode-toggle">
          <div
            role="tablist"
            aria-label="نمط عرض مسار الصرف"
            className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-full sm:w-auto shrink-0"
          >
            {(
              [
                { id: 'area', label: 'منحنى زمني' },
                { id: 'bar', label: 'أعمدة مقارنة' },
              ] as const
            ).map((option) => {
              const isActive = spendingMode === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSpendingMode(option.id)}
                  className={`relative px-2.5 py-1.5 sm:py-1 text-xs sm:text-[11px] font-semibold rounded-md transition-colors cursor-pointer text-center whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30 ${
                    isActive
                      ? 'text-slate-900'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId={
                        prefersReducedMotion
                          ? undefined
                          : 'monthly-spending-mode-pill'
                      }
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 450, damping: 36 }
                      }
                      aria-hidden="true"
                      className="absolute inset-0 bg-white rounded-md shadow-xs"
                    />
                  )}
                  <span className="relative z-10 whitespace-nowrap">
                    {option.label}
                  </span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </div>

      {/* Hero KPI + Calm Monthly Change Pill */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          {spendingSummary.hasData ? (
            <MoneyDisplay
              amount={spendingSummary.latestApprovedDisbursed}
              size="xl"
              variant="neutral"
              numberClassName="text-2xl sm:text-[26px] leading-none"
            />
          ) : (
            <span className="text-2xl sm:text-[26px] font-bold text-slate-300 leading-none tabular-nums">
              —
            </span>
          )}

          {spendingSummary.hasData ? (
            spendingSummary.approvedCount === 1 ? (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold whitespace-nowrap">
                أول دورة معتمدة
              </span>
            ) : spendingSummary.monthlyChangePercent !== null ? (
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold tabular-nums whitespace-nowrap ${
                  spendingSummary.monthlyChangePercent > 0
                    ? 'bg-[#005756]/10 text-[#005756]'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {spendingSummary.monthlyChangePercent > 0
                  ? `+${spendingSummary.monthlyChangePercent}% عن الشهر السابق`
                  : spendingSummary.monthlyChangePercent < 0
                    ? `${spendingSummary.monthlyChangePercent}% عن الشهر السابق`
                    : 'ثابت عن الشهر السابق'}
              </span>
            ) : null
          ) : (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold whitespace-nowrap">
              بانتظار أول دورة
            </span>
          )}
        </div>

        {/* Quiet Borderless Legend */}
        {monthlySpendingData.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="w-2 h-2 rounded-full bg-[#005756] shrink-0" />
              <span>المنصرف المعتمد</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              {spendingMode === 'area' ? (
                <span
                  aria-hidden="true"
                  className="w-3.5 border-t-2 border-dashed border-slate-400 shrink-0"
                />
              ) : (
                <span className="w-2 h-2 rounded-full bg-slate-200 shrink-0" />
              )}
              <span>الاحتياج المقدر</span>
            </span>
            {spendingMode === 'bar' && hasAnyOverNeed && (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#004746]">
                <span className="w-2 h-2 rounded-full bg-[#004746] shrink-0" />
                <span>تجاوز الاحتياج</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Chart Area (Unified Height) */}
      <div
        className="flex-1 min-h-[180px] sm:min-h-[200px] w-full flex items-center justify-center"
        dir="ltr"
      >
        {monthlySpendingData.length === 0 ? (
          <div dir="rtl" className="w-full py-4">
            <EmptyState
              icon={TrendingUp}
              title="لا توجد دورات صرف معتمدة حتى الآن"
              description="ستظهر حركة الصرف الشهري تلقائياً بعد اعتماد أول دورة"
              compact
            />
          </div>
        ) : isMounted ? (
          <ResponsiveContainer width="100%" height={224}>
            {spendingMode === 'area' ? (
              <AreaChart
                data={monthlySpendingData}
                margin={{ top: 10, right: 10, left: -8, bottom: 2 }}
              >
                <defs>
                  <linearGradient id={areaGradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#005756" stopOpacity={0.14} />
                    <stop offset="100%" stopColor="#005756" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#f1f5f9"
                />
                <XAxis
                  dataKey="axisMonthLabel"
                  interval="preserveStartEnd"
                  minTickGap={18}
                  padding={{ left: isSinglePoint ? 40 : 12, right: isSinglePoint ? 40 : 12 }}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                  tickMargin={8}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={42}
                  tickFormatter={(val: number) =>
                    val >= 1000 ? `${(val / 1000).toFixed(0)}k` : `${val}`
                  }
                />
                <Tooltip
                  content={<SpendingCustomTooltip />}
                  cursor={{
                    stroke: '#cbd5e1',
                    strokeWidth: 1,
                    strokeDasharray: '4 4',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="assessedNeed"
                  name="الاحتياج المقدر"
                  stroke="#94a3b8"
                  strokeWidth={1.75}
                  strokeDasharray="4 4"
                  fill="none"
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={500}
                  dot={
                    isSinglePoint
                      ? { r: 4, fill: '#94a3b8', stroke: '#ffffff', strokeWidth: 1.5 }
                      : false
                  }
                  activeDot={{
                    r: 3.5,
                    fill: '#94a3b8',
                    stroke: '#ffffff',
                    strokeWidth: 1.5,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="disbursedAmount"
                  name="المنصرف المعتمد"
                  stroke="#005756"
                  strokeWidth={2.25}
                  fill={`url(#${areaGradientId})`}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={600}
                  dot={
                    isSinglePoint
                      ? { r: 5.5, fill: '#005756', stroke: '#ffffff', strokeWidth: 2 }
                      : false
                  }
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
                margin={{ top: 10, right: 10, left: -8, bottom: 2 }}
                barCategoryGap={isSinglePoint ? '40%' : '28%'}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#f1f5f9"
                />
                <XAxis
                  dataKey="axisMonthLabel"
                  interval="preserveStartEnd"
                  minTickGap={18}
                  padding={{ left: isSinglePoint ? 36 : 12, right: isSinglePoint ? 36 : 12 }}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                  tickMargin={8}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={42}
                  tickFormatter={(val: number) =>
                    val >= 1000 ? `${(val / 1000).toFixed(0)}k` : `${val}`
                  }
                />
                <Tooltip
                  content={<SpendingCustomTooltip />}
                  cursor={{ fill: 'rgba(0, 87, 86, 0.04)' }}
                />
                <Bar
                  dataKey="maxValue"
                  name="المنصرف مقابل الاحتياج"
                  maxBarSize={isSinglePoint ? 44 : 28}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={450}
                  shape={<OverlayCapsuleShape />}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        ) : (
          <div className="w-full h-[224px] rounded-xl bg-slate-50/70" />
        )}
      </div>

      {/* Unified Calm Hairline Footer */}
      <div className="mt-auto pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs tabular-nums">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] text-slate-500">متوسط الصرف:</span>
            {spendingSummary.hasData ? (
              <MoneyDisplay
                amount={spendingSummary.averageMonthlySpending}
                size="xs"
                variant="teal"
                numberClassName="text-xs font-bold"
              />
            ) : (
              <span className="text-xs font-semibold text-slate-400">—</span>
            )}
          </div>

          <span
            aria-hidden="true"
            className="hidden sm:inline-block h-3 w-px bg-slate-200/80"
          />

          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] text-slate-500">الدورات المعتمدة:</span>
            <strong className="text-xs font-semibold text-slate-800 whitespace-nowrap">
              {formatCyclesCountArabic(spendingSummary.approvedCount)}
            </strong>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveSection('allocation')}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#005756] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
        >
          <span>سجل دورات الصرف</span>
          <ChevronLeft size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
