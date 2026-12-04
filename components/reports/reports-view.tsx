'use client';

import React, { useState, useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '@/context/app-context';
import {
  FileSpreadsheet,
  Printer,
  FileText,
  Calendar,
  Clock,
  AlertTriangle,
  Zap,
  PieChart,
  User,
  Users,
  CheckCircle2,
  ChevronUp,
  FileCheck2,
} from 'lucide-react';
import {
  exportMonthlyAllocationToExcel,
  exportResearcherAllocationToExcel,
  exportQuickFieldDeliveryToExcel,
  exportExceptionsToExcel,
  exportOverdueToExcel,
  exportVouchersToExcel,
  exportDonationsToExcel,
} from '@/services/excel-export';
import { MoneyDisplay } from '@/components/common/money-display';
import { BeneficiaryCase, FastTrackDisbursementOrder } from '@/types';
import { CustodyPrintModal } from '@/components/reports/custody-print-modal';
import { QuickFieldDeliveryModal } from '@/components/reports/quick-field-delivery-modal';
import { UrgentVoucherPrintModal } from '@/components/reports/urgent-voucher-print-modal';
import { tafqeetNumberToArabicWords } from '@/lib/tafqeet';
import { getDefaultDeliveryNote, getEffectivePayoutMethod } from '@/lib/payout-helpers';
import { formatAllocationCycleDropdownLabel } from '@/services/allocation-engine';
import { CustomSelect } from '@/components/ui/custom-select';
import {
  DeliveryProofPreviewModal,
  DeliveryProofPreviewTarget,
} from '@/components/custody/delivery-proof-modal';
import {
  getDataUpdateIntervalDays,
  normalizeCaseStatus,
} from '@/lib/case-status';

function formatBeneficiaryDisplayName(caseObj?: BeneficiaryCase, fallbackName?: string): string {
  if (!caseObj) return fallbackName || 'غير محدد';
  const primary = caseObj.primaryName || caseObj.fullName;
  if (caseObj.secondaryName && caseObj.secondaryName.trim()) {
    return `${primary} (${caseObj.secondaryName.trim()})`;
  }
  return primary;
}

function formatEligibleCasesCount(count: number): string {
  if (count === 0) return '0 حالة مستحقة';
  if (count === 1) return 'حالة واحدة مستحقة';
  if (count === 2) return 'حالتان مستحقتان';
  if (count >= 3 && count <= 10) return `${count} حالات مستحقة`;
  return `${count} حالة مستحقة`;
}

export function ReportsView() {
  const {
    allocations,
    generateOrRefreshAllocation,
    syncDraftAllocations,
    cases,
    donations,
    fastTrackOrders,
    getDeliveryProof,
    deliveredCustodyIds,
    scoringConfig,
  } = useApp();
  const updateIntervalDays = getDataUpdateIntervalDays(scoringConfig);

  // عزل اختيار الدورة محلياً داخل شاشة التقارير (Local State) دون التأثير على الصفحة الرئيسية
  const [selectedPeriod, setSelectedPeriod] = useState<string>(() => {
    const entries = Object.entries(allocations);
    if (entries.length === 0) return '2026-10';
    const approved = entries.filter(
      ([, a]) => a.status === 'approved' || a.status === 'closed'
    );
    const pool = approved.length > 0 ? approved : entries;
    return [...pool].sort(([, a], [, b]) =>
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

  const [selectedResearcher, setSelectedResearcher] = useState<string>('all');
  const [isQuickPrintModalOpen, setIsQuickPrintModalOpen] = useState(false);
  const [isSolidarityModalOpen, setIsSolidarityModalOpen] = useState(false);
  const [selectedVoucherOrder, setSelectedVoucherOrder] = useState<FastTrackDisbursementOrder | null>(null);
  const [previewProofTarget, setPreviewProofTarget] = useState<DeliveryProofPreviewTarget | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const sectionTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: 'easeOut' as const };

  // حالة لتخزين ملاحظات الإدارة والتسليم الميداني القابلة للتعديل الحي
  const [fieldNotes, setFieldNotes] = useState<Record<string, string>>({});

  // خريطة الحالات لسرعة البحث
  const caseMap = useMemo(() => {
    const map = new Map<string, BeneficiaryCase>();
    cases.forEach((c) => map.set(c.id, c));
    return map;
  }, [cases]);

  // قائمة الباحثين الميدانيين
  const researchers = useMemo(() => {
    const set = new Set<string>();
    cases.forEach((c) => {
      if (c.assignedResearcher) set.add(c.assignedResearcher);
    });
    return Array.from(set).sort();
  }, [cases]);

  // الحالات المستحقة للصرف في الكشف السريع (غير المستبعدة ولها مبلغ أكبر من 0)
  const activeQuickItems = useMemo(() => {
    if (!currentAllocation) return [];
    let items = currentAllocation.items.filter((i) => !i.isExcluded && i.approvedAmount > 0);
    if (selectedResearcher !== 'all') {
      items = items.filter((item) => {
        const caseObj = caseMap.get(item.caseId);
        return caseObj && caseObj.assignedResearcher === selectedResearcher;
      });
    }
    return items;
  }, [currentAllocation, selectedResearcher, caseMap]);

  // إجمالي مبلغ العهدة المسلمة للباحث
  const totalCustodyAmount = useMemo(
    () => activeQuickItems.reduce((sum, item) => sum + item.approvedAmount, 0),
    [activeQuickItems]
  );

  // الحالات الأخرى للتقارير الثانوية
  const overdueCases = useMemo(
    () =>
      cases.filter(
        (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'needs_update'
      ),
    [cases]
  );
  const exceptionCases = useMemo(
    () =>
      cases.filter(
        (c) =>
          c.vulnerability.incompleteDocuments ||
          Boolean(c.vulnerability.exceptionApproved)
      ),
    [cases]
  );

  // تصدير كشف الصرف الميداني السريع (4 أعمدة)
  const handleExportQuickExcel = () => {
    if (!currentAllocation) return;
    exportQuickFieldDeliveryToExcel(
      currentAllocation,
      cases,
      selectedResearcher,
      fieldNotes
    );
  };

  // تصدير الكشف الرسمي
  const handleExportSolidarityExcel = () => {
    if (!currentAllocation) return;
    if (selectedResearcher !== 'all') {
      exportResearcherAllocationToExcel(currentAllocation, cases, selectedResearcher);
    } else {
      exportMonthlyAllocationToExcel(currentAllocation, cases);
    }
  };

  return (
    <>
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={sectionTransition}
        className="space-y-6"
      >
        {/* 1. HERO BENTO CARD: كشوف الصرف الميداني السريعة للباحثين */}
      <div className="bg-white rounded-xl border border-slate-200/70 shadow-none p-5 sm:p-6 space-y-5">
        {/* Header & Main Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              كشوف الصرف الميداني للباحثين
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
              تسليم العهدة الميدانية · إعداد وطباعة كشوف الصرف وتصدير البيانات
            </p>
          </div>

          {/* Action Buttons: Single Primary CTA on top + 2-col secondary grid on mobile, inline row on sm+ */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap lg:flex-nowrap items-stretch sm:items-center gap-2.5 sm:gap-2 shrink-0">
            {/* Quick Print Button (Single Primary CTA) */}
            <button
              type="button"
              onClick={() => setIsQuickPrintModalOpen(true)}
              disabled={activeQuickItems.length === 0}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 sm:h-10 inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none text-white text-xs font-bold rounded-xl shadow-xs shadow-teal-950/15 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="طباعة كشف الصرف الميداني للباحث"
            >
              <Printer size={15} className="shrink-0" />
              <span>طباعة كشف الصرف الميداني</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5 sm:contents">
              {/* Quick Excel Export (Calm Secondary) */}
              <button
                type="button"
                onClick={handleExportQuickExcel}
                disabled={activeQuickItems.length === 0}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 sm:h-10 inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2.5 sm:py-2 bg-white hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none text-slate-700 text-xs font-semibold rounded-xl border border-slate-200/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="تصدير كشف الصرف الميداني إلى ملف إكسل (.xlsx)"
              >
                <FileSpreadsheet size={15} className="text-slate-400 shrink-0" />
                <span>تصدير إكسل</span>
              </button>

              {/* Solidarity Full Official Report Button (Calm Secondary, Concise Mobile Label) */}
              <button
                type="button"
                onClick={() => setIsSolidarityModalOpen(true)}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 sm:h-10 inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2.5 sm:py-2 bg-white hover:bg-slate-50 active:scale-[0.98] text-slate-700 text-xs font-semibold rounded-xl border border-slate-200/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="فتح الكشف الإداري المفصل المعتمد للتضامن الاجتماعي"
              >
                <FileText size={15} className="text-slate-400 shrink-0" />
                <span>الكشف الرسمي</span>
              </button>
            </div>
          </div>
        </div>

        {/* Filter Toolbar & Custody Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          {/* Filters Bar: 2 columns on mobile, 8 cols on desktop */}
          <div className="lg:col-span-8 p-3 bg-slate-50/60 rounded-xl border border-slate-200/70 grid grid-cols-2 gap-2.5 items-end">
            {/* Batch Selector */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-500 mb-1 flex items-center gap-1.5 truncate">
                <Calendar size={13} className="text-[var(--brand-primary)] shrink-0" />
                <span className="truncate">الدفعة المعتمدة:</span>
              </label>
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
                ariaLabel="اختيار الدفعة المعتمدة"
                triggerClassName="rounded-lg text-xs sm:text-sm font-normal"
              />
            </div>

            {/* Researcher Selector */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-500 mb-1 flex items-center gap-1.5 truncate">
                <User size={13} className="text-[var(--brand-primary)] shrink-0" />
                <span className="truncate">الباحث المسؤول:</span>
              </label>
              <CustomSelect
                size="sm"
                value={selectedResearcher}
                onChange={setSelectedResearcher}
                options={[
                  { value: 'all', label: 'كافة الباحثين (شامل)' },
                  ...researchers.map((r) => ({ value: r, label: r })),
                ]}
                ariaLabel="اختيار الباحث المسؤول"
                triggerClassName="rounded-lg text-xs sm:text-sm font-normal"
              />
            </div>
          </div>

          {/* Custody Amount Box */}
          <div className="lg:col-span-4 p-3.5 bg-slate-50/80 rounded-xl border border-slate-200/80 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-600">إجمالي العهدة النقدية المطلوبة</span>
              <span className="text-[11px] font-semibold tabular-nums text-slate-500">
                {formatEligibleCasesCount(activeQuickItems.length)}
              </span>
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <div className="text-xl font-black text-slate-900 tabular-nums">
                {totalCustodyAmount.toLocaleString('en-US')}
              </div>
              <span className="text-xs font-bold text-slate-500">ج.م</span>
            </div>
            <div className="text-[11px] text-slate-500 font-medium truncate mt-0.5" title={tafqeetNumberToArabicWords(totalCustodyAmount)}>
              فقط {tafqeetNumberToArabicWords(totalCustodyAmount)}
            </div>
          </div>
        </div>

        {/* Interactive Cases Table Preview (Inline Notes Input) */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <span>كشف الحالات الميدانية وملاحظات التسليم:</span>
              <span className="text-slate-400 font-normal">
                (يمكنك إضافة أو تعديل ملاحظات التوجيه الميداني لكل حالة قبل الطباعة)
              </span>
            </span>
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <table className="w-full text-right border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <th className="py-3 px-3 text-center w-12">م</th>
                  <th className="py-3 px-4 w-72 whitespace-nowrap">اسم الحالة وشهرتها</th>
                  <th className="py-3 px-4 w-36 whitespace-nowrap">المبلغ المقرر صرفه</th>
                  <th className="py-3 px-3 w-36 whitespace-nowrap text-center">حالة التسليم</th>
                  <th className="py-3 px-4">ملاحظات الإدارة والتسليم الميداني</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeQuickItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400 font-medium">
                      لا توجد حالات مستحقة للصرف مطابقة للمحددات المختارة
                    </td>
                  </tr>
                ) : (
                  activeQuickItems.map((item, idx) => {
                    const caseObj = caseMap.get(item.caseId);
                    const displayName = formatBeneficiaryDisplayName(caseObj, item.caseName);
                    const currentNote =
                      fieldNotes[item.id] !== undefined
                        ? fieldNotes[item.id]
                        : getDefaultDeliveryNote(caseObj);
                    const custodyItemId = currentAllocation
                      ? `cycle-${currentAllocation.id}-${item.id}`
                      : undefined;
                    const proof =
                      getDeliveryProof(item.caseId, currentAllocation?.period, custodyItemId) ||
                      item.deliveryProof;
                    const isDelivered =
                      (custodyItemId && deliveredCustodyIds.includes(custodyItemId)) ||
                      Boolean(proof);

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                        {/* 1. مسلسل */}
                        <td className="py-3 px-3 text-center text-slate-400 tabular-nums font-bold">
                          {idx + 1}
                        </td>

                        {/* 2. اسم الحالة وشهرتها */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-bold text-slate-900">{displayName}</div>
                          <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                            <span className="tabular-nums font-semibold text-slate-700">{item.caseCode}</span>
                            <span>·</span>
                            <span>الباحث: {caseObj?.assignedResearcher || 'غير محدد'}</span>
                          </div>
                        </td>

                        {/* 3. المبلغ المقرر صرفه */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="text-sm font-bold text-slate-800 tabular-nums">
                            {item.approvedAmount.toLocaleString('en-US')} ج.م
                          </div>
                        </td>

                        {/* 4. حالة التسليم */}
                        <td className="py-3 px-3 whitespace-nowrap text-center">
                          {proof ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewProofTarget({
                                  caseName: displayName,
                                  caseCode: item.caseCode,
                                  amount: item.approvedAmount,
                                  batchTitle:
                                    currentAllocation?.batchTitle ||
                                    currentAllocation?.periodLabel ||
                                    currentPeriod,
                                  researcherName: caseObj?.assignedResearcher,
                                  payoutMethod: caseObj
                                    ? getEffectivePayoutMethod(caseObj.payoutMethod)
                                    : undefined,
                                  walletNumber: caseObj?.walletNumber,
                                  proof,
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap bg-[var(--brand-tint)] hover:bg-teal-100/70 text-[var(--brand-primary)] transition-colors cursor-pointer"
                              title="اضغط لمعاينة صورة وتفاصيل إثبات التسليم"
                            >
                              <FileCheck2 className="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0" />
                              <span>موثق بإثبات</span>
                            </button>
                          ) : isDelivered ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap bg-[var(--brand-tint)] text-[var(--brand-primary)]">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0" />
                              <span>تم التسليم</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap bg-slate-100 text-slate-600">
                              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>بانتظار التسليم</span>
                            </span>
                          )}
                        </td>

                        {/* 5. ملاحظات الإدارة والتسليم الميداني (حقل إدخال مباشر) */}
                        <td className="py-2 px-4">
                          <input
                            type="text"
                            value={currentNote}
                            onChange={(e) => {
                              const val = e.target.value;
                              setFieldNotes((prev) => ({
                                ...prev,
                                [item.id]: val,
                              }));
                            }}
                            placeholder="ملاحظة تسليم اختيارية للباحث..."
                            className="w-full h-10 px-3 py-2 bg-slate-50/70 hover:bg-white focus:bg-white border border-slate-200 focus:border-[var(--brand-primary)] rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-1 focus:ring-[var(--brand-primary)] transition"
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Stack */}
          <div className="md:hidden space-y-3">
            {activeQuickItems.length === 0 ? (
              <div className="p-6 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs">
                لا توجد حالات مستحقة للصرف مطابقة للمحددات
              </div>
            ) : (
              activeQuickItems.map((item, idx) => {
                const caseObj = caseMap.get(item.caseId);
                const displayName = formatBeneficiaryDisplayName(caseObj, item.caseName);
                const currentNote =
                  fieldNotes[item.id] !== undefined
                    ? fieldNotes[item.id]
                    : getDefaultDeliveryNote(caseObj);
                const custodyItemId = currentAllocation
                  ? `cycle-${currentAllocation.id}-${item.id}`
                  : undefined;
                const proof =
                  getDeliveryProof(item.caseId, currentAllocation?.period, custodyItemId) ||
                  item.deliveryProof;
                const isDelivered =
                  (custodyItemId && deliveredCustodyIds.includes(custodyItemId)) ||
                  Boolean(proof);

                return (
                  <div key={item.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-slate-900">{displayName}</div>
                        <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                          <span className="tabular-nums text-slate-400 font-semibold">#{idx + 1}</span>
                          <span>·</span>
                          <span className="tabular-nums font-semibold text-teal-800">{item.caseCode}</span>
                          <span>·</span>
                          <span>الباحث: {caseObj?.assignedResearcher || 'غير محدد'}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <div className="font-bold text-sm text-slate-800 tabular-nums">
                          <span>{item.approvedAmount.toLocaleString('en-US')}</span>
                          <span className="text-xs mr-0.5"> ج.م</span>
                        </div>
                        {proof ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewProofTarget({
                                caseName: displayName,
                                caseCode: item.caseCode,
                                amount: item.approvedAmount,
                                batchTitle:
                                  currentAllocation?.batchTitle ||
                                  currentAllocation?.periodLabel ||
                                  currentPeriod,
                                researcherName: caseObj?.assignedResearcher,
                                payoutMethod: caseObj
                                  ? getEffectivePayoutMethod(caseObj.payoutMethod)
                                  : undefined,
                                walletNumber: caseObj?.walletNumber,
                                proof,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap bg-[var(--brand-tint)] hover:bg-teal-100/70 text-[var(--brand-primary)] transition-colors cursor-pointer"
                            title="اضغط لمعاينة صورة وتفاصيل إثبات التسليم"
                          >
                            <FileCheck2 className="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0" />
                            <span>موثق بإثبات</span>
                          </button>
                        ) : isDelivered ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap bg-[var(--brand-tint)] text-[var(--brand-primary)]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0" />
                            <span>تم التسليم</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap bg-slate-100 text-slate-600">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>بانتظار التسليم</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-500 block mb-1">
                        ملاحظة التسليم للباحث:
                      </label>
                      <input
                        type="text"
                        value={currentNote}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFieldNotes((prev) => ({
                            ...prev,
                            [item.id]: val,
                          }));
                        }}
                        placeholder="ملاحظة تسليم اختيارية للباحث..."
                        className="w-full h-9 px-2.5 py-1.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-lg text-xs sm:text-sm font-normal text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-1 focus:ring-[var(--brand-primary)] transition"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* 2. SECONDARY BENTO GRID: التقارير الرقابية والإدارية الأخرى */}
      <div>
        <div className="mb-3">
          <h3 className="text-sm font-bold text-slate-900">التقارير الرقابية والمالية الإضافية</h3>
          <p className="text-xs text-slate-500">
            تصدير كشوفات المتابعة والتدقيق الإداري والمالي المعتمدة
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: متأخرات الزيارات والأبحاث */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-none flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="p-2 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-500">
                  <Clock size={16} />
                </span>
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    overdueCases.length > 0 ? 'text-rose-600' : 'text-slate-500'
                  }`}
                >
                  {overdueCases.length} متأخرة
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900">متأخرات الأبحاث الميدانية</h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                حصر الحالات التي تجاوزت {updateIntervalDays} يوم دون زيارة ميدانية لتجديد ملف الاستحقاق.
              </p>
            </div>
            <button
              type="button"
              onClick={() => exportOverdueToExcel(overdueCases)}
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              <FileSpreadsheet size={14} className="text-slate-400 shrink-0" />
              <span>تصدير إكسل ({overdueCases.length})</span>
            </button>
          </div>

          {/* Card 2: أذونات الصرف الفوري */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-none flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="p-2 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-500">
                  <Zap size={16} />
                </span>
                <span className="text-xs font-semibold tabular-nums text-slate-500">
                  {fastTrackOrders.length} إذن فوري
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900">أذونات الصرف الفوري</h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                إدارة وطباعة أذونات المساعدات النقدية الطارئة والعمليات العاجلة.
              </p>
            </div>
            <div className={`grid gap-2 ${fastTrackOrders.length > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <button
                type="button"
                onClick={() => exportVouchersToExcel(fastTrackOrders)}
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                <FileSpreadsheet size={14} className="text-slate-400 shrink-0" />
                <span>إكسل</span>
              </button>
              {fastTrackOrders.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedVoucherOrder(fastTrackOrders[0])}
                  className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                  title="معاينة إذن الصرف المالي A4"
                >
                  <Printer size={14} className="text-slate-400 shrink-0" />
                  <span>طباعة A4</span>
                </button>
              )}
            </div>
          </div>

          {/* Card 3: كشف الاستثناءات ونقص المستندات */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-none flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="p-2 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-500">
                  <AlertTriangle size={16} />
                </span>
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    exceptionCases.length > 0 ? 'text-rose-600' : 'text-slate-500'
                  }`}
                >
                  {exceptionCases.length} استثناء
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900">الاستثناءات ونقص الأوراق</h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                متابعة الحالات التي حظيت باعتماد إنساني استثنائي أو نقص في الأوراق.
              </p>
            </div>
            <button
              type="button"
              onClick={() => exportExceptionsToExcel(exceptionCases)}
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              <FileSpreadsheet size={14} className="text-slate-400 shrink-0" />
              <span>تصدير إكسل ({exceptionCases.length})</span>
            </button>
          </div>

          {/* Card 4: تقرير التبرعات والمحافظ المقيدة */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-none flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="p-2 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-500">
                  <PieChart size={16} />
                </span>
                <span className="text-xs font-semibold tabular-nums text-slate-500">
                  {donations.length} حركة
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900">التبرعات والمحافظ المقيدة</h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                متابعة أرصدة الصناديق والمصارف الشرعية وأموال الزكاة والصدقات.
              </p>
            </div>
            <button
              type="button"
              onClick={() => exportDonationsToExcel(donations)}
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              <FileSpreadsheet size={14} className="text-slate-400 shrink-0" />
              <span>تصدير إكسل ({donations.length})</span>
            </button>
          </div>
        </div>
      </div>
      </motion.div>

      {/* MODALS */}

      {/* 1. Quick Field Delivery Modal (A4 Print / PDF) */}
      {isQuickPrintModalOpen && currentAllocation && (
        <QuickFieldDeliveryModal
          isOpen={isQuickPrintModalOpen}
          onClose={() => setIsQuickPrintModalOpen(false)}
          allocation={currentAllocation}
          cases={cases}
          researcherName={selectedResearcher}
          fieldNotes={fieldNotes}
        />
      )}

      {/* 2. Official Full Solidarity Custody Modal (Unchanged Legacy Report) */}
      {isSolidarityModalOpen && currentAllocation && (
        <CustodyPrintModal
          isOpen={isSolidarityModalOpen}
          onClose={() => setIsSolidarityModalOpen(false)}
          allocation={currentAllocation}
          cases={cases}
          initialResearcher={selectedResearcher}
        />
      )}

      {/* 3. Fast Track Urgent Voucher Modal */}
      {selectedVoucherOrder && (
        <UrgentVoucherPrintModal
          isOpen={Boolean(selectedVoucherOrder)}
          onClose={() => setSelectedVoucherOrder(null)}
          order={selectedVoucherOrder}
          availableOrders={fastTrackOrders}
          onSelectOrder={setSelectedVoucherOrder}
        />
      )}

      {/* 4. Delivery Proof Preview Modal */}
      <DeliveryProofPreviewModal
        target={previewProofTarget}
        onClose={() => setPreviewProofTarget(null)}
      />
    </>
  );
}
