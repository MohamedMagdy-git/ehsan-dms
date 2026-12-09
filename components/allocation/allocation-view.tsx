'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, LayoutGroup, useReducedMotion } from 'motion/react';
import { useApp } from '@/context/app-context';
import { useToast } from '@/context/toast-context';
import {
  doesDraftAllocationNeedSync,
  formatAllocationCycleDropdownLabel,
} from '@/services/allocation-engine';
import { calculateCaseAssessment, getDataUpdateIntervalDays } from '@/services/scoring-engine';
import {
  Calendar,
  CheckCircle2,
  FileSpreadsheet,
  RefreshCw,
  Ban,
  Check,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Unlock,
  X,
  Clock,
  Tag,
  Search,
  ChevronDown,
  Plus,
  Layers,
  History,
  MessageSquareText,
  FileText,
  MapPin,
  Info,
  Pin,
  Trash2,
  SlidersHorizontal,
  ArrowLeft,
} from 'lucide-react';
import { AllocationItem, PriorityLevel, CaseNote } from '@/types';
import {
  exportMonthlyAllocationToExcel,
  exportQuickFieldDeliveryToExcel,
} from '@/services/excel-export';
import { MoneyDisplay } from '@/components/common/money-display';
import { AmountInput } from '@/components/common/amount-input';
import { NewAllocationCycleModal } from '@/components/allocation/new-allocation-cycle-modal';
import { CustomSelect } from '@/components/ui/custom-select';
import { CASE_STATUS_META } from '@/lib/case-status';
import {
  calculateWaterfallSummary,
  getManualExceptionCandidates,
  getPendingOneTimeProposals,
  isDirectDeductionItem,
  validateAllocationBeforeApproval,
} from '@/lib/allocation-waterfall';
import {
  DeliveryConfirmModal,
  DeliveryConfirmTarget,
} from '@/components/custody/delivery-proof-modal';
import {
  buildCycleCustodyDeliveryItem,
  formatCaseCountArabic,
} from '@/lib/delivery-proof-helpers';

const getPriorityMeta = (priority: PriorityLevel): { label: string; className: string } => {
  switch (priority) {
    case 'critical':
      return { label: 'حالة حرجة', className: 'text-rose-600 font-semibold' };
    case 'high':
      return { label: 'أولوية عالية', className: 'text-slate-700 font-medium' };
    case 'medium':
      return { label: 'أولوية متوسطة', className: 'text-slate-600 font-medium' };
    case 'low':
      return { label: 'أولوية عادية', className: 'text-slate-500 font-normal' };
  }
};

function formatFundedFamiliesLabel(count: number): string {
  if (count === 1) return 'تشمل أسرة واحدة مستحقة';
  if (count === 2) return 'تشمل أسرتين مستحقتين';
  if (count >= 3 && count <= 10) return `تشمل ${count} أسر مستحقة`;
  return `تشمل ${count} أسرة مستحقة`;
}

function formatFundedFamiliesForSummary(count: number): string {
  if (count === 0) return 'لـ 0 أسرة';
  if (count === 1) return 'لأسرة واحدة';
  if (count === 2) return 'لأسرتين';
  if (count >= 3 && count <= 10) return `لـ ${count} أسر`;
  return `لـ ${count} أسرة`;
}

function formatApprovedCyclesCount(count: number): string {
  if (count === 1) return 'دورة واحدة معتمدة';
  if (count === 2) return 'دورتان معتمدتان';
  if (count >= 3 && count <= 10) return `${count} دورات معتمدة`;
  return `${count} دورة معتمدة`;
}

function formatRecordedVisitsCount(count: number): string {
  if (count === 1) return 'زيارة واحدة مسجلة';
  if (count === 2) return 'زيارتان مسجلتان';
  if (count >= 3 && count <= 10) return `${count} زيارات مسجلة`;
  return `${count} زيارة مسجلة`;
}

function getConciseAllocationReason(item: AllocationItem): {
  summary: string;
  detail: string;
  toneClass: string;
} {
  if (item.isExcluded) {
    return {
      summary: 'مستبعدة من الدفعة',
      detail: item.exclusionReason
        ? item.exclusionReason.trim()
        : 'استبعاد مؤقت من دورة الصرف الحالية',
      toneClass: 'text-slate-500',
    };
  }

  if (item.isVisitOverdue) {
    return {
      summary: 'موقوفة لحين التحديث',
      detail: 'تجاوزت المدة المقررة لتحديث البحث الميداني',
      toneClass: 'text-amber-700',
    };
  }

  const raw = (item.deductionReason || item.reasoning || '').trim();

  if (item.itemNature === 'manual_exception') {
    const cleanReason = raw.replace(/^استثناء يدوي\s*:\s*/i, '').trim();
    return {
      summary: 'استثناء يدوي معتمد',
      detail: cleanReason || 'إدراج استثنائي معتمد يُخصم من السقف',
      toneClass: 'text-amber-800',
    };
  }

  if (item.itemNature === 'one_time_emergency') {
    const cleanReason = raw.replace(/^طارئ مقطوع\s*:\s*/i, '').trim();
    return {
      summary: 'صرف طارئ مقطوع',
      detail: cleanReason || 'صرف طارئ لمرة واحدة بتوصية الباحث',
      toneClass: 'text-amber-800',
    };
  }

  if (item.isManuallyAdjusted) {
    return {
      summary: 'معدّل يدوياً',
      detail: 'تم تعديل قيمة الصرف يدوياً من الإدارة',
      toneClass: 'text-slate-700',
    };
  }

  if (raw.includes('لا توجد ميزانية متبقية')) {
    return {
      summary: 'خارج السقف المتاح',
      detail: 'نفاد الميزانية بعد تغطية الحالات الأعلى أولوية',
      toneClass: 'text-slate-500',
    };
  }

  if (raw.includes('تغطية كاملة')) {
    if (item.financialGap > item.approvedAmount && item.approvedAmount > 0) {
      return {
        summary: 'مقيدة بسقف الفئة',
        detail: 'تم الالتزام بسقف الفئة المعتمد للدورة',
        toneClass: 'text-slate-700',
      };
    }
    return {
      summary: 'تغطية كاملة للعجز',
      detail:
        item.priority === 'critical'
          ? 'تغطية كاملة لفجوة العجز وفق الأولوية القصوى'
          : 'تغطية كاملة لفجوة العجز وفق الأولوية',
      toneClass: 'text-slate-700',
    };
  }

  if (raw.includes('تغطية جزئية') || raw.includes('تخصيص جزئي')) {
    return {
      summary: 'تغطية جزئية وفق السقف',
      detail: 'تخصيص جزئي وفق المتبقي من السقف المعتمد',
      toneClass: 'text-slate-600',
    };
  }

  if (raw.includes('منحة استثنائية موحدة')) {
    return {
      summary: 'منحة استثنائية موحدة',
      detail: 'قيمة موحدة معتمدة لجميع الأسر المستحقة',
      toneClass: 'text-slate-700',
    };
  }

  if (raw.includes('توزيع متساوٍ')) {
    return {
      summary: 'توزيع متساوٍ على الأسر',
      detail: 'تقسيم ميزانية الدورة بالتساوي على الأسر',
      toneClass: 'text-slate-700',
    };
  }

  if (raw.includes('دعم شهري دوري')) {
    return {
      summary: 'توزيع نسبي وفق الأولوية',
      detail: 'توزيع نسبي حسب الوزن النسبي للاحتياج',
      toneClass: 'text-slate-600',
    };
  }

  if (raw.includes('توصية الباحث')) {
    return {
      summary: 'وفق توصية الباحث',
      detail: 'تم الاحتساب استناداً لتوصية الباحث الميداني',
      toneClass: 'text-slate-700',
    };
  }

  return {
    summary: 'مخصص وفق الأولوية',
    detail: 'تخصيص تلقائي وفق معايير الأولوية المعتمدة',
    toneClass: 'text-slate-600',
  };
}

function AllocationReasonCell({ item }: { item: AllocationItem }) {
  const { summary, detail, toneClass } = getConciseAllocationReason(item);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [coords, setCoords] = useState<{
    top: number;
    centerX: number;
    arrowOffsetX: number;
    placeBelow: boolean;
  } | null>(null);

  const showTooltip = () => {
    const el = triggerRef.current;
    if (!el || !detail) return;
    const rect = el.getBoundingClientRect();
    const triggerCenterX = rect.left + rect.width / 2;
    const safePadding = 156;
    const clampedCenterX = Math.max(
      safePadding,
      Math.min(window.innerWidth - safePadding, triggerCenterX)
    );
    const placeBelow = rect.top < 72;
    setCoords({
      top: placeBelow ? rect.bottom + 8 : rect.top - 8,
      centerX: clampedCenterX,
      arrowOffsetX: triggerCenterX - clampedCenterX,
      placeBelow,
    });
  };

  const hideTooltip = () => setCoords(null);

  useEffect(() => {
    if (!coords) return;
    const handleScrollOrResize = () => setCoords(null);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [coords]);

  return (
    <div className="relative inline-flex items-center max-w-[205px]">
      <button
        ref={triggerRef}
        type="button"
        onMouseEnter={showTooltip}
        onMouseLeave={hideTooltip}
        onFocus={showTooltip}
        onBlur={hideTooltip}
        className={`group/tip inline-flex items-center gap-1 max-w-full text-right text-[11px] font-medium leading-tight whitespace-nowrap cursor-help focus:outline-hidden ${toneClass}`}
        aria-label={`${summary}: ${detail}`}
      >
        <span className="truncate">{summary}</span>
        {detail && detail !== summary && (
          <Info
            size={12}
            className="text-slate-400 group-hover/tip:text-[var(--brand-primary)] group-focus-visible/tip:text-[var(--brand-primary)] shrink-0 transition-colors"
            aria-hidden="true"
          />
        )}
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {coords && (
              <div
                style={{
                  position: 'fixed',
                  top: coords.top,
                  left: coords.centerX,
                  transform: coords.placeBelow
                    ? 'translate(-50%, 0)'
                    : 'translate(-50%, -100%)',
                }}
                className="z-[100] pointer-events-none"
              >
                <motion.div
                  role="tooltip"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: coords.placeBelow ? -4 : 4, scale: 0.96 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: coords.placeBelow ? -4 : 4, scale: 0.96 }
                  }
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { duration: 0.15, ease: [0.16, 1, 0.3, 1] }
                  }
                  className="relative bg-slate-900 text-white text-xs font-medium px-3 py-1.5 rounded-lg shadow-lg whitespace-nowrap"
                >
                  <span>{detail}</span>
                  <span
                    aria-hidden="true"
                    style={{
                      left: `calc(50% + ${coords.arrowOffsetX}px)`,
                    }}
                    className={`absolute -translate-x-1/2 w-2 h-2 rotate-45 bg-slate-900 ${
                      coords.placeBelow ? '-top-1' : '-bottom-1'
                    }`}
                  />
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}

interface EnrichedVisitEntry {
  id: string;
  visitDate: string;
  visitTypeLabel: string;
  researcherName: string;
  snippet: string;
}

interface ApprovedHistoryEntry {
  id: string;
  batchTitle: string;
  date: string;
  amount: number;
  cycleType: 'regular' | 'exceptional';
}

interface ExpandedCaseDecisionGridProps {
  caseId: string;
  explanationPoints: string[];
  lastVisitDate?: string;
  caseVisits: EnrichedVisitEntry[];
  historyList: ApprovedHistoryEntry[];
  totalApprovedHistory: number;
  notesInfo: { count: number; latestNote?: CaseNote };
  onOpenCaseTab: (caseId: string, tab: 'profile' | 'financials' | 'visits' | 'documents' | 'notes') => void;
}

function ExpandedCaseDecisionGrid({
  caseId,
  explanationPoints,
  lastVisitDate,
  caseVisits,
  historyList,
  totalApprovedHistory,
  notesInfo,
  onOpenCaseTab,
}: ExpandedCaseDecisionGridProps) {
  const visibleExplanationPoints = explanationPoints.slice(0, 4);
  const remainingExplanationPoints = Math.max(0, explanationPoints.length - 4);
  const resolvedLastVisitDate = caseVisits[0]?.visitDate || lastVisitDate;

  return (
    <div className="bg-slate-50/70 px-4 py-4 border-t border-slate-100">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-stretch">
        {/* 1. الكارت الأول (يمين علوي): ملخص ظروف الأسرة */}
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between gap-2.5">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-1.5 min-w-0">
                <FileText size={14} className="text-slate-400 shrink-0" />
                <span className="text-xs font-bold text-slate-700 truncate">
                  ملخص ظروف الأسرة
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenCaseTab(caseId, 'profile')}
                className="text-xs font-medium text-[var(--brand-primary)] hover:underline cursor-pointer shrink-0"
              >
                ملف الحالة
              </button>
            </div>

            {visibleExplanationPoints.length > 0 ? (
              <div className="space-y-1">
                <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside leading-relaxed tabular-nums">
                  {visibleExplanationPoints.map((point, idx) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
                {remainingExplanationPoints > 0 && (
                  <p className="text-[11px] text-slate-400 tabular-nums pt-0.5">
                    + {remainingExplanationPoints} نقاط أخرى
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-400">لا توجد تفاصيل ظروف مسجلة حالياً</p>
            )}
          </div>

          <div className="text-[11px] text-slate-400 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2 tabular-nums">
            <span>تتحدث تلقائياً مع آخر زيارة معتمدة</span>
            {resolvedLastVisitDate && (
              <span className="tabular-nums shrink-0">{resolvedLastVisitDate}</span>
            )}
          </div>
        </div>

        {/* 2. الكارت الثاني (يسار علوي): سجل الزيارات الميدانية */}
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between gap-2.5">
          <div className="space-y-2.5 flex-1">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-1.5 min-w-0">
                <MapPin size={14} className="text-slate-400 shrink-0" />
                <span className="text-xs font-bold text-slate-700 truncate">
                  سجل الزيارات الميدانية
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenCaseTab(caseId, 'visits')}
                className="text-xs font-medium text-[var(--brand-primary)] hover:underline cursor-pointer shrink-0 tabular-nums"
              >
                كل الزيارات ({caseVisits.length})
              </button>
            </div>

            {caseVisits.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 tabular-nums">
                  <span>{formatRecordedVisitsCount(caseVisits.length)}</span>
                  <span>آخر زيارة: {caseVisits[0].visitDate}</span>
                </div>

                <div className="divide-y divide-slate-100">
                  {caseVisits.slice(0, 3).map((visit) => (
                    <div
                      key={visit.id}
                      className="py-1.5 first:pt-0 last:pb-0 space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="tabular-nums text-[11px] font-medium text-slate-700 shrink-0">
                            {visit.visitDate}
                          </span>
                          {visit.visitTypeLabel && (
                            <>
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-[11px] text-slate-500 truncate">
                                {visit.visitTypeLabel}
                              </span>
                            </>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400 shrink-0 truncate">
                          {visit.researcherName}
                        </span>
                      </div>
                      <p className="line-clamp-1 text-xs text-slate-600">
                        {visit.snippet}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 py-1">
                لا توجد زيارات ميدانية مسجلة بعد
              </p>
            )}
          </div>
        </div>

        {/* 3. الكارت الثالث (يمين سفلي): سجل الصرف السابق */}
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between gap-2.5">
          <div className="space-y-2.5 flex-1">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-1.5 min-w-0">
                <History size={14} className="text-slate-400 shrink-0" />
                <span className="text-xs font-bold text-slate-700 truncate">
                  سجل الصرف السابق
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenCaseTab(caseId, 'financials')}
                className="text-xs font-medium text-[var(--brand-primary)] hover:underline cursor-pointer shrink-0"
              >
                كشف الحساب
              </button>
            </div>

            {historyList.length > 0 ? (
              <div className="space-y-2">
                <div className="text-[11px] text-slate-500 tabular-nums">
                  {formatApprovedCyclesCount(historyList.length)} ·{' '}
                  {totalApprovedHistory.toLocaleString('en-US')} ج.م
                </div>

                <div className="divide-y divide-slate-100">
                  {historyList.slice(0, 3).map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 py-1 text-xs"
                    >
                      <span className="text-slate-700 truncate">
                        {entry.batchTitle}
                      </span>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {entry.date}
                        </span>
                        <span className="font-semibold text-slate-800 tabular-nums">
                          {entry.amount.toLocaleString('en-US')} ج.م
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 py-1">
                لا يوجد سجل صرف سابق لهذه الحالة
              </p>
            )}
          </div>
        </div>

        {/* 4. الكارت الرابع (يسار سفلي): الملاحظات السريعة */}
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between gap-2.5">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-1.5 min-w-0">
                <MessageSquareText size={14} className="text-slate-400 shrink-0" />
                <span className="text-xs font-bold text-slate-700 truncate">
                  الملاحظات السريعة
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenCaseTab(caseId, 'notes')}
                className="text-xs font-medium text-[var(--brand-primary)] hover:underline cursor-pointer shrink-0 tabular-nums"
              >
                كل الملاحظات ({notesInfo.count})
              </button>
            </div>

            {notesInfo.latestNote ? (
              <p className="text-xs text-slate-700 leading-relaxed line-clamp-3">
                {notesInfo.latestNote.content}
              </p>
            ) : (
              <p className="text-xs text-slate-400 py-1">
                لا توجد ملاحظات مسجلة بعد
              </p>
            )}
          </div>

          {notesInfo.latestNote && (
            <div className="text-[11px] text-slate-400 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2 tabular-nums">
              <span className="truncate">{notesInfo.latestNote.authorName}</span>
              <span className="tabular-nums shrink-0">
                {notesInfo.latestNote.createdAt}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AllocationView() {
  const {
    allocations,
    generateOrRefreshAllocation,
    createAllocationCycle,
    syncDraftAllocations,
    updateAllocationBatchConfig,
    updateAllocationItem,
    toggleExcludeItem,
    addDirectDeductionItem,
    removeDirectDeductionItem,
    approveAllocation,
    unlockAllocation,
    currentUserRole,
    currentSessionProfile,
    cases,
    visits,
    researchReports,
    caseNotes,
    scoringConfig,
    permissions,
    openCaseDetails,
    metrics,
    getDeliveredDate,
    deliveredCustodyIds,
    confirmCustodyItemDelivered,
    revertCustodyItemDelivery,
    setActiveSection,
    setReportsTargetPeriod,
  } = useApp();

  // عزل اختيار الدورة محلياً داخل شاشة توزيع الميزانية (Local State) لمنع تسريب الفلتر للصفحة الرئيسية
  const [selectedPeriod, setSelectedPeriod] = useState<string>(() => {
    const entries = Object.entries(allocations);
    if (entries.length === 0) return '2026-10';
    const drafts = entries.filter(([, a]) => a.status === 'draft');
    if (drafts.length > 0) {
      return [...drafts].sort(([, a], [, b]) =>
        (a.periodDate || a.executionDate || a.period).localeCompare(
          b.periodDate || b.executionDate || b.period
        )
      )[0][0];
    }
    return [...entries].sort(([, a], [, b]) =>
      (b.periodDate || b.executionDate || b.period).localeCompare(
        a.periodDate || a.executionDate || a.period
      )
    )[0][0];
  });

  const currentPeriod = allocations[selectedPeriod]
    ? selectedPeriod
    : Object.keys(allocations)[0] || selectedPeriod;
  const setCurrentPeriod = setSelectedPeriod;
  const currentAllocation = allocations[currentPeriod];

  const prefersReducedMotion = useReducedMotion();
  const actualUnrestricted = Math.max(0, metrics?.netTreasuryBalance ?? 0);

  const [budgetInput, setBudgetInput] = useState<number>(
    currentAllocation?.totalBudget ?? actualUnrestricted
  );
  const [isCustomBudgetOpen, setIsCustomBudgetOpen] = useState(false);
  const [customBudgetValue, setCustomBudgetValue] = useState<number>(
    currentAllocation?.totalBudget ?? actualUnrestricted
  );
  const [isNewCycleModalOpen, setIsNewCycleModalOpen] = useState(false);
  const [isBatchConfigExpanded, setIsBatchConfigExpanded] = useState(false);
  const [expandedCaseIds, setExpandedCaseIds] = useState<Record<string, boolean>>({});

  const [excludingItemId, setExcludingItemId] = useState<string | null>(null);
  const [exclusionReasonInput, setExclusionReasonInput] = useState<string>('');

  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [approvedSuccessInfo, setApprovedSuccessInfo] = useState<{
    period: string;
    title: string;
    fundedCount: number;
    totalAllocated: number;
  } | null>(null);
  const [approverName, setApproverName] = useState('أ. أحمد الجزار (رئيس المبادرة)');
  const [generalApprovalNoteInput, setGeneralApprovalNoteInput] = useState('');

  const [showUnlockDialog, setShowUnlockDialog] = useState(false);
  const [unlockReasonInput, setUnlockReasonInput] = useState('');
  const [unlockError, setUnlockError] = useState('');

  // Manual Exception & Pending Emergency Proposals State (Unified Pinned Table)
  const [isExceptionModalOpen, setIsExceptionModalOpen] = useState(false);
  const [selectedCandidateId, setSelectedCandidateId] = useState('');
  const [exceptionAmount, setExceptionAmount] = useState<number>(1500);
  const [exceptionReason, setExceptionReason] = useState('');
  const [proposalAmounts, setProposalAmounts] = useState<Record<string, number>>({});

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPriorityFilter, setSelectedPriorityFilter] = useState<string>('all');
  const [deliveryConfirmTarget, setDeliveryConfirmTarget] =
    useState<DeliveryConfirmTarget | null>(null);
  const { toast } = useToast();

  // Sync budget input on period or budget change
  const [prevPeriod, setPrevPeriod] = useState(currentPeriod);
  const [prevTotalBudget, setPrevTotalBudget] = useState(currentAllocation?.totalBudget);
  if (prevPeriod !== currentPeriod || prevTotalBudget !== currentAllocation?.totalBudget) {
    setPrevPeriod(currentPeriod);
    setPrevTotalBudget(currentAllocation?.totalBudget);
    const targetAlloc = allocations[currentPeriod];
    if (targetAlloc?.totalBudget !== undefined) {
      setBudgetInput(targetAlloc.totalBudget);
    }
  }

  // Case Map for fast O(1) lookups
  const caseMap = useMemo(() => new Map(cases.map((c) => [c.id, c])), [cases]);

  // O(1) map: previous approved disbursements per case (from all approved cycles)
  const approvedHistoryByCaseId = useMemo(() => {
    const map = new Map<
      string,
      Array<{
        id: string;
        batchTitle: string;
        date: string;
        amount: number;
        cycleType: 'regular' | 'exceptional';
      }>
    >();

    Object.values(allocations).forEach((alloc) => {
      if (alloc.status !== 'approved') return;
      const date =
        alloc.periodDate ||
        alloc.executionDate ||
        (alloc.approvedDate ? alloc.approvedDate.split(' ')[0] : alloc.period);
      const batchTitle = alloc.batchTitle || alloc.periodLabel || alloc.period;
      const cycleType = alloc.cycleType === 'exceptional' ? 'exceptional' : 'regular';

      (alloc.items || []).forEach((item) => {
        if (item.isExcluded || item.approvedAmount <= 0) return;
        const list = map.get(item.caseId) || [];
        list.push({
          id: `${alloc.id}-${item.id}`,
          batchTitle,
          date,
          amount: item.approvedAmount,
          cycleType,
        });
        map.set(item.caseId, list);
      });
    });

    map.forEach((list) => {
      list.sort((a, b) => b.date.localeCompare(a.date));
    });

    return map;
  }, [allocations]);

  // O(1) map: accessible notes count & latest note per case (matching BeneficiaryNotes privacy rules)
  const notesSummaryByCaseId = useMemo(() => {
    const map = new Map<string, { count: number; latestNote?: CaseNote }>();
    const profileName = currentSessionProfile?.name;

    const sortedNotes = [...caseNotes].sort(
      (a, b) => (b.timestamp || 0) - (a.timestamp || 0)
    );

    sortedNotes.forEach((note) => {
      const isAuthor = note.authorId === currentUserRole || note.authorName === profileName;
      const canView = !note.isPrivate || isAuthor || currentUserRole === 'admin';
      if (!canView) return;

      const existing = map.get(note.caseId);
      if (!existing) {
        map.set(note.caseId, { count: 1, latestNote: note });
      } else {
        existing.count += 1;
      }
    });

    return map;
  }, [caseNotes, currentUserRole, currentSessionProfile?.name]);

  // O(1) map: sorted field visits per case (newest to oldest) with visit type & snippet
  const visitsSummaryByCaseId = useMemo(() => {
    const map = new Map<string, EnrichedVisitEntry[]>();
    const groupedVisits = new Map<string, typeof visits>();

    visits.forEach((v) => {
      const list = groupedVisits.get(v.caseId) || [];
      list.push(v);
      groupedVisits.set(v.caseId, list);
    });

    groupedVisits.forEach((caseVisitsList, caseId) => {
      const sorted = [...caseVisitsList].sort((a, b) =>
        b.visitDate.localeCompare(a.visitDate)
      );
      const totalForCase = sorted.length;

      const enriched: EnrichedVisitEntry[] = sorted.map((v, idx) => {
        const matchingReport =
          researchReports.find(
            (r) => r.caseId === caseId && r.reportDate === v.visitDate
          ) || researchReports.find((r) => r.caseId === caseId);

        let visitTypeLabel = 'متابعة دورية';
        if (matchingReport?.visitType === 'initial_field') {
          visitTypeLabel = 'زيارة أولى';
        } else if (matchingReport?.visitType === 'periodic_followup') {
          visitTypeLabel = 'متابعة دورية';
        } else if (matchingReport?.visitType === 'emergency_check') {
          visitTypeLabel = 'معاينة طارئة';
        } else if (totalForCase === 1 || idx === totalForCase - 1) {
          visitTypeLabel =
            v.observations?.includes('متابعة') || v.observations?.includes('السابقة')
              ? 'متابعة دورية'
              : 'زيارة أولى';
        }

        const snippet =
          v.observations?.trim() ||
          v.recommendedChanges?.trim() ||
          matchingReport?.recommendations?.trim() ||
          'تم توثيق المعاينة الميدانية للحالة';

        return {
          id: v.id,
          visitDate: v.visitDate,
          visitTypeLabel,
          researcherName: v.researcherName,
          snippet,
        };
      });

      map.set(caseId, enriched);
    });

    return map;
  }, [visits, researchReports]);

  const toggleExpandCase = (caseId: string) => {
    setExpandedCaseIds((prev) => ({
      ...prev,
      [caseId]: !prev[caseId],
    }));
  };

  const collapseTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.18, ease: 'easeOut' as const };
  const sectionTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: 'easeOut' as const };

  const isApproved = currentAllocation?.status === 'approved';
  const isExceptionalCycle = currentAllocation?.cycleType === 'exceptional';
  const currentStrategy = currentAllocation?.allocationStrategy || 'priority_first';
  const resolvedExecutionDate =
    currentAllocation?.periodDate ||
    currentAllocation?.executionDate ||
    new Date().toISOString().split('T')[0];

  const coverageSummaryLabel = isExceptionalCycle
    ? currentAllocation?.exceptionalDistributionMode === 'split_budget'
      ? 'تقسيم الميزانية'
      : `مبلغ موحد (${(currentAllocation?.flatAmountPerCase ?? 1000).toLocaleString('en-US')} ج.م)`
    : '';

  // Auto-healing: ensure any open draft period immediately reflects newly approved/updated eligible cases
  const needsDraftAutoSync = Boolean(
    currentAllocation &&
      currentAllocation.status === 'draft' &&
      doesDraftAllocationNeedSync(currentAllocation, cases, scoringConfig)
  );

  useEffect(() => {
    if (needsDraftAutoSync) {
      syncDraftAllocations(currentPeriod);
    }
  }, [needsDraftAutoSync, currentPeriod, syncDraftAllocations]);

  const handleConfirmExclusion = () => {
    if (!excludingItemId) return;
    toggleExcludeItem(
      currentPeriod,
      excludingItemId,
      true,
      exclusionReasonInput.trim() || 'استبعاد مؤقت من دورة الصرف الحالية'
    );
    setExcludingItemId(null);
    setExclusionReasonInput('');
  };

  const handleConfirmUnlock = () => {
    if (!unlockReasonInput.trim()) {
      setUnlockError('اكتب سبب فتح التعديل عشان يتسجل في سجل المراجعة');
      return;
    }
    const adminName = currentSessionProfile?.name || 'أ. أحمد الجزار (مدير النظام)';
    unlockAllocation(currentPeriod, adminName, unlockReasonInput.trim());
    setShowUnlockDialog(false);
    setUnlockReasonInput('');
    setUnlockError('');
    toast.info('تم فتح الدورة استثنائياً للتعديل');
  };

  const handleExportExcel = async () => {
    if (!currentAllocation) return;
    try {
      await exportMonthlyAllocationToExcel(currentAllocation, cases);
      toast.success('تم تصدير ملف الإكسل لكشف الصرف بنجاح');
    } catch (err) {
      console.error('Failed to export excel:', err);
      toast.error('تعذر تصدير ملف الإكسل، يرجى المحاولة مرة أخرى');
    }
  };

  const handleApplyCustomBudget = () => {
    if (!customBudgetValue || customBudgetValue <= 0) return;
    setBudgetInput(customBudgetValue);
    generateOrRefreshAllocation(currentPeriod, customBudgetValue, undefined, undefined, {
      strategy: currentStrategy,
    });
    toast.success('تمت إعادة توزيع مقترح الميزانية تلقائياً');
    setIsCustomBudgetOpen(false);
  };

  const handleResetToAutoProposal = () => {
    generateOrRefreshAllocation(currentPeriod, budgetInput, undefined, undefined, {
      strategy: currentStrategy,
    });
    toast.success('تمت إعادة توزيع مقترح الميزانية تلقائياً');
  };

  const waterfallSummary = useMemo(() => {
    if (!currentAllocation) {
      return {
        totalAllocated: 0,
        unallocatedBalance: 0,
        totalAssessedNeed: 0,
        unmetNeed: 0,
        totalOverdueSuspendedNeed: 0,
        overdueSuspendedCasesCount: 0,
        eligibleCasesCount: 0,
        excludedCasesCount: 0,
        fundedCasesCount: 0,
        directDeductionsTotal: 0,
        oneTimeEmergencyTotal: 0,
        manualExceptionsTotal: 0,
        netDistributablePool: 0,
        regularAllocatedTotal: 0,
      };
    }
    return calculateWaterfallSummary(
      currentAllocation.items,
      currentAllocation.totalBudget
    );
  }, [currentAllocation]);

  const directDeductionItems = useMemo(() => {
    if (!currentAllocation) return [];
    return currentAllocation.items.filter(
      (item) => !item.isExcluded && isDirectDeductionItem(item)
    );
  }, [currentAllocation]);

  const regularItems = useMemo(() => {
    if (!currentAllocation) return [];
    return currentAllocation.items.filter((item) => !isDirectDeductionItem(item));
  }, [currentAllocation]);

  const pendingOneTimeProposals = useMemo(() => {
    if (!currentAllocation) return [];
    return getPendingOneTimeProposals(cases, currentAllocation.items, scoringConfig);
  }, [cases, currentAllocation, scoringConfig]);

  const manualExceptionCandidates = useMemo(() => {
    if (!currentAllocation) return [];
    return getManualExceptionCandidates(
      cases,
      currentAllocation.items,
      getDataUpdateIntervalDays(scoringConfig)
    );
  }, [cases, currentAllocation, scoringConfig]);

  const approvalValidation = useMemo(() => {
    if (!currentAllocation) {
      return {
        isValid: false,
        errors: [],
        warnings: [],
        directDeductionsTotal: 0,
        netDistributablePool: 0,
        totalAllocated: 0,
      };
    }
    return validateAllocationBeforeApproval(
      currentAllocation,
      currentAllocation.status === 'approved' ? undefined : actualUnrestricted
    );
  }, [currentAllocation, actualUnrestricted]);

  const totalAllocated = waterfallSummary.totalAllocated;

  const handleConfirmApproval = () => {
    const cycleTitle = currentAllocation?.batchTitle || currentAllocation?.periodLabel || currentPeriod;
    const fundedCount = waterfallSummary.fundedCasesCount;
    const allocatedSum = totalAllocated;
    const result = approveAllocation(
      currentPeriod,
      approverName,
      generalApprovalNoteInput
    );
    if (!result.success) {
      toast.error(result.error || 'تعذر اعتماد الدورة، يرجى مراجعة الأرصدة والبيانات');
      return;
    }
    setShowApprovalDialog(false);
    setApprovedSuccessInfo({
      period: currentPeriod,
      title: cycleTitle,
      fundedCount,
      totalAllocated: allocatedSum,
    });
  };

  const handleDownloadPostApprovalQuickExcel = async () => {
    if (!approvedSuccessInfo) return;
    const targetAllocation = allocations[approvedSuccessInfo.period] || currentAllocation;
    if (!targetAllocation) return;
    try {
      await exportQuickFieldDeliveryToExcel(targetAllocation, cases, 'all');
      toast.success('تم تحميل كشف الصرف الميداني بنجاح');
    } catch (err) {
      console.error('Failed to export quick field delivery excel:', err);
      toast.error('حصلت مشكلة أثناء تجهيز كشف الصرف الميداني');
    }
  };

  // ملخص متابعة التسليم الميداني للدفعة المعتمدة
  const deliveryProgressSummary = useMemo(() => {
    if (!currentAllocation) {
      return {
        totalEligibleCount: 0,
        deliveredCount: 0,
        deliveredAmount: 0,
        percentage: 0,
      };
    }
    const eligibleItems = currentAllocation.items.filter(
      (i) => !i.isExcluded && i.approvedAmount > 0
    );
    let deliveredCount = 0;
    let deliveredAmount = 0;

    eligibleItems.forEach((item) => {
      const custodyItemId = `cycle-${currentAllocation.id}-${item.id}`;
      const deliveredDate =
        getDeliveredDate(item.caseId, currentAllocation.period, custodyItemId) ||
        item.deliveredDate;
      const isDelivered =
        deliveredCustodyIds.includes(custodyItemId) || Boolean(deliveredDate);
      if (isDelivered) {
        deliveredCount += 1;
        deliveredAmount += item.approvedAmount;
      }
    });

    const totalEligibleCount = eligibleItems.length;
    const percentage =
      totalEligibleCount > 0
        ? Math.round((deliveredCount / totalEligibleCount) * 100)
        : 0;

    return {
      totalEligibleCount,
      deliveredCount,
      deliveredAmount,
      percentage,
    };
  }, [currentAllocation, getDeliveredDate, deliveredCustodyIds]);

  const effectiveCandidateId =
    selectedCandidateId &&
    manualExceptionCandidates.some((c) => c.caseItem.id === selectedCandidateId)
      ? selectedCandidateId
      : manualExceptionCandidates[0]?.caseItem.id || '';

  const selectedExceptionCandidate = manualExceptionCandidates.find(
    (c) => c.caseItem.id === effectiveCandidateId
  );

  const handleOpenExceptionModal = () => {
    const first = manualExceptionCandidates[0];
    if (first) {
      setSelectedCandidateId(first.caseItem.id);
      setExceptionAmount(first.suggestedAmount);
      setExceptionReason('');
    }
    setIsExceptionModalOpen(true);
  };

  const handleCandidateSelect = (nextId: string) => {
    setSelectedCandidateId(nextId);
    const matched = manualExceptionCandidates.find((c) => c.caseItem.id === nextId);
    if (matched) {
      setExceptionAmount(matched.suggestedAmount);
    }
  };

  const handleSubmitManualException = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveCandidateId) {
      toast.error('اختر الحالة المستهدفة أولاً');
      return;
    }
    const result = addDirectDeductionItem(currentPeriod, {
      caseId: effectiveCandidateId,
      itemNature: 'manual_exception',
      amount: exceptionAmount,
      deductionReason: exceptionReason,
    });
    if (result.success) {
      toast.success(
        `تم تثبيت الاستثناء اليدوي للحالة «${selectedExceptionCandidate?.caseItem.fullName || ''}» أعلى الجدول وخصمه من المقرر`
      );
      setIsExceptionModalOpen(false);
      setExceptionReason('');
    } else if (result.error) {
      toast.error(result.error);
    }
  };

  const handleApprovePendingProposal = (
    proposal: (typeof pendingOneTimeProposals)[number]
  ) => {
    const chosenAmount =
      proposalAmounts[proposal.caseItem.id] !== undefined
        ? proposalAmounts[proposal.caseItem.id]
        : proposal.suggestedAmount;

    const result = addDirectDeductionItem(currentPeriod, {
      caseId: proposal.caseItem.id,
      itemNature: 'one_time_emergency',
      amount: chosenAmount,
      deductionReason: proposal.justification,
    });
    if (result.success) {
      toast.success(
        `تم اعتماد وتثبيت الحالة الطارئة «${proposal.caseItem.fullName}» أعلى الكشف`
      );
    } else if (result.error) {
      toast.error(result.error);
    }
  };

  // Unified Pinned Table Filtering: Pinned Direct Deductions first, followed by Regular Roster
  const { filteredPinnedItems, filteredRegularItems, unifiedFilteredItems } = useMemo(() => {
    const matchesSearchAndFilter = (item: AllocationItem) => {
      const c = caseMap.get(item.caseId);

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesName = item.caseName.toLowerCase().includes(query);
        const matchesCode = item.caseCode.toLowerCase().includes(query);
        const matchesPhone = c?.phone?.includes(query);
        const matchesNationalId = c?.nationalId?.includes(query);
        if (!matchesName && !matchesCode && !matchesPhone && !matchesNationalId) return false;
      }

      if (selectedPriorityFilter !== 'all') {
        if (selectedPriorityFilter === 'excluded') return item.isExcluded;
        if (selectedPriorityFilter === 'overdue') return item.isVisitOverdue;
        return item.priority === selectedPriorityFilter;
      }

      return true;
    };

    const pinned = directDeductionItems.filter(matchesSearchAndFilter);
    const regular = regularItems.filter(matchesSearchAndFilter);
    return {
      filteredPinnedItems: pinned,
      filteredRegularItems: regular,
      unifiedFilteredItems: [...pinned, ...regular],
    };
  }, [directDeductionItems, regularItems, searchQuery, selectedPriorityFilter, caseMap]);

  if (!currentAllocation) {
    return (
      <>
        <div className="p-8 text-center bg-white rounded-xl border border-slate-200/80 shadow-none space-y-4">
          <div className="inline-block w-full max-w-xs">
            <CustomSelect
              size="sm"
              value={currentPeriod}
              onChange={(selected) => {
                setCurrentPeriod(selected);
                if (!allocations[selected]) {
                  generateOrRefreshAllocation(selected);
                } else if (allocations[selected].status === 'draft') {
                  syncDraftAllocations(selected);
                }
              }}
              options={Object.entries(allocations).map(([key, alloc]) => ({
                value: key,
                label: formatAllocationCycleDropdownLabel(alloc, key),
              }))}
              prefix={
                <>
                  <Calendar size={14} className="text-slate-400" />
                  <span className="text-slate-500 font-medium">الدورة:</span>
                </>
              }
              ariaLabel="اختيار دورة الصرف"
              triggerClassName="bg-slate-50 border-slate-200/80 font-semibold"
            />
          </div>
          <p className="text-slate-600 font-semibold text-sm">لسه متعملش مقترح توزيع للدورة دي</p>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {permissions.canEditAllocation && (
              <button
                type="button"
                onClick={() => setIsNewCycleModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-200/80 hover:bg-slate-50 hover:text-[var(--brand-primary)] text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                <Plus size={14} />
                <span>فتح دورة صرف جديدة</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => generateOrRefreshAllocation(currentPeriod, budgetInput)}
              className="px-4 py-2 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              تجهيز مقترح الميزانية
            </button>
          </div>
        </div>
        <NewAllocationCycleModal
          isOpen={isNewCycleModalOpen}
          onClose={() => setIsNewCycleModalOpen(false)}
          unrestrictedBalance={actualUnrestricted}
          cases={cases}
          scoringConfig={scoringConfig}
          onCreateCycle={(data) => {
            const created = createAllocationCycle(data);
            setBudgetInput(created.totalBudget);
            toast.success(`تم فتح دورة «${created.batchTitle}» وتجهيز كشف الصرف`);
          }}
        />
      </>
    );
  }

  return (
    <>
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={sectionTransition}
        className="space-y-3.5"
      >
        {/* 1. Compact Control & Action Bar (No Duplicate Page Title) */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200/80">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-wrap min-w-0">
          {/* Cycle Dropdown */}
          <CustomSelect
            size="sm"
            value={currentPeriod}
            onChange={(selected) => {
              setCurrentPeriod(selected);
              if (!allocations[selected]) {
                generateOrRefreshAllocation(selected);
              } else if (allocations[selected].status === 'draft') {
                syncDraftAllocations(selected);
              }
            }}
            options={Object.entries(allocations).map(([key, alloc]) => ({
              value: key,
              label: formatAllocationCycleDropdownLabel(alloc, key),
            }))}
            prefix={
              <>
                <Calendar size={14} className="text-slate-400 shrink-0" />
                <span className="text-slate-400 font-medium text-[11px] shrink-0">الدورة:</span>
              </>
            }
            ariaLabel="اختيار دورة الصرف"
            className="w-full sm:w-auto max-w-full"
            triggerClassName="border-slate-200/80 font-semibold w-full sm:max-w-[350px]"
            menuMinWidth={260}
          />

          <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
            <span className="font-medium text-slate-700">
              {isExceptionalCycle ? 'دورة استثنائية / موسمية' : 'دورة شهرية دورية'}
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span
              className={`font-semibold ${
                isApproved ? 'text-emerald-700' : 'text-[var(--brand-primary)]'
              }`}
            >
              {isApproved ? 'معتمدة ومقفولة' : 'مسودة للتجهيز'}
            </span>
          </div>
        </div>

        {/* Header Actions */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
          <div className="flex items-center gap-2">
            {/* Open New Disbursement Cycle (Secondary White Calm CTA) */}
            {permissions.canEditAllocation && (
              <button
                type="button"
                onClick={() => setIsNewCycleModalOpen(true)}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 h-9 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="فتح دورة صرف شهرية أو منحة استثنائية جديدة"
              >
                <Plus size={14} className="text-slate-400" />
                <span>فتح دورة صرف جديدة</span>
              </button>
            )}

            {/* Excel Export Button (Secondary White) */}
            <button
              type="button"
              onClick={handleExportExcel}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 h-9 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="تصدير كشف الصرف بصيغة إكسل"
            >
              <FileSpreadsheet size={15} className="text-slate-400" />
              <span>تصدير إكسل</span>
            </button>

            {/* Unlock Button for Approved cycle (Secondary White) */}
            {isApproved && currentUserRole === 'admin' && (
              <button
                type="button"
                onClick={() => {
                  setUnlockReasonInput('');
                  setUnlockError('');
                  setShowUnlockDialog(true);
                }}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 h-9 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Unlock size={14} className="text-slate-400" />
                <span>فتح استثنائي</span>
              </button>
            )}
          </div>

          {/* Approve Button on Desktop/Tablet (Single Primary Teal CTA) */}
          {!isApproved && currentUserRole === 'admin' && (
            <button
              type="button"
              disabled={!approvalValidation.isValid}
              title={!approvalValidation.isValid ? approvalValidation.errors[0] : undefined}
              onClick={() => {
                setGeneralApprovalNoteInput(currentAllocation.generalApprovalNote || '');
                setShowApprovalDialog(true);
              }}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 px-4 h-9 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CheckCircle2 size={15} />
              <span>
                {currentAllocation.isExceptionallyUnlocked
                  ? 'إعادة اعتماد الميزانية'
                  : 'اعتماد الميزانية وقفل الدورة'}
              </span>
            </button>
          )}
        </div>
      </div>

      {currentAllocation.isExceptionallyUnlocked && !isApproved && (
        <div className="p-3.5 bg-slate-50/80 border border-slate-200/80 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700">
          <div className="flex items-start sm:items-center gap-2.5">
            <ShieldAlert size={16} className="text-rose-600 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <p className="font-semibold text-slate-800">
                الدورة مفتوحة استثنائياً للتعديل بعد الاعتماد
              </p>
              <p className="text-slate-500 text-[11px] mt-0.5">
                سبب التعديل: &quot;{currentAllocation.unlockReason}&quot; · اتفتحت بواسطة: {currentAllocation.unlockedBy}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2. Card 1 (Top): Cycle Settings & Budget Ceiling Controls (Independent Closed Card) */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-none overflow-hidden">
        {/* Mobile Collapsible Summary Toggle for Cycle Settings */}
        <div className="md:hidden p-3">
          <button
            type="button"
            onClick={() => setIsBatchConfigExpanded((prev) => !prev)}
            aria-expanded={isBatchConfigExpanded}
            className="w-full px-3 py-2 bg-slate-50/70 hover:bg-slate-100/70 border border-slate-200/80 rounded-xl flex items-center justify-between gap-2 text-right transition-colors cursor-pointer"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <Tag size={13} className="text-[var(--brand-primary)] shrink-0" />
                <span>بيانات وسقف الدورة</span>
              </div>
              <p className="text-[11px] text-slate-500 truncate mt-0.5 tabular-nums">
                {currentAllocation.batchTitle || currentAllocation.periodLabel} · {resolvedExecutionDate}
                {coverageSummaryLabel ? ` · ${coverageSummaryLabel}` : ''}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200/80 text-[11px] font-semibold text-[var(--brand-primary)] shrink-0">
              <span>{isBatchConfigExpanded ? 'إخفاء' : isApproved ? 'التفاصيل' : 'تعديل'}</span>
              <ChevronDown
                size={13}
                className={`transition-transform duration-200 ${
                  isBatchConfigExpanded ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>
        </div>

        {/* Batch Configuration & Budget Cap Controls */}
        <div
          className={`${
            isBatchConfigExpanded ? 'block border-t border-slate-100 md:border-t-0' : 'hidden md:block'
          } p-4 space-y-3`}
        >
          {/* Row 1: Batch Title & Execution Date (Pixel-Aligned Input Baseline) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
            {/* Field 1: Batch Title */}
            <div className={`${isExceptionalCycle ? 'md:col-span-5' : 'md:col-span-7'}`}>
              <label className="h-5 leading-5 text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <Tag size={13} className="text-slate-400 shrink-0" />
                <span>اسم الدورة / الدفعة</span>
              </label>
              <div className="mt-1.5">
                {isApproved ? (
                  <div className="h-9 px-3 bg-slate-50/70 border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-900 flex items-center">
                    {currentAllocation.batchTitle || currentAllocation.periodLabel}
                  </div>
                ) : (
                  <input
                    type="text"
                    value={currentAllocation.batchTitle || ''}
                    onChange={(e) =>
                      updateAllocationBatchConfig(currentPeriod, { batchTitle: e.target.value })
                    }
                    placeholder="مثال: كفالات نوفمبر 2026 أو منحة دخول المدارس"
                    className="w-full h-9 px-3 bg-white border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/20 transition-colors"
                  />
                )}
              </div>
              {!isApproved && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10.5px] text-slate-400">مقترحات:</span>
                  {(isExceptionalCycle
                    ? [
                        'منحة دخول المدارس',
                        'كسوة العيد',
                        'إعانة شتاء طارئة',
                      ]
                    : [
                        `كفالات ${currentAllocation.periodLabel}`,
                        `دفعة مجمعة ${currentAllocation.periodLabel}`,
                      ]
                  ).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateAllocationBatchConfig(currentPeriod, { batchTitle: preset })}
                      className="text-[10.5px] px-2 py-0.5 rounded-md bg-slate-50/80 border border-slate-200/80 hover:bg-white hover:text-[var(--brand-primary)] text-slate-500 transition-colors cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Field 2: Execution Date */}
            <div className={`${isExceptionalCycle ? 'md:col-span-3' : 'md:col-span-5'}`}>
              <label className="h-5 leading-5 text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <Clock size={13} className="text-slate-400 shrink-0" />
                <span>موعد الصرف المقرر</span>
              </label>
              <div className="mt-1.5">
                {isApproved ? (
                  <div className="h-9 px-3 bg-slate-50/70 border border-slate-200/80 rounded-xl text-xs tabular-nums font-semibold text-slate-900 flex items-center">
                    {resolvedExecutionDate}
                  </div>
                ) : (
                  <input
                    type="date"
                    value={resolvedExecutionDate}
                    onChange={(e) =>
                      updateAllocationBatchConfig(currentPeriod, {
                        periodDate: e.target.value,
                        executionDate: e.target.value,
                      })
                    }
                    className="w-full h-9 px-3 bg-white border border-slate-200/80 rounded-xl text-xs tabular-nums font-semibold text-slate-900 focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/20 transition-colors cursor-pointer"
                  />
                )}
              </div>
            </div>

            {/* Field 3: Exceptional Cycle Distribution Mode Only */}
            {isExceptionalCycle && (
              <div className="md:col-span-4">
                <label className="h-5 leading-5 text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <Layers size={13} className="text-slate-400 shrink-0" />
                  <span>نظام المنحة الاستثنائية</span>
                </label>
                <div className="mt-1.5">
                  {isApproved ? (
                    <div className="h-9 px-3 bg-slate-50/70 border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-900 flex items-center justify-between gap-2">
                      <span>
                        {currentAllocation.exceptionalDistributionMode === 'split_budget'
                          ? 'توزيع ميزانية محددة بالتساوي'
                          : 'مبلغ موحد لكل أسرة'}
                      </span>
                      {currentAllocation.exceptionalDistributionMode !== 'split_budget' &&
                        currentAllocation.flatAmountPerCase && (
                          <span className="tabular-nums text-[var(--brand-primary)]">
                            {currentAllocation.flatAmountPerCase.toLocaleString('en-US')} ج.م
                          </span>
                        )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateAllocationBatchConfig(currentPeriod, {
                              exceptionalDistributionMode: 'flat_per_case',
                              flatAmountPerCase: currentAllocation.flatAmountPerCase || 1000,
                            })
                          }
                          className={`h-9 px-2.5 rounded-xl text-xs transition-colors cursor-pointer text-center whitespace-nowrap ${
                            (currentAllocation.exceptionalDistributionMode || 'flat_per_case') ===
                            'flat_per_case'
                              ? 'bg-[var(--brand-tint)] text-[var(--brand-primary)] font-semibold'
                              : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50'
                          }`}
                        >
                          مبلغ موحد للأسرة
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateAllocationBatchConfig(currentPeriod, {
                              exceptionalDistributionMode: 'split_budget',
                            })
                          }
                          className={`h-9 px-2.5 rounded-xl text-xs transition-colors cursor-pointer text-center whitespace-nowrap ${
                            currentAllocation.exceptionalDistributionMode === 'split_budget'
                              ? 'bg-[var(--brand-tint)] text-[var(--brand-primary)] font-semibold'
                              : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50'
                          }`}
                        >
                          تقسيم الميزانية
                        </button>
                      </div>
                      {(currentAllocation.exceptionalDistributionMode || 'flat_per_case') ===
                        'flat_per_case' && (
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-500 shrink-0">قيمة المنحة:</span>
                          <input
                            type="number"
                            lang="en"
                            dir="ltr"
                            min={50}
                            step={50}
                            value={currentAllocation.flatAmountPerCase ?? 1000}
                            onChange={(e) => {
                              const val = Math.max(0, Number(e.target.value) || 0);
                              const activeCount = Math.max(
                                1,
                                currentAllocation.items.filter((i) => !i.isExcluded && !i.isVisitOverdue)
                                  .length
                              );
                              updateAllocationBatchConfig(currentPeriod, {
                                flatAmountPerCase: val,
                                totalBudget: val * activeCount,
                              });
                            }}
                            className="w-28 h-8 px-2.5 bg-white border border-slate-200/80 rounded-lg text-xs tabular-nums font-semibold text-slate-900 text-right focus:outline-hidden focus:border-[var(--brand-primary)]"
                          />
                          <span className="text-[11px] text-slate-500">ج.م / أسرة</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Row 2: Budget Setting Controls (Smooth Sliding Pill + Reset Action) */}
          {!isApproved && (() => {
            const ceilingPresets = [
              { id: 'full', label: 'كامل الرصيد المتاح', val: actualUnrestricted },
              { id: '50k', label: '50 ألف', val: 50000 },
              { id: '100k', label: '100 ألف', val: 100000 },
              { id: '150k', label: '150 ألف', val: 150000 },
            ];
            const activeCeilingId = isCustomBudgetOpen
              ? 'custom'
              : ceilingPresets.find((p) => p.val === budgetInput)?.id ?? 'custom';

            return (
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-end justify-between gap-3 text-xs">
                <div className="space-y-1.5 min-w-0">
                  <label className="h-5 leading-5 text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                    <SlidersHorizontal size={13} className="text-slate-400 shrink-0" />
                    <span>سقف الصرف المعتمد للدورة</span>
                  </label>

                  <LayoutGroup id="allocation-ceiling-pills">
                    <div className="inline-flex flex-wrap items-center gap-1 bg-slate-100/75 p-1 rounded-xl border border-slate-200/70">
                      {ceilingPresets.map((preset) => {
                        const isSelected = activeCeilingId === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setIsCustomBudgetOpen(false);
                              setBudgetInput(preset.val);
                              generateOrRefreshAllocation(currentPeriod, preset.val, undefined, undefined, {
                                strategy: currentStrategy,
                              });
                              toast.success('تمت إعادة توزيع مقترح الميزانية تلقائياً');
                            }}
                            className={`relative h-7 px-2.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                              isSelected
                                ? 'text-slate-800 font-semibold'
                                : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                            }`}
                          >
                            {isSelected && (
                              <motion.div
                                layoutId="activeCeilingPill"
                                transition={
                                  prefersReducedMotion
                                    ? { duration: 0 }
                                    : { type: 'spring', stiffness: 450, damping: 32 }
                                }
                                className="absolute inset-0 bg-white border border-slate-200/80 shadow-xs rounded-lg"
                              />
                            )}
                            <span className="relative z-10">{preset.label}</span>
                          </button>
                        );
                      })}

                      {!isCustomBudgetOpen ? (
                        <button
                          type="button"
                          onClick={() => {
                            setIsCustomBudgetOpen(true);
                            setCustomBudgetValue(budgetInput);
                          }}
                          className={`relative h-7 px-2.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                            activeCeilingId === 'custom'
                              ? 'text-slate-800 font-semibold'
                              : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                          }`}
                        >
                          {activeCeilingId === 'custom' && (
                            <motion.div
                              layoutId="activeCeilingPill"
                              transition={
                                prefersReducedMotion
                                  ? { duration: 0 }
                                  : { type: 'spring', stiffness: 450, damping: 32 }
                              }
                              className="absolute inset-0 bg-white border border-slate-200/80 shadow-xs rounded-lg"
                            />
                          )}
                          <span className="relative z-10">مبلغ مخصص...</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-1 bg-white px-1 rounded-lg border border-slate-200/80 shadow-xs">
                          <div className="w-24">
                            <AmountInput
                              value={customBudgetValue}
                              onChange={(v) => setCustomBudgetValue(v)}
                              size="sm"
                              currency=""
                              autoFocus
                              className="border-none bg-transparent h-7"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={handleApplyCustomBudget}
                            className="p-1 rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200/80 cursor-pointer"
                            aria-label="تطبيق المبلغ"
                          >
                            <Check size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsCustomBudgetOpen(false)}
                            className="p-1 rounded-md text-slate-400 hover:text-slate-600 cursor-pointer"
                            aria-label="إلغاء"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  </LayoutGroup>
                </div>

                <button
                  type="button"
                  onClick={handleResetToAutoProposal}
                  className="inline-flex items-center gap-1.5 h-[38px] px-3.5 rounded-xl bg-white border border-slate-200/80 text-slate-700 hover:bg-slate-50 hover:text-slate-900 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  title="إعادة توزيع المقترح تلقائياً ومسح التعديلات اليدوية"
                >
                  <RefreshCw size={12.5} className="text-slate-400" />
                  <span>إعادة التوزيع التلقائي</span>
                </button>
              </div>
            );
          })()}
        </div>
      </div>

      {/* 3. Card 2: Unified 3-Column Financial Summary Card (Closed Rounded-XL with Vertical Hairline Dividers) */}
      <div className="bg-white border border-slate-200/80 rounded-xl shadow-none overflow-hidden">
        {/* 3-Column Hairline-Divided Calm SaaS KPI Ledger */}
        <div className="grid grid-cols-1 md:grid-cols-3">
          {/* Column 1 (Right): Available Treasury Liquidity */}
          <div className="px-4 py-3.5 space-y-1 border-b md:border-b-0 md:border-l border-slate-200/80">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">
                الرصيد المتاح بالخزينة
              </span>
              <span className="text-[11px] text-slate-400">الخزينة الموحدة</span>
            </div>
            <div className="tabular-nums">
              <MoneyDisplay amount={actualUnrestricted} size="lg" variant="neutral" />
            </div>
            <p className="text-[11px] text-slate-500 leading-snug tabular-nums">
              {isApproved
                ? 'السيولة النقدية المتبقية بالخزينة بعد اعتماد الدورة'
                : 'السيولة النقدية المعتمدة من سجل التبرعات'}
            </p>
          </div>

          {/* Column 2 (Middle): Planned Disbursement Budget + Waterfall Subline */}
          <div className="px-4 py-3.5 space-y-1 border-b md:border-b-0 md:border-l border-slate-200/80">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">
                {isExceptionalCycle ? 'سقف المنحة الاستثنائية' : 'مبلغ الصرف المقرر'}
              </span>
            </div>
            <div className="tabular-nums">
              <MoneyDisplay amount={currentAllocation.totalBudget} size="lg" variant="neutral" />
            </div>
            <p className="text-[11px] text-slate-500 leading-snug tabular-nums">
              {(waterfallSummary.directDeductionsTotal ?? 0) > 0 ? (
                <>
                  يُخصم منه{' '}
                  <span className="font-semibold text-slate-700">
                    {(waterfallSummary.directDeductionsTotal ?? 0).toLocaleString('en-US')} ج.م
                  </span>{' '}
                  مساعدات مقطوعة واستثناءات · الصافي{' '}
                  <span
                    className={`font-semibold ${
                      (waterfallSummary.netDistributablePool ?? 0) < 0
                        ? 'text-rose-600'
                        : 'text-slate-700'
                    }`}
                  >
                    {(waterfallSummary.netDistributablePool ?? currentAllocation.totalBudget).toLocaleString('en-US')} ج.م
                  </span>{' '}
                  للتوزيع الدوري
                </>
              ) : (
                <>
                  متاح بالكامل للتوزيع الدوري (
                  <span className="font-semibold text-slate-700">
                    {(waterfallSummary.netDistributablePool ?? currentAllocation.totalBudget).toLocaleString('en-US')} ج.م
                  </span>
                  )
                </>
              )}
            </p>
          </div>

          {/* Column 3 (Left): Actual Disbursed Total + Surplus Returning to Treasury */}
          <div className="px-4 py-3.5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">
                إجمالي المنصرف الفعلي
              </span>
              <span className="text-[11px] text-slate-500 tabular-nums">
                {formatFundedFamiliesLabel(waterfallSummary.fundedCasesCount)}
              </span>
            </div>
            <div className="tabular-nums">
              <MoneyDisplay
                amount={totalAllocated}
                size="lg"
                variant={waterfallSummary.unallocatedBalance < 0 ? 'rose' : 'teal'}
              />
            </div>
            <p className="text-[11px] leading-snug tabular-nums">
              {waterfallSummary.unallocatedBalance < 0 ? (
                <span className="text-rose-600 font-semibold">
                  يتجاوز السقف المقرر بمقدار{' '}
                  {Math.abs(waterfallSummary.unallocatedBalance).toLocaleString('en-US')} ج.م
                </span>
              ) : (
                <span className="text-slate-500">
                  متبقي{' '}
                  <strong className="font-semibold text-slate-700">
                    {waterfallSummary.unallocatedBalance.toLocaleString('en-US')} ج.م
                  </strong>{' '}
                  يعود للخزينة
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Contextual Alerts, Approval Notes & Progress */}
        {((!isApproved && !approvalValidation.isValid && approvalValidation.errors.length > 0) ||
          (!isApproved && approvalValidation.isValid && approvalValidation.warnings.length > 0) ||
          (isApproved && Boolean(currentAllocation.generalApprovalNote)) ||
          (isApproved && deliveryProgressSummary.totalEligibleCount > 0)) && (
          <div className="px-4 py-2.5 border-t border-slate-200/80 space-y-2">
            {/* Blocking Waterfall Validation Banner */}
            {!isApproved && !approvalValidation.isValid && approvalValidation.errors.length > 0 && (
              <div
                role="alert"
                className="p-3 bg-rose-50/70 border border-rose-200 rounded-xl space-y-1 text-xs text-rose-700"
              >
                <div className="flex items-center gap-1.5 font-bold">
                  <ShieldAlert size={14} className="shrink-0" />
                  <span>لا يمكن اعتماد الدورة قبل معالجة الملاحظات الرقابية التالية:</span>
                </div>
                <ul className="list-disc list-inside space-y-0.5 text-[11px] leading-relaxed tabular-nums">
                  {approvalValidation.errors.map((errMsg, idx) => (
                    <li key={idx}>{errMsg}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Non-blocking Warnings */}
            {!isApproved && approvalValidation.isValid && approvalValidation.warnings.length > 0 && (
              <div className="px-3 py-2 bg-amber-50/70 border border-amber-200/80 rounded-xl text-[11px] text-amber-800 flex items-center gap-2">
                <ShieldAlert size={14} className="shrink-0" />
                <span>{approvalValidation.warnings.join(' · ')}</span>
              </div>
            )}

            {/* Saved General Approval Note */}
            {isApproved && currentAllocation.generalApprovalNote && (
              <div className="px-3 py-2 bg-slate-50/80 border border-slate-200/80 rounded-xl text-xs text-slate-700 flex items-start gap-2">
                <MessageSquareText size={14} className="text-[var(--brand-primary)] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <span className="font-semibold text-slate-800 ml-1 text-[11px]">
                    الملاحظة العامة للدورة:
                  </span>
                  <span className="text-slate-600 leading-relaxed">
                    {currentAllocation.generalApprovalNote}
                  </span>
                </div>
              </div>
            )}

            {/* Field Delivery Progress Strip (Approved Cycles) */}
            {isApproved && deliveryProgressSummary.totalEligibleCount > 0 && (
              <div className="space-y-1.5 pt-0.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-slate-800">
                      متابعة التسليم الميداني للدفعة:
                    </span>
                    <span className="font-semibold text-[var(--brand-primary)] tabular-nums">
                      تم تسليم {formatCaseCountArabic(deliveryProgressSummary.deliveredCount)} من أصل{' '}
                      {formatCaseCountArabic(deliveryProgressSummary.totalEligibleCount)} ({deliveryProgressSummary.percentage}%)
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 tabular-nums flex-wrap">
                    <span>
                      منصرف فعلياً:{' '}
                      <strong className="tabular-nums font-semibold text-slate-800">
                        {deliveryProgressSummary.deliveredAmount.toLocaleString('en-US')} ج.م
                      </strong>
                    </span>
                  </div>
                </div>
                <div
                  className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden"
                  role="progressbar"
                  aria-valuenow={deliveryProgressSummary.percentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="نسبة إنجاز التسليم الميداني للدفعة"
                >
                  <div
                    className="h-full bg-[var(--brand-primary)] rounded-full transition-all duration-300"
                    style={{ width: `${deliveryProgressSummary.percentage}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mobile Primary Approve Action (Positioned After Reviewing Financial Totals) */}
        {!isApproved && currentUserRole === 'admin' && (
          <div className="sm:hidden px-3.5 pb-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={!approvalValidation.isValid}
              title={!approvalValidation.isValid ? approvalValidation.errors[0] : undefined}
              onClick={() => {
                setGeneralApprovalNoteInput(currentAllocation.generalApprovalNote || '');
                setShowApprovalDialog(true);
              }}
              className="w-full h-10 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 size={15} />
              <span>
                {currentAllocation.isExceptionallyUnlocked
                  ? 'إعادة اعتماد الميزانية'
                  : 'اعتماد الميزانية وقفل الدورة'}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* 4. Standalone Filter & Action Bar Card (Consistent with Donations Ledger Pattern) */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-3 shadow-none flex flex-col lg:flex-row lg:flex-wrap items-stretch lg:items-center gap-2.5">
        {/* Field Search Input */}
        <div className="relative w-full lg:w-64 shrink-0">
          <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث بالاسم، الكود، أو الرقم القومي..."
            className="w-full h-9 pl-8 pr-8 bg-white border border-slate-200/80 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/20 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="مسح البحث"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <span
          className="hidden lg:inline-block h-5 w-px bg-slate-200/80 mx-0.5"
          aria-hidden="true"
        />

        {/* Priority Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs flex-1">
          {[
            { id: 'all', label: `الكل (${regularItems.length + directDeductionItems.length})` },
            { id: 'critical', label: 'حرجة' },
            { id: 'high', label: 'عالية' },
            { id: 'medium', label: 'متوسطة' },
            { id: 'overdue', label: 'تحديث البيانات' },
            { id: 'excluded', label: 'مستبعدة' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedPriorityFilter(tab.id)}
              className={`h-8 px-3 rounded-xl transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                selectedPriorityFilter === tab.id
                  ? 'bg-[var(--brand-tint)] text-[var(--brand-primary)] font-semibold'
                  : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Manual Exception Trigger Integrated Inside Toolbar */}
        {!isApproved && permissions.canEditAllocation && manualExceptionCandidates.length > 0 && (
          <button
            type="button"
            onClick={handleOpenExceptionModal}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 h-9 bg-white border border-slate-200/80 hover:bg-slate-50 hover:text-[var(--brand-primary)] text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus size={14} className="text-slate-400" />
            <span>إضافة استثناء يدوي</span>
          </button>
        )}
      </div>

      {/* 5. Clean Data-Only Unified Pinned Disbursement Table Card */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-none overflow-hidden">
        {/* Clean Table Card Header with Subtle Percentage Pill */}
        <div className="px-4 py-3 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 min-w-0">
            <h2 className="text-sm font-bold text-slate-900 whitespace-nowrap">
              كشف صرف وتوزيع الدورة
            </h2>
            {(() => {
              const disbursementRatioPct =
                currentAllocation.totalBudget > 0
                  ? Math.round((totalAllocated / currentAllocation.totalBudget) * 100)
                  : 0;
              const isOverCap = waterfallSummary.unallocatedBalance < 0;
              return (
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full border text-xs font-medium whitespace-nowrap tabular-nums w-fit shrink-0 ${
                    isOverCap
                      ? 'bg-rose-50/80 text-rose-700 border-rose-200/70'
                      : 'bg-slate-100/80 text-slate-700 border-slate-200/60'
                  }`}
                >
                  {disbursementRatioPct}%{' '}
                  {isOverCap ? 'يتجاوز السقف المقرر' : 'مستهلك من الميزانية المقررة'}
                </span>
              );
            })()}
          </div>

          {directDeductionItems.length > 0 && (
            <span className="text-[11px] text-amber-700 font-medium tabular-nums shrink-0">
              {directDeductionItems.length} استقطاع مباشر مثبت أعلى الكشف
            </span>
          )}
        </div>

        {/* Inline Pending One-Time Emergency Recommendations Strip (Only shown if pending items exist) */}
        {!isApproved && pendingOneTimeProposals.length > 0 && (
          <div className="px-4 py-2.5 bg-amber-50/45 border-b border-amber-200/70 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-amber-900">
                توصيات طارئة معلقة بانتظار التثبيت أعلى الكشف ({pendingOneTimeProposals.length})
              </span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
              {pendingOneTimeProposals.map((proposal) => {
                const currentAmount =
                  proposalAmounts[proposal.caseItem.id] !== undefined
                    ? proposalAmounts[proposal.caseItem.id]
                    : proposal.suggestedAmount;
                return (
                  <div
                    key={proposal.caseItem.id}
                    className="px-3 py-2 bg-white border border-amber-200/80 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => openCaseDetails(proposal.caseItem.id, 'profile')}
                          className="font-bold text-slate-900 hover:text-[var(--brand-primary)] hover:underline cursor-pointer"
                        >
                          {proposal.caseItem.fullName}
                        </button>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {proposal.caseItem.code}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-100/80 text-amber-800 text-[10px] font-semibold">
                          طارئ مقطوع
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {proposal.justification}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="number"
                        lang="en"
                        dir="ltr"
                        min={50}
                        step={50}
                        disabled={!permissions.canEditAllocation}
                        value={currentAmount || ''}
                        onChange={(e) =>
                          setProposalAmounts((prev) => ({
                            ...prev,
                            [proposal.caseItem.id]: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-20 h-7 px-2 bg-slate-50/80 focus:bg-white border border-slate-200/80 focus:border-[var(--brand-primary)] rounded-lg text-xs tabular-nums font-semibold text-slate-900 text-right focus:outline-hidden"
                      />
                      <span className="text-[11px] text-slate-500">ج.م</span>
                      {permissions.canEditAllocation && (
                        <button
                          type="button"
                          onClick={() => handleApprovePendingProposal(proposal)}
                          className="inline-flex items-center gap-1 px-2.5 h-7 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-[11px] font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <CheckCircle2 size={12} />
                          <span>اعتماد وتثبيت</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Desktop Table View (>= 1024px) */}
        <div className="hidden lg:block">
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[980px] text-right border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-slate-600 font-semibold">
                  <th className="py-2.5 px-2 text-center w-9" aria-label="توسيع التفاصيل" />
                  <th className="py-2.5 px-2 text-center w-9">م</th>
                  <th className="py-2.5 px-3.5 whitespace-nowrap">الأسرة والكود</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">الرقم القومي</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">الباحث المسؤول</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">الأولوية والتقييم</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">العجز الشهري</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">المبلغ المقرر</th>
                  <th className="py-2.5 px-3.5 whitespace-nowrap">سبب التخصيص</th>
                  <th className="py-2.5 px-3.5 text-center whitespace-nowrap">
                    {isApproved ? 'حالة التسليم الميداني' : 'إجراءات'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {unifiedFilteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-10 text-center text-slate-500 font-medium">
                      مفيش حالات مطابقة للبحث أو التصفية
                    </td>
                  </tr>
                ) : (
                  unifiedFilteredItems.map((item, idx) => {
                    const c = caseMap.get(item.caseId);
                    const isPinnedDirect = isDirectDeductionItem(item);
                    const isExcluded = item.isExcluded;
                    const priorityMeta = getPriorityMeta(item.priority);
                    const isExpanded = Boolean(expandedCaseIds[item.caseId]);
                    const historyList = approvedHistoryByCaseId.get(item.caseId) || [];
                    const totalApprovedHistory = historyList.reduce((s, h) => s + h.amount, 0);
                    const caseVisits = visitsSummaryByCaseId.get(item.caseId) || [];
                    const explanationPoints = c
                      ? calculateCaseAssessment(c, scoringConfig).explanation
                      : [];
                    const notesInfo = notesSummaryByCaseId.get(item.caseId) || {
                      count: 0,
                      latestNote: undefined,
                    };
                    const custodyItemId = `cycle-${currentAllocation.id}-${item.id}`;
                    const deliveredDate =
                      getDeliveredDate(item.caseId, currentAllocation.period, custodyItemId) ||
                      item.deliveredDate;
                    const isDelivered =
                      deliveredCustodyIds.includes(custodyItemId) || Boolean(deliveredDate);
                    const regularSerial = idx - filteredPinnedItems.length + 1;

                    return (
                      <React.Fragment key={item.id}>
                        <tr
                          className={`transition-colors ${
                            isPinnedDirect
                              ? isExpanded
                                ? 'bg-amber-50/60'
                                : 'bg-amber-50/40 hover:bg-amber-50/65'
                              : isExcluded
                              ? 'bg-slate-50/70 text-slate-400'
                              : isExpanded
                              ? 'bg-slate-50/60'
                              : 'hover:bg-slate-50/70'
                          }`}
                        >
                          {/* Expand Toggle (+ Pinned Right Accent Border in RTL) */}
                          <td
                            className={`py-2.5 px-2 text-center ${
                              isPinnedDirect ? 'border-r-2 border-r-amber-500' : ''
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleExpandCase(item.caseId)}
                              aria-expanded={isExpanded}
                              aria-label={
                                isExpanded
                                  ? `طي تفاصيل وسجل ${item.caseName}`
                                  : `عرض ملخص وسجل ${item.caseName}`
                              }
                              title="ملخص الظروف والزيارات والسجل السابق والملاحظات"
                              className={`p-1 rounded-lg transition-colors cursor-pointer ${
                                isExpanded
                                  ? 'text-[var(--brand-primary)] bg-[var(--brand-tint)]'
                                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <ChevronDown
                                size={15}
                                className={`transition-transform duration-150 ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                          </td>

                          {/* Serial / Pin */}
                          <td className="py-2.5 px-2 text-center text-slate-400 tabular-nums">
                            {isPinnedDirect ? (
                              <span
                                title="مثبت أعلى الكشف — استقطاع مباشر"
                                className="inline-flex items-center justify-center"
                              >
                                <Pin size={13} className="text-amber-600" />
                              </span>
                            ) : (
                              regularSerial
                            )}
                          </td>

                          {/* Code & Full Name */}
                          <td className="py-2.5 px-3.5 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <span
                                onClick={() => openCaseDetails(item.caseId, 'profile')}
                                className={`font-semibold cursor-pointer hover:text-[var(--brand-primary)] hover:underline ${
                                  isExcluded ? 'text-slate-500' : 'text-slate-900'
                                }`}
                              >
                                {item.caseName}
                              </span>
                              {isPinnedDirect && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-100/80 text-amber-800 border border-amber-200/80 text-[10px] font-semibold whitespace-nowrap">
                                  {item.itemNature === 'manual_exception'
                                    ? 'استثناء يدوي'
                                    : 'طارئ مقطوع'}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                              <span className="tabular-nums">{item.caseCode}</span>
                              {c?.secondaryName && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{c.secondaryName}</span>
                                </>
                              )}
                              {!isPinnedDirect && item.isVisitOverdue && (
                                <span className={CASE_STATUS_META.needs_update.badgeClassName}>
                                  {CASE_STATUS_META.needs_update.label}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* National ID */}
                          <td className="py-2.5 px-3 whitespace-nowrap tabular-nums text-slate-700">
                            {c?.nationalId || 'مرفق بالملف'}
                          </td>

                          {/* Assigned Researcher */}
                          <td className="py-2.5 px-3 whitespace-nowrap font-medium text-slate-700">
                            {c?.assignedResearcher || 'مش متحدد'}
                          </td>

                          {/* Priority & Score */}
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <span className="tabular-nums font-semibold text-slate-700">
                                {item.score}/100
                              </span>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span className={`text-[11px] ${priorityMeta.className}`}>
                                {priorityMeta.label}
                              </span>
                            </div>
                          </td>

                          {/* Gap */}
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <MoneyDisplay
                              amount={item.financialGap}
                              size="sm"
                              variant={isExcluded ? 'muted' : 'neutral'}
                            />
                          </td>

                          {/* Approved Amount */}
                          <td className="py-2 px-3 whitespace-nowrap">
                            {isExcluded ? (
                              <span className="text-xs font-medium text-slate-400 inline-flex items-center gap-1.5">
                                <MoneyDisplay amount={0} size="sm" variant="muted" />
                                <span>· مستبعد</span>
                              </span>
                            ) : isApproved || !permissions.canEditAllocation ? (
                              <div className="flex items-center gap-1.5">
                                <MoneyDisplay amount={item.approvedAmount} size="md" variant="neutral" />
                                {!isPinnedDirect && item.isManuallyAdjusted && (
                                  <span className="text-[11px] text-slate-500 font-medium">
                                    · معدّل
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <div className="flex items-center">
                                  <input
                                    type="number"
                                    lang="en"
                                    dir="ltr"
                                    min={isPinnedDirect ? 50 : 0}
                                    step={50}
                                    value={item.approvedAmount === 0 ? '' : item.approvedAmount}
                                    placeholder="0"
                                    onChange={(e) => {
                                      const val = Math.max(0, Number(e.target.value) || 0);
                                      updateAllocationItem(currentPeriod, item.id, {
                                        approvedAmount: val,
                                        isManuallyAdjusted: true,
                                      });
                                    }}
                                    className="w-24 px-2.5 py-1 bg-white/90 hover:bg-white focus:bg-white border border-slate-200/80 focus:border-[var(--brand-primary)] rounded-lg text-xs tabular-nums font-semibold text-slate-900 text-right focus:outline-hidden focus:ring-2 focus:ring-[var(--brand-primary)] transition-colors"
                                    title="اكتب المبلغ المقرر صرفه ليُحفظ تلقائياً"
                                  />
                                  <span className="mr-1.5 text-[11px] font-medium text-slate-500">ج.م</span>
                                </div>
                                {!isPinnedDirect && item.isManuallyAdjusted && (
                                  <span
                                    className="text-[11px] text-slate-500 font-medium shrink-0"
                                    title="تم تعديل المبلغ يدوياً"
                                  >
                                    معدّل
                                  </span>
                                )}
                              </div>
                            )}
                          </td>

                          {/* Concise Single-Line Reasoning + Interactive Tooltip */}
                          <td className="py-2.5 px-3.5 whitespace-nowrap">
                            <AllocationReasonCell item={item} />
                          </td>

                          {/* Actions / Field Delivery Status */}
                          <td className="py-2.5 px-3.5 text-center whitespace-nowrap">
                            {!isApproved && permissions.canEditAllocation ? (
                              isPinnedDirect ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    removeDirectDeductionItem(currentPeriod, item.id);
                                    toast.info('تمت إزالة البند من الاستقطاعات المباشرة وإعادة التوزيع');
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50/70 rounded-lg transition-colors cursor-pointer"
                                  title="حذف الاستقطاع المباشر وإعادة التوزيع"
                                  aria-label={`حذف ${item.caseName}`}
                                >
                                  <Trash2 size={15} />
                                </button>
                              ) : (
                                <div className="flex items-center justify-center gap-1.5">
                                  {!isExcluded ? (
                                    <button
                                      type="button"
                                      onClick={() => setExcludingItemId(item.id)}
                                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50/70 rounded-lg transition-colors cursor-pointer"
                                      title="استبعاد مؤقت من الدفعة"
                                    >
                                      <Ban size={15} />
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => toggleExcludeItem(currentPeriod, item.id, false)}
                                      className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200/80 hover:border-[var(--brand-tint-border)] hover:text-[var(--brand-primary)] rounded-lg cursor-pointer transition-colors"
                                    >
                                      إلغاء الاستبعاد
                                    </button>
                                  )}
                                </div>
                              )
                            ) : isExcluded || item.approvedAmount <= 0 ? (
                              <span className="inline-flex items-center justify-center gap-1 text-[11px] text-slate-400 font-medium">
                                <span>مستبعد من الصرف</span>
                              </span>
                            ) : isApproved ? (
                              isDelivered ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeliveryConfirmTarget({
                                      custodyItem: buildCycleCustodyDeliveryItem({
                                        allocation: currentAllocation,
                                        item,
                                        caseObj: c,
                                        isDelivered: true,
                                        deliveredDate,
                                      }),
                                      isDelivered: true,
                                      deliveredDate,
                                    })
                                  }
                                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--brand-tint)] hover:bg-teal-100/70 text-[var(--brand-primary)] border border-[var(--brand-tint-border)] text-[11px] font-semibold transition-colors cursor-pointer tabular-nums"
                                >
                                  <CheckCircle2 size={12} className="text-[var(--brand-primary)] shrink-0" />
                                  <span>
                                    {deliveredDate ? `تم التسليم · ${deliveredDate}` : 'تم التسليم'}
                                  </span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeliveryConfirmTarget({
                                      custodyItem: buildCycleCustodyDeliveryItem({
                                        allocation: currentAllocation,
                                        item,
                                        caseObj: c,
                                        isDelivered: false,
                                      }),
                                      isDelivered: false,
                                    })
                                  }
                                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-slate-600 hover:text-slate-800 border border-slate-200/80 text-[11px] font-medium transition-colors cursor-pointer"
                                >
                                  <Clock size={11} className="text-slate-400 shrink-0" />
                                  <span>بانتظار التسليم</span>
                                </button>
                              )
                            ) : (
                              <span className="inline-flex items-center justify-center gap-1 text-[11px] text-slate-500 font-medium">
                                <Lock size={12} className="text-slate-400" />
                                <span>معتمد</span>
                              </span>
                            )}
                          </td>
                        </tr>

                        {/* Expandable 2x2 Decision-Support Row Panel */}
                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <tr className="bg-slate-50/70">
                              <td colSpan={10} className="p-0">
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={collapseTransition}
                                  className="overflow-hidden"
                                >
                                  <ExpandedCaseDecisionGrid
                                    caseId={item.caseId}
                                    explanationPoints={explanationPoints}
                                    lastVisitDate={c?.lastVisitDate}
                                    caseVisits={caseVisits}
                                    historyList={historyList}
                                    totalApprovedHistory={totalApprovedHistory}
                                    notesInfo={notesInfo}
                                    onOpenCaseTab={openCaseDetails}
                                  />
                                </motion.div>
                              </td>
                            </tr>
                          )}
                        </AnimatePresence>
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile & Tablet Card View (< 1024px) */}
        <div className="lg:hidden divide-y divide-slate-100">
          {unifiedFilteredItems.length === 0 ? (
            <div className="p-8 text-center text-slate-500 font-medium text-xs">
              مفيش حالات مطابقة للبحث أو التصفية
            </div>
          ) : (
            unifiedFilteredItems.map((item) => {
              const c = caseMap.get(item.caseId);
              const isPinnedDirect = isDirectDeductionItem(item);
              const isExcluded = item.isExcluded;
              const priorityMeta = getPriorityMeta(item.priority);
              const isExpanded = Boolean(expandedCaseIds[item.caseId]);
              const historyList = approvedHistoryByCaseId.get(item.caseId) || [];
              const totalApprovedHistory = historyList.reduce((s, h) => s + h.amount, 0);
              const caseVisits = visitsSummaryByCaseId.get(item.caseId) || [];
              const explanationPoints = c
                ? calculateCaseAssessment(c, scoringConfig).explanation
                : [];
              const notesInfo = notesSummaryByCaseId.get(item.caseId) || {
                count: 0,
                latestNote: undefined,
              };
              const custodyItemId = `cycle-${currentAllocation.id}-${item.id}`;
              const deliveredDate =
                getDeliveredDate(item.caseId, currentAllocation.period, custodyItemId) ||
                item.deliveredDate;
              const isDelivered =
                deliveredCustodyIds.includes(custodyItemId) || Boolean(deliveredDate);

              return (
                <div
                  key={item.id}
                  className={`p-3.5 space-y-3 transition-colors ${
                    isPinnedDirect
                      ? 'bg-amber-50/40 border-r-2 border-r-amber-500'
                      : isExcluded
                      ? 'bg-slate-50/70 opacity-80'
                      : 'bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {isPinnedDirect && (
                          <Pin size={12} className="text-amber-600 shrink-0" aria-hidden="true" />
                        )}
                        <span
                          onClick={() => openCaseDetails(item.caseId, 'profile')}
                          className="font-semibold text-sm text-slate-900 cursor-pointer hover:text-[var(--brand-primary)] hover:underline"
                        >
                          {item.caseName}
                        </span>
                        {isPinnedDirect && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-100/80 text-amber-800 border border-amber-200/80 text-[10px] font-semibold">
                            {item.itemNature === 'manual_exception' ? 'استثناء يدوي' : 'طارئ مقطوع'}
                          </span>
                        )}
                        {isApproved && !isExcluded && item.approvedAmount > 0 && (
                          isDelivered ? (
                            <button
                              type="button"
                              onClick={() =>
                                setDeliveryConfirmTarget({
                                  custodyItem: buildCycleCustodyDeliveryItem({
                                    allocation: currentAllocation,
                                    item,
                                    caseObj: c,
                                    isDelivered: true,
                                    deliveredDate,
                                  }),
                                  isDelivered: true,
                                  deliveredDate,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--brand-tint)] hover:bg-teal-100/70 text-[var(--brand-primary)] border border-[var(--brand-tint-border)] text-[10px] font-semibold transition-colors cursor-pointer tabular-nums"
                            >
                              <CheckCircle2 size={10} className="text-[var(--brand-primary)] shrink-0" />
                              <span>
                                {deliveredDate ? `تم التسليم · ${deliveredDate}` : 'تم التسليم'}
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setDeliveryConfirmTarget({
                                  custodyItem: buildCycleCustodyDeliveryItem({
                                    allocation: currentAllocation,
                                    item,
                                    caseObj: c,
                                    isDelivered: false,
                                  }),
                                  isDelivered: false,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200/80 text-slate-600 hover:text-slate-800 border border-slate-200/80 text-[10px] font-medium transition-colors cursor-pointer"
                            >
                              <Clock size={10} className="text-slate-400 shrink-0" />
                              <span>بانتظار التسليم</span>
                            </button>
                          )
                        )}
                        {!isPinnedDirect && item.isVisitOverdue && (
                          <span className={CASE_STATUS_META.needs_update.badgeClassName}>
                            {CASE_STATUS_META.needs_update.label}
                          </span>
                        )}
                        {!isPinnedDirect && item.isManuallyAdjusted && (
                          <span className="text-slate-500 text-[11px] font-medium">
                            · معدّل يدوياً
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span className="tabular-nums">{item.caseCode}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          الرقم القومي:{' '}
                          <span className="tabular-nums">{c?.nationalId || 'مرفق'}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>الباحث: {c?.assignedResearcher || 'مش متحدد'}</span>
                      </div>
                    </div>

                    <div className="text-left shrink-0 text-[11px]">
                      <span className={priorityMeta.className}>{priorityMeta.label}</span>
                      <span className="block tabular-nums text-slate-500 mt-0.5">
                        {item.score}/100
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-2.5 bg-white/80 rounded-xl border border-slate-200/70">
                      <span className="text-[11px] text-slate-500 block font-medium">
                        العجز الشهري
                      </span>
                      <div className="mt-0.5 tabular-nums">
                        <MoneyDisplay
                          amount={item.financialGap}
                          size="sm"
                          variant={isExcluded ? 'muted' : 'neutral'}
                        />
                      </div>
                    </div>

                    <div className="p-2.5 bg-white/80 rounded-xl border border-slate-200/70">
                      <span className="text-[11px] text-slate-500 block font-medium">
                        المبلغ المقرر
                      </span>
                      <div className="mt-1">
                        {isExcluded ? (
                          <span className="text-slate-400 text-xs font-medium">مستبعد</span>
                        ) : isApproved || !permissions.canEditAllocation ? (
                          <div className="tabular-nums">
                            <MoneyDisplay amount={item.approvedAmount} size="sm" variant="neutral" />
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              lang="en"
                              dir="ltr"
                              min={isPinnedDirect ? 50 : 0}
                              step={50}
                              value={item.approvedAmount === 0 ? '' : item.approvedAmount}
                              placeholder="0"
                              onChange={(e) => {
                                const val = Math.max(0, Number(e.target.value) || 0);
                                updateAllocationItem(currentPeriod, item.id, {
                                  approvedAmount: val,
                                  isManuallyAdjusted: true,
                                });
                              }}
                              className="w-full px-2 py-1 bg-white border border-slate-200/80 focus:border-[var(--brand-primary)] rounded-lg text-xs tabular-nums font-semibold text-slate-900 text-right focus:outline-hidden focus:ring-2 focus:ring-[var(--brand-primary)]"
                              title="اكتب المبلغ المقرر صرفه"
                            />
                            <span className="text-[11px] font-medium text-slate-500 shrink-0">
                              ج.م
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-600 bg-white/75 px-3 py-2 rounded-xl border border-slate-200/60 leading-relaxed">
                    {(() => {
                      const reasonMeta = getConciseAllocationReason(item);
                      return (
                        <span className={reasonMeta.toneClass}>
                          <strong className="font-semibold">{reasonMeta.summary}:</strong>{' '}
                          {reasonMeta.detail}
                        </span>
                      );
                    })()}
                  </div>

                  {/* Mobile Expandable Toggle: 2x2 Decision Grid */}
                  <div className="border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      onClick={() => toggleExpandCase(item.caseId)}
                      aria-expanded={isExpanded}
                      className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 hover:text-[var(--brand-primary)] transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <History size={13} className="text-slate-400" />
                        <span>ملخص الظروف والسجل السابق والملاحظات ({notesInfo.count})</span>
                      </span>
                      <ChevronDown
                        size={15}
                        className={`text-slate-400 transition-transform duration-150 ${
                          isExpanded ? 'rotate-180 text-[var(--brand-primary)]' : ''
                        }`}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={collapseTransition}
                          className="overflow-hidden"
                        >
                          <div className="mt-3 rounded-xl overflow-hidden border border-slate-200/80">
                            <ExpandedCaseDecisionGrid
                              caseId={item.caseId}
                              explanationPoints={explanationPoints}
                              lastVisitDate={c?.lastVisitDate}
                              caseVisits={caseVisits}
                              historyList={historyList}
                              totalApprovedHistory={totalApprovedHistory}
                              notesInfo={notesInfo}
                              onOpenCaseTab={openCaseDetails}
                            />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {!isApproved && permissions.canEditAllocation && (
                    <div className="flex items-center justify-end gap-2 pt-1.5 border-t border-slate-100">
                      {isPinnedDirect ? (
                        <button
                          type="button"
                          onClick={() => {
                            removeDirectDeductionItem(currentPeriod, item.id);
                            toast.info('تمت إزالة البند من الاستقطاعات المباشرة وإعادة التوزيع');
                          }}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-rose-600 bg-white hover:bg-rose-50/70 text-xs font-semibold rounded-xl transition-colors cursor-pointer border border-rose-200/80"
                        >
                          <Trash2 size={13} />
                          <span>حذف من الاستقطاعات المباشرة</span>
                        </button>
                      ) : !isExcluded ? (
                        <button
                          type="button"
                          onClick={() => setExcludingItemId(item.id)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-rose-600 bg-white hover:bg-rose-50/70 text-xs font-semibold rounded-xl transition-colors cursor-pointer border border-rose-200/80"
                          title="استبعاد مؤقت من الدفعة"
                        >
                          <Ban size={13} />
                          <span>استبعاد مؤقت من الدفعة</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleExcludeItem(currentPeriod, item.id, false)}
                          className="w-full py-1.5 bg-white text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 hover:text-[var(--brand-primary)] transition-colors cursor-pointer border border-slate-200/80"
                        >
                          إلغاء الاستبعاد
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
      </motion.div>

      {/* Modals */}

      {/* Exclusion Reason Modal */}
      {excludingItemId && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">سبب الاستبعاد من الصرف</h3>
                <p className="text-xs text-slate-500 mt-1">توثيق سبب الاستبعاد المؤقت من الدفعة الحالية</p>
              </div>
              <button
                type="button"
                onClick={() => setExcludingItemId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
                aria-label="إغلاق"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <textarea
                rows={3}
                value={exclusionReasonInput}
                onChange={(e) => setExclusionReasonInput(e.target.value)}
                placeholder="اكتب سبب الاستبعاد بشكل واضح..."
                className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
              />
              <div className="flex justify-end gap-2 text-xs pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setExcludingItemId(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg font-semibold transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={handleConfirmExclusion}
                  className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  تأكيد الاستبعاد
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Approval Confirmation Modal */}
      {showApprovalDialog && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200/80 shadow-xl overflow-hidden">
            <div className="px-5 sm:px-6 py-4 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-bold text-base sm:text-lg text-slate-800 leading-snug">
                  اعتماد الميزانية وقفل الدورة
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  مراجعة المبالغ وتأكيد الاعتماد النهائي
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowApprovalDialog(false)}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer shrink-0"
                aria-label="إغلاق"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                أنت على وشك اعتماد كشف الصرف لدورة{' '}
                <strong className="text-slate-900">
                  {currentAllocation.batchTitle || currentAllocation.periodLabel}
                </strong>{' '}
                بإجمالي{' '}
                <strong className="tabular-nums text-slate-900">
                  {waterfallSummary.totalAllocated.toLocaleString('en-US')} ج.م
                </strong>{' '}
                لـ <strong className="text-slate-900">{waterfallSummary.fundedCasesCount} أسرة</strong>.
              </p>

              {/* Card 1: Waterfall Disbursement & Balance Summary Grid */}
              <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200/80 text-xs space-y-3">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5 pb-2 border-b border-slate-200/80">
                  <ShieldCheck size={15} className="text-slate-400 shrink-0" />
                  <span>ملخص تسلسل الخصم والرصيد:</span>
                </span>
                <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                  <div className="p-3 bg-white rounded-xl border border-slate-200/80 min-w-0">
                    <span className="text-slate-500 font-medium block mb-1 leading-snug">
                      مساعدات مقطوعة واستثناءات:
                    </span>
                    <MoneyDisplay
                      amount={waterfallSummary.directDeductionsTotal ?? 0}
                      size="sm"
                      variant="neutral"
                    />
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-slate-200/80 min-w-0">
                    <span className="text-slate-500 font-medium block mb-1 leading-snug">
                      التوزيع الدوري المنتظم:
                    </span>
                    <MoneyDisplay
                      amount={waterfallSummary.regularAllocatedTotal ?? 0}
                      size="sm"
                      variant="neutral"
                    />
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-slate-200/80 min-w-0">
                    <span className="text-slate-500 font-medium block mb-1 leading-snug">
                      إجمالي الخصم من الخزينة:
                    </span>
                    <MoneyDisplay
                      amount={waterfallSummary.totalAllocated}
                      size="md"
                      variant="teal"
                    />
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-slate-200/80 min-w-0">
                    <span className="text-slate-500 font-medium block mb-1 leading-snug">
                      {isExceptionalCycle ? 'المتبقي بالخزينة الموحدة:' : 'المتبقي للدورة القادمة:'}
                    </span>
                    <MoneyDisplay
                      amount={waterfallSummary.unallocatedBalance}
                      size="md"
                      variant="neutral"
                    />
                  </div>
                </div>
              </div>

              {/* Card 2: General Approval Note for Cycle & Custody Reports */}
              <div className="space-y-1.5 text-xs">
                <label
                  htmlFor="general-approval-note-input"
                  className="text-slate-700 font-semibold flex items-center gap-1.5"
                >
                  <MessageSquareText size={14} className="text-slate-400" />
                  <span>الملاحظة العامة للدورة (اختياري — تظهر بكشوف الصرف والتقارير)</span>
                </label>
                <textarea
                  id="general-approval-note-input"
                  rows={2}
                  value={generalApprovalNoteInput}
                  onChange={(e) => setGeneralApprovalNoteInput(e.target.value)}
                  placeholder="أضف ملاحظة عامة للدورة (اختياري)..."
                  className="w-full p-2.5 text-xs bg-slate-50/70 focus:bg-white border border-slate-200/80 rounded-xl focus:outline-hidden focus:border-[var(--brand-primary)] resize-none"
                />
              </div>

              {/* Card 3: Dedicated Independent Approver Card */}
              <div className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-3 flex items-center justify-between gap-3 text-xs">
                <label
                  htmlFor="approver-name-input"
                  className="text-slate-600 font-medium shrink-0"
                >
                  اسم المسؤول المعتمد:
                </label>
                <input
                  id="approver-name-input"
                  type="text"
                  value={approverName}
                  onChange={(e) => setApproverName(e.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-left font-semibold text-slate-900 focus:outline-hidden truncate"
                />
              </div>

              {!approvalValidation.isValid && approvalValidation.errors.length > 0 && (
                <div className="p-2.5 bg-rose-50/80 border border-rose-200 rounded-xl text-[11px] text-rose-700 font-medium">
                  {approvalValidation.errors[0]}
                </div>
              )}

              {/* Full-Width Vertical Decision Action Stack */}
              <div className="flex flex-col gap-2 text-xs pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={!approvalValidation.isValid}
                  onClick={handleConfirmApproval}
                  className="w-full h-11 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-colors cursor-pointer flex items-center justify-center"
                >
                  تأكيد الاعتماد وقفل الدورة
                </button>
                <button
                  type="button"
                  onClick={() => setShowApprovalDialog(false)}
                  className="w-full h-10 bg-transparent text-slate-600 hover:bg-slate-100 rounded-xl font-normal transition-colors cursor-pointer flex items-center justify-center"
                >
                  تراجع
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cycle Approval Success Modal (Hybrid Post-Approval Workflow) */}
      <AnimatePresence>
        {approvedSuccessInfo && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cycle-approved-success-title"
            className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setApprovedSuccessInfo(null)}
          >
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }
              }
              onClick={(e) => e.stopPropagation()}
              className="relative bg-white rounded-2xl max-w-md w-full border border-slate-200/80 shadow-xl overflow-hidden"
            >
              <div className="relative px-6 pt-8 pb-6 text-center bg-[radial-gradient(ellipse_at_top,rgba(0,87,86,0.10),transparent_68%)]">
                <button
                  type="button"
                  onClick={() => setApprovedSuccessInfo(null)}
                  className="absolute top-3.5 left-3.5 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100/80 transition-colors cursor-pointer"
                  aria-label="إغلاق"
                >
                  <X size={16} />
                </button>

                {/* Centered Elevated Teal Icon Badge */}
                <div className="mx-auto w-14 h-14 rounded-full bg-white border border-slate-100 shadow-md shadow-slate-900/[0.06] flex items-center justify-center mb-4">
                  <CheckCircle2 size={26} className="text-[#005756]" strokeWidth={2.1} />
                </div>

                <h3
                  id="cycle-approved-success-title"
                  className="text-base sm:text-lg font-bold text-slate-900 tracking-tight"
                >
                  تم اعتماد الدورة وقفلها بنجاح
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed max-w-sm mx-auto tabular-nums">
                  تم اعتماد كشف «{approvedSuccessInfo.title}» وخصم{' '}
                  <span className="font-semibold text-slate-700">
                    {approvedSuccessInfo.totalAllocated.toLocaleString('en-US')} ج.م
                  </span>{' '}
                  {formatFundedFamiliesForSummary(approvedSuccessInfo.fundedCount)} من الخزينة. تقدر دلوقتي تفتح الكشف في التقارير أو تحمّله مباشرة.
                </p>

                {/* Stacked Full-Width Action Buttons */}
                <div className="mt-6 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setReportsTargetPeriod(approvedSuccessInfo.period);
                      setApprovedSuccessInfo(null);
                      setActiveSection('reports');
                    }}
                    className="group w-full h-11 px-4 rounded-xl bg-[#005756] hover:bg-[#004847] text-white text-xs sm:text-sm font-medium shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>فتح في التقارير والكشوف</span>
                    <ArrowLeft
                      size={16}
                      className="shrink-0 group-hover:-translate-x-1 transition-transform"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadPostApprovalQuickExcel}
                    className="w-full h-10 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 text-xs sm:text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <FileSpreadsheet size={15} className="text-slate-400 shrink-0" />
                    <span>تحميل كشف الصرف الميداني (Excel)</span>
                  </button>
                </div>

                {/* Quiet Dismiss Action */}
                <button
                  type="button"
                  onClick={() => setApprovedSuccessInfo(null)}
                  className="text-xs text-slate-400 hover:text-slate-700 transition-colors py-1 px-2 cursor-pointer font-normal mt-3 inline-block"
                >
                  البقاء هنا
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Exceptional Unlock Confirmation Modal */}
      {showUnlockDialog && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg text-slate-800">
                  فتح الدورة المعتمدة للتعديل
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  دورة: {currentAllocation.periodLabel} · سجل المراجعة
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowUnlockDialog(false);
                  setUnlockReasonInput('');
                  setUnlockError('');
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
                aria-label="إغلاق"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-[11px] text-slate-500 bg-slate-50 rounded-xl border border-slate-200/80 px-3.5 py-2.5 leading-relaxed">
                أول ما تفتح التعديل، الدورة هترجع لحالة (مسودة) عشان تقدر تعدل المبالغ، وهيتسجل اسمك وسبب التعديل في سجل المراجعة.
              </p>

              {unlockError && (
                <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-lg text-rose-700 text-xs font-medium">
                  {unlockError}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <ShieldAlert size={14} className="text-slate-400" />
                  <span>سبب فتح التعديل <span className="text-rose-500">*</span></span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={unlockReasonInput}
                  onChange={(e) => {
                    setUnlockReasonInput(e.target.value);
                    setUnlockError('');
                  }}
                  placeholder="اكتب سبب فتح الميزانية للتعديل..."
                  className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)] resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 text-xs pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowUnlockDialog(false);
                    setUnlockReasonInput('');
                    setUnlockError('');
                  }}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg font-semibold transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={handleConfirmUnlock}
                  className="px-5 py-2 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Unlock size={14} />
                  <span>تأكيد فتح التعديل</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Disbursement Cycle Modal */}
      <NewAllocationCycleModal
        isOpen={isNewCycleModalOpen}
        onClose={() => setIsNewCycleModalOpen(false)}
        unrestrictedBalance={actualUnrestricted}
        cases={cases}
        scoringConfig={scoringConfig}
        onCreateCycle={(data) => {
          const created = createAllocationCycle(data);
          setCurrentPeriod(created.period);
          setBudgetInput(created.totalBudget);
          toast.success(`تم فتح دورة «${created.batchTitle}» وتجهيز كشف الصرف`);
        }}
      />

      {/* Field Delivery Date Confirmation Modal */}
      <DeliveryConfirmModal
        target={deliveryConfirmTarget}
        onClose={() => setDeliveryConfirmTarget(null)}
        onConfirm={confirmCustodyItemDelivered}
        onRevert={revertCustodyItemDelivery}
      />

      {/* Manual Exception Modal (Pins direct deduction row at top of unified table) */}
      {isExceptionModalOpen && !isApproved && permissions.canEditAllocation && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200/80 shadow-xl overflow-hidden">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  إضافة استثناء يدوي مباشر
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  يُخصم فوراً من السقف المقرر ويُثبت أعلى كشف الصرف
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsExceptionModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
                aria-label="إغلاق"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitManualException} className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  الحالة المستهدفة
                </label>
                <CustomSelect
                  size="sm"
                  value={effectiveCandidateId}
                  onChange={handleCandidateSelect}
                  options={manualExceptionCandidates.map((cand) => ({
                    value: cand.caseItem.id,
                    label: `${cand.caseItem.code} · ${cand.caseItem.fullName} (${cand.statusLabel})`,
                  }))}
                  ariaLabel="اختيار حالة الاستثناء اليدوي"
                  triggerClassName="bg-white border-slate-200/80 text-xs font-medium"
                  menuMinWidth={320}
                />
                {selectedExceptionCandidate && (
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    وضع الملف:{' '}
                    <strong className="text-slate-700">
                      {selectedExceptionCandidate.statusLabel}
                    </strong>{' '}
                    — {selectedExceptionCandidate.reasonSummary}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  مبلغ الاستثناء (ج.م)
                </label>
                <input
                  type="number"
                  lang="en"
                  dir="ltr"
                  min={50}
                  step={50}
                  required
                  value={exceptionAmount || ''}
                  onChange={(e) => setExceptionAmount(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full h-9 px-3 bg-white border border-slate-200/80 focus:border-[var(--brand-primary)] rounded-xl text-xs tabular-nums font-semibold text-slate-900 text-right focus:outline-hidden focus:ring-2 focus:ring-[var(--brand-primary)]/20"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  مبرر الاستثناء المعتمد <span className="text-rose-600">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={exceptionReason}
                  onChange={(e) => setExceptionReason(e.target.value)}
                  placeholder="مثال: اعتماد استثنائي لحين استخراج شهادة الميلاد المفقودة..."
                  className="w-full p-2.5 text-xs bg-white border border-slate-200/80 focus:border-[var(--brand-primary)] rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[var(--brand-primary)]/20 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 text-xs pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsExceptionModalOpen(false)}
                  className="px-4 h-9 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl font-semibold transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 h-9 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  تثبيت أعلى الكشف وخصم المبلغ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
