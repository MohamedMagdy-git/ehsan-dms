'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { BarChart3, ClipboardList, ChevronLeft } from 'lucide-react';
import { useApp } from '@/context/app-context';
import { normalizeCaseStatus } from '@/lib/case-status';
import { EmptyState } from '@/components/shared/empty-state';

type CasesBreakdownDimension = 'researcher' | 'district';

interface FieldResearchPerformancePoint {
  name: string;
  shortName: string;
  completedCases: number;
  pendingReviewCases: number;
  draftCases: number;
  completedVisits: number;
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

function formatCompactAxisLabel(
  rawName: string,
  dimension: CasesBreakdownDimension
): string {
  if (dimension === 'researcher') {
    const withoutTitle = rawName.replace(/^(أ\.|م\.|د\.)\s*/u, '').trim();
    const parts = withoutTitle.split(/\s+/);
    if (parts.length >= 2) {
      const compact = `${parts[0]} ${parts[parts.length - 1]}`;
      return compact.length > 13 ? parts[0] : compact;
    }
    return withoutTitle.slice(0, 12);
  }

  const parenMatch = /\(([^)]+)\)/.exec(rawName);
  const baseDistrict = parenMatch ? parenMatch[1].trim() : rawName.trim();
  return baseDistrict.length > 13
    ? `${baseDistrict.slice(0, 12)}…`
    : baseDistrict;
}

interface CasesTooltipPayloadItem {
  name: string;
  value: number;
  dataKey: string;
  color: string;
  payload: FieldResearchPerformancePoint;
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
      className="bg-white border border-slate-200 rounded-xl p-2.5 sm:p-3 text-xs space-y-2 min-w-[205px] sm:min-w-[225px] max-w-[260px]"
    >
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
        <span className="font-bold text-slate-900 truncate">{point.name}</span>
        <span className="text-[10px] sm:text-[11px] font-semibold text-[#005756] tabular-nums shrink-0">
          إنجاز {point.completionRate}%
        </span>
      </div>

      <div className="space-y-1.5 tabular-nums text-[11px] sm:text-xs">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="w-2 h-2 rounded-xs bg-[#005756] shrink-0" />
            <span>حالات معتمدة:</span>
          </span>
          <strong className="text-[#005756] font-bold">
            {point.completedCases}
          </strong>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="w-2 h-2 rounded-xs bg-slate-600 shrink-0" />
            <span>قيد المراجعة:</span>
          </span>
          <strong className="text-slate-800 font-semibold">
            {point.pendingReviewCases}
          </strong>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="w-2 h-2 rounded-xs bg-slate-300 shrink-0" />
            <span>تحت البحث (مسودة):</span>
          </span>
          <strong className="text-slate-700 font-semibold">
            {point.draftCases}
          </strong>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="w-2 h-2 rounded-xs bg-slate-400 shrink-0" />
            <span>زيارات موثقة:</span>
          </span>
          <strong className="text-slate-800 font-semibold">
            {point.completedVisits}
          </strong>
        </div>
      </div>
    </div>
  );
}

export function FieldResearchPerformanceCard() {
  const { cases, visits, setActiveSection } = useApp();
  const isMounted = useIsClientMounted();
  const [casesDimension, setCasesDimension] =
    useState<CasesBreakdownDimension>('researcher');

  const completedCasesData = useMemo<FieldResearchPerformancePoint[]>(() => {
    const groups = new Map<
      string,
      {
        completedCases: number;
        pendingReviewCases: number;
        draftCases: number;
        totalCases: number;
        completedVisits: number;
      }
    >();

    cases.forEach((c) => {
      const rawStatus = String(c.status || '').trim();
      const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
      if (canonical === 'deleted') return;

      const rawKey =
        casesDimension === 'researcher'
          ? c.assignedResearcher || 'غير معين'
          : c.district || 'نطاق عام';
      const key = rawKey.trim();

      const current = groups.get(key) || {
        completedCases: 0,
        pendingReviewCases: 0,
        draftCases: 0,
        totalCases: 0,
        completedVisits: 0,
      };

      current.totalCases += 1;
      if (canonical === 'approved') {
        current.completedCases += 1;
      } else if (canonical === 'pending_review' || rawStatus === 'in_review') {
        current.pendingReviewCases += 1;
      } else {
        current.draftCases += 1;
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
        const completionRate =
          stats.totalCases > 0
            ? Math.round((stats.completedCases / stats.totalCases) * 100)
            : 0;

        return {
          name,
          shortName: formatCompactAxisLabel(name, casesDimension),
          completedCases: stats.completedCases,
          pendingReviewCases: stats.pendingReviewCases,
          draftCases: stats.draftCases,
          completedVisits: stats.completedVisits,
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
    <div className="p-4 sm:p-5 md:p-6 bg-white rounded-xl border border-slate-200/80 shadow-none space-y-3.5 sm:space-y-4 flex flex-col justify-between">
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="p-2 rounded-xl bg-slate-50 text-slate-400 border border-slate-200/80 shrink-0 mt-0.5">
                <BarChart3 className="w-4 h-4 text-slate-400 shrink-0" />
              </span>
              <div className="min-w-0">
                <h3 className="text-[13px] sm:text-sm font-bold text-slate-900 tracking-tight leading-snug">
                  أداء البحث الميداني
                </h3>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 leading-relaxed">
                  متابعة الزيارات واعتماد الحالات
                </p>
              </div>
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
              className="sm:hidden inline-flex items-center gap-0.5 text-[11px] text-[#005756] font-semibold hover:underline cursor-pointer shrink-0 mt-1"
            >
              <span>
                {casesDimension === 'researcher'
                  ? 'إدارة فريق البحث'
                  : 'سجل الزيارات'}
              </span>
              <ChevronLeft size={13} />
            </button>
          </div>

          <div
            role="group"
            aria-label="تصنيف إحصائيات الحالات المنجزة"
            className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-full sm:w-auto shrink-0"
          >
            <button
              type="button"
              onClick={() => setCasesDimension('researcher')}
              className={`px-2.5 py-1.5 sm:py-1 text-xs sm:text-[11px] font-semibold rounded-md transition-colors cursor-pointer text-center ${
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
              className={`px-2.5 py-1.5 sm:py-1 text-xs sm:text-[11px] font-semibold rounded-md transition-colors cursor-pointer text-center ${
                casesDimension === 'district'
                  ? 'bg-white text-slate-900 border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              حسب المنطقة
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-600 pt-0.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-xs bg-[#005756] inline-block shrink-0" />
              <span>حالات معتمدة</span>
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-xs bg-slate-600 inline-block shrink-0" />
              <span>قيد المراجعة</span>
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-xs bg-slate-300 inline-block shrink-0" />
              <span>تحت البحث (مسودة)</span>
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-xs bg-slate-400 inline-block shrink-0" />
              <span>زيارات موثقة</span>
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
            className="hidden sm:inline-flex text-xs text-[#005756] font-semibold hover:underline items-center gap-1 cursor-pointer shrink-0"
          >
            <span>
              {casesDimension === 'researcher'
                ? 'إدارة فريق البحث'
                : 'سجل الزيارات'}
            </span>
            <ChevronLeft size={14} />
          </button>
        </div>
      </div>

      <div className="h-52 sm:h-64 w-full pt-1 sm:pt-2" dir="ltr">
        {completedCasesData.length === 0 ? (
          <div
            dir="rtl"
            className="w-full h-full rounded-xl bg-slate-50/70 border border-slate-200/70 flex items-center justify-center"
          >
            <EmptyState
              icon={ClipboardList}
              title="لا توجد بيانات بحث ميداني بعد"
              description="سجّل أول حالة وزيارة ميدانية لمتابعة الأداء"
              compact
            />
          </div>
        ) : isMounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={completedCasesData}
              margin={{ top: 8, right: 8, left: -10, bottom: 0 }}
              barGap={2}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />
              <XAxis
                dataKey="shortName"
                interval="preserveStartEnd"
                minTickGap={18}
                padding={{ left: 8, right: 8 }}
                tick={{ fill: '#64748b', fontSize: 10 }}
                axisLine={{ stroke: '#e2e8f0' }}
                tickLine={false}
                tickMargin={6}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: '#64748b', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={30}
              />
              <Tooltip
                content={<CasesCustomTooltip />}
                cursor={{ fill: 'rgba(0, 87, 86, 0.05)' }}
              />
              <Bar
                dataKey="completedCases"
                name="حالات معتمدة"
                fill="#005756"
                radius={[4, 4, 0, 0]}
                maxBarSize={14}
              />
              <Bar
                dataKey="pendingReviewCases"
                name="قيد المراجعة"
                fill="#475569"
                radius={[4, 4, 0, 0]}
                maxBarSize={14}
              />
              <Bar
                dataKey="draftCases"
                name="تحت البحث (مسودة)"
                fill="#cbd5e1"
                radius={[4, 4, 0, 0]}
                maxBarSize={14}
              />
              <Bar
                dataKey="completedVisits"
                name="زيارات موثقة"
                fill="#94a3b8"
                radius={[4, 4, 0, 0]}
                maxBarSize={14}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="w-full h-full rounded-xl bg-slate-50 border border-slate-100" />
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5 p-2.5 sm:p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 text-xs tabular-nums">
        <div className="col-span-2 sm:col-span-1 flex items-center justify-between sm:block pb-2 sm:pb-0 border-b sm:border-b-0 border-slate-200/70">
          <span className="text-[11px] text-slate-600 sm:text-slate-500 font-medium sm:font-normal block">
            الملفات المعتمدة
          </span>
          <span className="text-xs sm:text-sm font-bold text-[#005756] sm:mt-1 block">
            {casesCompletionSummary.completedCount} من{' '}
            {casesCompletionSummary.totalActiveCount} أسرة
          </span>
        </div>

        <div className="pt-0.5 sm:pt-0 sm:border-r border-slate-200/70 sm:pr-3">
          <span className="text-[11px] text-slate-500 block">
            نسبة الحسم والاعتماد
          </span>
          <span className="text-xs sm:text-sm font-bold text-slate-900 mt-1 block">
            {casesCompletionSummary.rate}%
          </span>
        </div>

        <div className="pt-0.5 sm:pt-0 border-r border-slate-200/70 pr-2.5 sm:pr-3">
          <span className="text-[11px] text-slate-500 block">
            الزيارات الميدانية الموثقة
          </span>
          <span className="text-xs sm:text-sm font-bold text-slate-900 mt-1 block">
            {casesCompletionSummary.totalVisitsCount === 1
              ? 'زيارة واحدة'
              : casesCompletionSummary.totalVisitsCount === 2
              ? 'زيارتان'
              : casesCompletionSummary.totalVisitsCount >= 3 &&
                casesCompletionSummary.totalVisitsCount <= 10
              ? `${casesCompletionSummary.totalVisitsCount} زيارات`
              : `${casesCompletionSummary.totalVisitsCount} زيارة`}
          </span>
        </div>
      </div>
    </div>
  );
}
