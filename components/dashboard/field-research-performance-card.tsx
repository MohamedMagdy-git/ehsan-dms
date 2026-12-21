'use client';

import React, { useMemo, useState } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { ChevronDown, ChevronLeft, ClipboardList } from 'lucide-react';
import { useApp } from '@/context/app-context';
import {
  CASE_STATUS_META,
  normalizeCaseStatus,
  type CanonicalCaseStatus,
} from '@/lib/case-status';
import { EmptyState } from '@/components/shared/empty-state';

type CasesBreakdownDimension = 'researcher' | 'district';

interface FieldResearchPerformancePoint {
  name: string;
  approvedCases: number;
  needsUpdateCases: number;
  pendingReviewCases: number;
  needsRevisionCases: number;
  draftCases: number;
  completedVisits: number;
  totalCases: number;
  completionRate: number;
}

type PerformanceStatusId = Exclude<CanonicalCaseStatus, 'deleted'>;

function extractTextColorToken(colorClassName: string): string {
  return (
    colorClassName
      .split(/\s+/)
      .find((cls) => cls.startsWith('text-')) || 'text-slate-700'
  );
}

const STATUS_SEGMENTS: ReadonlyArray<{
  id: PerformanceStatusId;
  key:
    | 'approvedCases'
    | 'needsUpdateCases'
    | 'pendingReviewCases'
    | 'needsRevisionCases'
    | 'draftCases';
  label: string;
  colorClassName: string;
  textClassName: string;
  barClassName: string;
  dotClassName: string;
  badgeHoverBgClassName: string;
  badgeHoverTextClassName: string;
}> = [
  {
    id: 'approved',
    key: 'approvedCases',
    label: CASE_STATUS_META.approved.label,
    colorClassName: CASE_STATUS_META.approved.colorClassName,
    textClassName: extractTextColorToken(CASE_STATUS_META.approved.colorClassName),
    barClassName: 'bg-[#005756]',
    dotClassName: 'bg-[#005756]',
    badgeHoverBgClassName:
      'group-hover:bg-[var(--brand-tint)] group-focus-visible:bg-[var(--brand-tint)]',
    badgeHoverTextClassName:
      'group-hover:text-[var(--brand-primary)] group-focus-visible:text-[var(--brand-primary)]',
  },
  {
    id: 'needs_update',
    key: 'needsUpdateCases',
    label: CASE_STATUS_META.needs_update.label,
    colorClassName: CASE_STATUS_META.needs_update.colorClassName,
    textClassName: extractTextColorToken(CASE_STATUS_META.needs_update.colorClassName),
    barClassName: 'bg-amber-500',
    dotClassName: 'bg-amber-500',
    badgeHoverBgClassName:
      'group-hover:bg-amber-50 group-focus-visible:bg-amber-50',
    badgeHoverTextClassName:
      'group-hover:text-amber-700 group-focus-visible:text-amber-700',
  },
  {
    id: 'pending_review',
    key: 'pendingReviewCases',
    label: CASE_STATUS_META.pending_review.label,
    colorClassName: CASE_STATUS_META.pending_review.colorClassName,
    textClassName: extractTextColorToken(CASE_STATUS_META.pending_review.colorClassName),
    barClassName: 'bg-slate-500',
    dotClassName: 'bg-slate-500',
    badgeHoverBgClassName:
      'group-hover:bg-slate-100 group-focus-visible:bg-slate-100',
    badgeHoverTextClassName:
      'group-hover:text-slate-700 group-focus-visible:text-slate-700',
  },
  {
    id: 'needs_revision',
    key: 'needsRevisionCases',
    label: CASE_STATUS_META.needs_revision.label,
    colorClassName: CASE_STATUS_META.needs_revision.colorClassName,
    textClassName: extractTextColorToken(CASE_STATUS_META.needs_revision.colorClassName),
    barClassName: 'bg-amber-300',
    dotClassName: 'bg-amber-300',
    badgeHoverBgClassName:
      'group-hover:bg-amber-50 group-focus-visible:bg-amber-50',
    badgeHoverTextClassName:
      'group-hover:text-amber-700 group-focus-visible:text-amber-700',
  },
  {
    id: 'draft',
    key: 'draftCases',
    label: CASE_STATUS_META.draft.label,
    colorClassName: CASE_STATUS_META.draft.colorClassName,
    textClassName: extractTextColorToken(CASE_STATUS_META.draft.colorClassName),
    barClassName: 'bg-slate-300',
    dotClassName: 'bg-slate-300',
    badgeHoverBgClassName:
      'group-hover:bg-slate-100 group-focus-visible:bg-slate-100',
    badgeHoverTextClassName:
      'group-hover:text-slate-500 group-focus-visible:text-slate-500',
  },
];

function formatVisitsCountArabic(count: number): string {
  const safe = Math.max(0, Math.round(count));
  if (safe === 0) return '0 زيارة';
  if (safe === 1) return 'زيارة واحدة';
  if (safe === 2) return 'زيارتان';
  if (safe >= 3 && safe <= 10) return `${safe} زيارات`;
  return `${safe} زيارة`;
}

export function FieldResearchPerformanceCard() {
  const { cases, visits, setActiveSection } = useApp();
  const prefersReducedMotion = useReducedMotion();
  const [casesDimension, setCasesDimension] =
    useState<CasesBreakdownDimension>('researcher');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [highlightedStatus, setHighlightedStatus] =
    useState<PerformanceStatusId | null>(null);

  const performanceRows = useMemo<FieldResearchPerformancePoint[]>(() => {
    const groups = new Map<
      string,
      {
        approvedCases: number;
        needsUpdateCases: number;
        pendingReviewCases: number;
        needsRevisionCases: number;
        draftCases: number;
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
        approvedCases: 0,
        needsUpdateCases: 0,
        pendingReviewCases: 0,
        needsRevisionCases: 0,
        draftCases: 0,
        totalCases: 0,
        completedVisits: 0,
      };

      current.totalCases += 1;
      if (canonical === 'approved') {
        current.approvedCases += 1;
      } else if (canonical === 'needs_update') {
        current.needsUpdateCases += 1;
      } else if (canonical === 'pending_review') {
        current.pendingReviewCases += 1;
      } else if (canonical === 'needs_revision') {
        current.needsRevisionCases += 1;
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
      .map(([name, stats]) => ({
        name,
        approvedCases: stats.approvedCases,
        needsUpdateCases: stats.needsUpdateCases,
        pendingReviewCases: stats.pendingReviewCases,
        needsRevisionCases: stats.needsRevisionCases,
        draftCases: stats.draftCases,
        completedVisits: stats.completedVisits,
        totalCases: stats.totalCases,
        completionRate:
          stats.totalCases > 0
            ? Math.round((stats.approvedCases / stats.totalCases) * 100)
            : 0,
      }))
      .sort(
        (a, b) =>
          b.approvedCases - a.approvedCases || b.totalCases - a.totalCases
      )
      .slice(0, 6);
  }, [cases, visits, casesDimension]);

  const maxRowTotal = useMemo(
    () => Math.max(...performanceRows.map((row) => row.totalCases), 1),
    [performanceRows]
  );

  const visibleStatusCounts = useMemo<Record<PerformanceStatusId, number>>(() => {
    const totals: Record<PerformanceStatusId, number> = {
      approved: 0,
      needs_update: 0,
      pending_review: 0,
      needs_revision: 0,
      draft: 0,
    };
    for (const row of performanceRows) {
      totals.approved += row.approvedCases;
      totals.needs_update += row.needsUpdateCases;
      totals.pending_review += row.pendingReviewCases;
      totals.needs_revision += row.needsRevisionCases;
      totals.draft += row.draftCases;
    }
    return totals;
  }, [performanceRows]);

  const summary = useMemo(() => {
    const activeCases = cases.filter(
      (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) !== 'deleted'
    );
    const approvedCount = activeCases.filter(
      (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'approved'
    ).length;
    const totalActiveCount = activeCases.length;
    const rate =
      totalActiveCount > 0
        ? Math.round((approvedCount / totalActiveCount) * 100)
        : null;

    return {
      approvedCount,
      totalActiveCount,
      totalVisitsCount: visits.length,
      rate,
    };
  }, [cases, visits]);

  const handleDimensionChange = (next: CasesBreakdownDimension) => {
    if (next === casesDimension) return;
    setCasesDimension(next);
    setExpandedKey(null);
    setHoveredKey(null);
    setHighlightedStatus(null);
  };

  return (
    <div className="p-5 sm:p-6 bg-white rounded-xl border border-slate-200/80 shadow-none flex flex-col gap-4 h-full min-w-0">
      {/* Header: Clean Title + Dimension Toggle (no bordered icon box, no duplicate links) */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-900 tracking-tight leading-snug">
            أداء البحث الميداني
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
            متابعة الزيارات واعتماد الحالات
          </p>
        </div>

        <LayoutGroup id="field-research-dimension-toggle">
          <div
            role="tablist"
            aria-label="تصنيف أداء البحث الميداني"
            className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-full sm:w-auto shrink-0"
          >
            {(
              [
                { id: 'researcher', label: 'حسب الباحث' },
                { id: 'district', label: 'حسب المنطقة' },
              ] as const
            ).map((option) => {
              const isActive = casesDimension === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleDimensionChange(option.id)}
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
                          : 'field-research-dimension-pill'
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

      {/* Hero KPI + Calm Approved Pill */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          {summary.rate !== null ? (
            <span className="text-2xl sm:text-[26px] font-bold text-slate-900 leading-none tracking-tight tabular-nums">
              {summary.rate}%
            </span>
          ) : (
            <span className="text-2xl sm:text-[26px] font-bold text-slate-300 leading-none tabular-nums">
              —
            </span>
          )}

          {summary.totalActiveCount > 0 && (
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold tabular-nums whitespace-nowrap ${
                summary.approvedCount > 0
                  ? 'bg-[#005756]/10 text-[#005756]'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {summary.approvedCount} من {summary.totalActiveCount} معتمدة
            </span>
          )}
        </div>

        {/* Canonical Status Legend with Zero-CLS Dot-to-Badge Morph */}
        <div
          className="flex flex-wrap items-center gap-x-1 gap-y-1 text-[11px]"
          onMouseLeave={() => setHighlightedStatus(null)}
        >
          {STATUS_SEGMENTS.map((seg) => {
            const count = visibleStatusCounts[seg.id];
            const isActive = count > 0;
            const isHighlighted = highlightedStatus === seg.id;
            const isDimmed = highlightedStatus !== null && !isHighlighted;
            const [metaBgClass] = seg.colorClassName.split(/\s+/);

            return (
              <button
                key={seg.id}
                type="button"
                aria-pressed={isHighlighted}
                onMouseEnter={() => {
                  if (isActive) setHighlightedStatus(seg.id);
                }}
                onMouseLeave={() => setHighlightedStatus(null)}
                onFocus={() => {
                  if (isActive) setHighlightedStatus(seg.id);
                }}
                onBlur={() => setHighlightedStatus(null)}
                onClick={() => {
                  if (!isActive) return;
                  setHighlightedStatus((prev) =>
                    prev === seg.id ? null : seg.id
                  );
                }}
                className={`group relative inline-flex items-center h-6 max-w-full py-0 ps-4 pe-2.5 border-0 bg-transparent rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 transition-opacity duration-[230ms] motion-reduce:transition-none ${
                  isActive ? 'cursor-pointer' : 'cursor-default'
                } ${isDimmed ? 'opacity-50' : 'opacity-100'}`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-1/2 -translate-y-1/2 rounded-full pointer-events-none ${
                    isActive
                      ? `transition-all duration-[230ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                          isHighlighted
                            ? `start-1.5 w-[calc(100%-6px)] h-6 ${metaBgClass}`
                            : `start-0 h-2 w-2 ${seg.dotClassName} group-hover:start-1.5 group-hover:w-[calc(100%-6px)] group-hover:h-6 group-focus-visible:start-1.5 group-focus-visible:w-[calc(100%-6px)] group-focus-visible:h-6 ${seg.badgeHoverBgClassName}`
                        }`
                      : `start-0 h-2 w-2 ${seg.dotClassName} opacity-35`
                  }`}
                />
                <span
                  className={`relative z-10 text-[11px] truncate whitespace-nowrap transition-colors duration-[230ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                    isActive
                      ? isHighlighted
                        ? `font-medium ${seg.textClassName}`
                        : `font-medium text-slate-600 ${seg.badgeHoverTextClassName}`
                      : 'font-normal text-slate-400'
                  }`}
                >
                  {seg.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Horizontal Segmented Capsule Rows (Unified Height) */}
      <div
        className={`flex-1 min-h-[180px] sm:min-h-[200px] w-full flex flex-col ${
          performanceRows.length === 0 ? 'justify-center' : 'justify-start'
        }`}
      >
        {performanceRows.length === 0 ? (
          <div className="w-full py-4">
            <EmptyState
              icon={ClipboardList}
              title="لا توجد بيانات بحث ميداني بعد"
              description="سجّل أول حالة وزيارة ميدانية لمتابعة الأداء"
              compact
            />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {performanceRows.map((row) => {
              const rowKey = `${casesDimension}:${row.name}`;
              const isExpanded = expandedKey === rowKey;
              const isHovered = hoveredKey === rowKey;
              const volumePercent = Math.max(
                (row.totalCases / maxRowTotal) * 100,
                14
              );

              return (
                <div
                  key={rowKey}
                  className="relative py-1 first:pt-0 last:pb-0"
                  onMouseEnter={() => setHoveredKey(rowKey)}
                  onMouseLeave={() => setHoveredKey((prev) => (prev === rowKey ? null : prev))}
                >
                  {/* Desktop Calm Hover Tooltip (hidden when row is already expanded) */}
                  {isHovered && !isExpanded && (
                    <div
                      dir="rtl"
                      role="tooltip"
                      className="hidden sm:block pointer-events-none absolute left-2 -top-2 -translate-y-full z-20 bg-white border border-slate-200/90 rounded-xl shadow-[0_8px_24px_rgba(15,23,42,0.08)] p-2.5 text-[11px] min-w-[200px] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-100">
                        <span className="font-bold text-slate-900 truncate max-w-[130px]">
                          {row.name}
                        </span>
                        <span className="font-bold text-[#005756] tabular-nums shrink-0">
                          {row.completionRate}%
                        </span>
                      </div>
                      <div className="space-y-1 tabular-nums">
                        {STATUS_SEGMENTS.map((seg) => {
                          const count = row[seg.key];
                          if (count === 0) return null;
                          return (
                            <div
                              key={seg.key}
                              className="flex items-center justify-between gap-3"
                            >
                              <span className="inline-flex items-center gap-1.5 text-slate-600">
                                <span
                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${seg.barClassName}`}
                                />
                                <span>{seg.label}</span>
                              </span>
                              <strong className={`font-semibold ${seg.textClassName}`}>
                                {count}
                              </strong>
                            </div>
                          );
                        })}
                        <div className="pt-1 border-t border-slate-100 flex items-center justify-between gap-3 text-slate-500">
                          <span>زيارات موثقة</span>
                          <strong className="font-semibold text-slate-700">
                            {row.completedVisits}
                          </strong>
                        </div>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() =>
                      setExpandedKey((prev) => (prev === rowKey ? null : rowKey))
                    }
                    className={`w-full text-right rounded-xl px-2.5 py-2.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 ${
                      isExpanded ? 'bg-slate-50/90' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    {/* Top Row: Name + Separate Visits Tag (Right) | Completion % + Fraction + Chevron (Left) */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {row.name}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500 tabular-nums whitespace-nowrap shrink-0">
                          {formatVisitsCountArabic(row.completedVisits)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                        <span className="text-xs font-bold text-[#005756]">
                          {row.completionRate}%
                        </span>
                        <span className="text-[11px] text-slate-400">
                          ({row.approvedCases}/{row.totalCases})
                        </span>
                        <ChevronDown
                          size={13}
                          aria-hidden="true"
                          className={`text-slate-400 transition-transform duration-200 motion-reduce:transition-none ${
                            isExpanded ? 'rotate-180 text-slate-600' : ''
                          }`}
                        />
                      </div>
                    </div>

                    {/* Horizontal Segmented Capsule on Full-Width Track */}
                    <div className="mt-2 h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <motion.div
                        initial={prefersReducedMotion ? false : { width: 0 }}
                        animate={{ width: `${volumePercent}%` }}
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
                        }
                        className="h-full rounded-full overflow-hidden flex"
                      >
                        {STATUS_SEGMENTS.map((seg) => {
                          const count = row[seg.key];
                          if (count <= 0) return null;
                          const share = (count / row.totalCases) * 100;
                          const isDimmed =
                            highlightedStatus !== null &&
                            highlightedStatus !== seg.id;
                          return (
                            <span
                              key={seg.key}
                              style={{ width: `${share}%` }}
                              className={`h-full ${seg.barClassName} border-l border-white/80 last:border-l-0 transition-[width,opacity] duration-[230ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                                isDimmed ? 'opacity-25' : 'opacity-100'
                              }`}
                            />
                          );
                        })}
                      </motion.div>
                    </div>

                    {/* Expandable Quiet Detail Strip */}
                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
                        isExpanded
                          ? 'grid-rows-[1fr] opacity-100'
                          : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="pt-2.5 mt-2.5 border-t border-slate-200/60 flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
                          {STATUS_SEGMENTS.map((seg) => {
                            const count = row[seg.key];
                            const isDimmed =
                              highlightedStatus !== null &&
                              highlightedStatus !== seg.id;
                            return (
                              <span
                                key={seg.key}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full whitespace-nowrap transition-opacity duration-[230ms] motion-reduce:transition-none ${
                                  count > 0
                                    ? `${seg.colorClassName} font-semibold`
                                    : 'bg-slate-50 text-slate-400 font-normal'
                                } ${isDimmed ? 'opacity-40' : 'opacity-100'}`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                    count > 0 ? seg.dotClassName : 'bg-slate-200'
                                  }`}
                                />
                                <span>{seg.label}</span>
                                <span className="font-bold">{count}</span>
                              </span>
                            );
                          })}
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 whitespace-nowrap text-slate-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                            <span>زيارات موثقة</span>
                            <strong className="font-semibold text-slate-800">
                              {row.completedVisits}
                            </strong>
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}

            {performanceRows.length === 1 && (
              <p className="text-[11px] text-slate-400 text-center pt-3">
                {casesDimension === 'researcher'
                  ? 'عند إسناد حالات لباحثين آخرين ستظهر المقارنة هنا تلقائياً'
                  : 'عند تسجيل حالات في مناطق أخرى ستظهر المقارنة هنا تلقائياً'}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Unified Calm Hairline Footer */}
      <div className="mt-auto pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs tabular-nums">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] text-slate-500">الملفات المعتمدة:</span>
            <strong className="text-xs font-bold text-[#005756] whitespace-nowrap">
              {summary.approvedCount} من {summary.totalActiveCount}
            </strong>
          </div>

          <span
            aria-hidden="true"
            className="hidden sm:inline-block h-3 w-px bg-slate-200/80"
          />

          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] text-slate-500">الزيارات الموثقة:</span>
            <strong className="text-xs font-semibold text-slate-800 whitespace-nowrap">
              {formatVisitsCountArabic(summary.totalVisitsCount)}
            </strong>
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
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#005756] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
        >
          <span>
            {casesDimension === 'researcher'
              ? 'إدارة فريق البحث'
              : 'سجل الزيارات'}
          </span>
          <ChevronLeft size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
