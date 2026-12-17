'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Printer,
  X,
  FileText,
  Scissors,
  CheckCircle2,
  Building2,
  Calendar,
  User,
  Info,
} from 'lucide-react';
import { MonthlyAllocation, BeneficiaryCase, AllocationItem } from '@/types';
import { tafqeetNumberToArabicWords } from '@/lib/tafqeet';
import { formatAllocationItemNatureLabel, isDirectDeductionItem } from '@/lib/allocation-waterfall';
import { CustomSelect } from '@/components/ui/custom-select';
import { IhsanLogo } from '@/components/ui/ihsan-logo';
import { useApp } from '@/context/app-context';

interface CustodyPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  allocation: MonthlyAllocation;
  cases: BeneficiaryCase[];
  initialResearcher?: string;
}

function formatDisplayName(caseObj?: BeneficiaryCase, fallbackName?: string): string {
  if (!caseObj) return fallbackName || 'غير محدد';
  const primary = caseObj.primaryName || caseObj.fullName;
  if (caseObj.secondaryName && caseObj.secondaryName.trim()) {
    return `${primary} (${caseObj.secondaryName.trim()})`;
  }
  return primary;
}

export function CustodyPrintModal({
  isOpen,
  onClose,
  allocation,
  cases,
  initialResearcher = 'all',
}: CustodyPrintModalProps) {
  const { organizationBranding, updateOrganizationBranding } = useApp();
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'ledger' | 'slips'>('ledger');
  const [selectedResearcher, setSelectedResearcher] = useState<string>(initialResearcher);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  const caseMap = useMemo(() => {
    const map = new Map<string, BeneficiaryCase>();
    cases.forEach((c) => map.set(c.id, c));
    return map;
  }, [cases]);

  // استخراج قائمة الباحثين الميدانيين
  const researchers = useMemo(() => {
    const set = new Set<string>();
    cases.forEach((c) => {
      if (c.assignedResearcher) set.add(c.assignedResearcher);
    });
    return Array.from(set).sort();
  }, [cases]);

  // الحالات المشمولة بالطباعة (حسب الباحث المختار)
  const printItems = useMemo(() => {
    let items = allocation.items;
    if (selectedResearcher !== 'all') {
      items = items.filter((item) => {
        const c = caseMap.get(item.caseId);
        return c && c.assignedResearcher === selectedResearcher;
      });
    }
    // في قسائم الاستلام الفردية، تقتصر الطباعة على الحالات المستحقة غير المستبعدة
    if (activeTab === 'slips') {
      return items.filter((i) => !i.isExcluded && i.approvedAmount > 0);
    }
    return items;
  }, [allocation.items, selectedResearcher, caseMap, activeTab]);

  // تجميع قسائم الاستلام الفردية (3 قسائم في كل ورقة A4 بالضبط)
  const slipsChunks = useMemo(() => {
    const chunks: AllocationItem[][] = [];
    for (let i = 0; i < printItems.length; i += 3) {
      chunks.push(printItems.slice(i, i + 3));
    }
    return chunks;
  }, [printItems]);

  const activeFundedItems = useMemo(
    () => printItems.filter((i) => !i.isExcluded && i.approvedAmount > 0),
    [printItems]
  );

  const totalCustodyAmount = useMemo(
    () => activeFundedItems.reduce((sum, i) => sum + i.approvedAmount, 0),
    [activeFundedItems]
  );

  const sessionMinutesNum = allocation.sessionMinutesNumber || '—';
  const sessionMinutesDate =
    allocation.sessionMinutesDate ||
    allocation.approvedDate ||
    new Date().toISOString().slice(0, 10);
  const printDateStr = new Date().toLocaleDateString('ar-EG-u-nu-latn', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  if (!isOpen || !mounted) return null;

  const modalJSX = (
    <div
      id="custody-modal-root"
      className="fixed inset-0 h-dvh z-[60] bg-slate-900/80 backdrop-blur-xs flex flex-col overflow-hidden print:p-0 print:bg-white print:overflow-visible print:static print:inset-auto print:block print:w-full print:h-auto"
      dir="rtl"
    >
      {/* Dynamic Print Style per tab (Landscape for Ledger, Portrait for Slips) */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @media print {
              @page {
                size: ${activeTab === 'ledger' ? 'A4 landscape' : 'A4 portrait'};
                margin: ${activeTab === 'ledger' ? '5mm 6mm 5mm 6mm' : '5mm 6mm 5mm 6mm'};
              }
              #custody-modal-root {
                position: static !important;
                height: auto !important;
                overflow: visible !important;
                display: block !important;
                background: white !important;
                padding: 0 !important;
              }
            }
          `,
        }}
      />

      {/* Screen-Only Fixed Control Toolbar */}
      <div className="no-print shrink-0 w-full bg-white border-b border-slate-200 sm:border-none sm:bg-transparent sm:px-4 sm:pt-4 z-10">
        <div className="w-full sm:max-w-6xl sm:mx-auto bg-white sm:rounded-2xl sm:shadow-xl sm:border sm:border-slate-200 overflow-hidden flex flex-col pt-[env(safe-area-inset-top,0px)] sm:pt-0">
          <div className="px-4 py-3 sm:px-6 sm:py-4 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 flex-wrap">
                  <span className="truncate">طباعة كشوف الصرف والتسليم (A4)</span>
                  <span className="text-[11px] bg-white border border-slate-200 text-slate-600 px-2 py-0.5 rounded-md font-semibold shrink-0">
                    نماذج معتمدة
                  </span>
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1 truncate">
                  نماذج جاهزة للطباعة الورقية أو التصدير لملف PDF بمقاس A4
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="md:hidden min-w-[44px] min-h-[44px] -mt-1 -ml-1.5 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer shrink-0"
                title="إغلاق النافذة"
                aria-label="إغلاق"
              >
                <X size={20} />
              </button>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full md:w-auto min-h-[42px] md:min-h-0 px-4 py-2 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer size={15} className="shrink-0" />
                <span>
                  طباعة النموذج المختار <span className="hidden sm:inline">(Ctrl + P)</span>
                </span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="hidden md:flex min-w-[40px] min-h-[40px] items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer shrink-0"
                title="إغلاق النافذة"
                aria-label="إغلاق"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          <div className="px-4 py-2.5 sm:p-3.5">
            {/* Tab Switcher & Filter Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              {/* Tabs */}
              <div className="grid grid-cols-2 sm:flex sm:items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs font-bold w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab('ledger')}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg transition-all cursor-pointer ${
                    activeTab === 'ledger'
                      ? 'bg-white text-[#172532] shadow-xs font-black'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText size={14} className="shrink-0" />
                  <span className="sm:hidden">كشف العهدة</span>
                  <span className="hidden sm:inline">1. كشف تسوية العهدة الإداري (A4 Landscape)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('slips')}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg transition-all cursor-pointer ${
                    activeTab === 'slips'
                      ? 'bg-white text-[#172532] shadow-xs font-black'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Scissors size={14} className="shrink-0" />
                  <span className="sm:hidden">قسائم الاستلام</span>
                  <span className="hidden sm:inline">2. قسائم إقرار الاستلام الفردية (A4 Portrait · 3 بالورقة)</span>
                </button>
              </div>

              {/* Researcher Filter */}
              <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
                <span className="text-xs text-slate-500 font-medium shrink-0">الباحث:</span>
                <CustomSelect
                  size="sm"
                  value={selectedResearcher}
                  onChange={setSelectedResearcher}
                  options={[
                    { value: 'all', label: 'كافة الباحثين (الكشف الشامل)' },
                    ...researchers.map((r) => ({ value: r, label: r })),
                  ]}
                  prefix={<User size={13} className="text-slate-400 shrink-0" />}
                  ariaLabel="تصفية حسب الباحث"
                  className="flex-1 sm:flex-initial sm:w-auto"
                  triggerClassName="bg-slate-50 font-bold text-xs min-w-[200px]"
                  menuMinWidth={220}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Printable Area Container */}
      <div className="flex-1 overflow-y-auto overscroll-contain w-full px-2.5 py-3 sm:p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] print:overflow-visible print:h-auto print:flex-none print:p-0">
        {/* Informational Notice placed inside scrollable region to preserve mobile viewport height */}
        <div className="no-print w-full max-w-6xl mx-auto mb-3 flex items-start gap-2 bg-white/95 border border-slate-200 rounded-xl p-2.5 text-[11px] text-slate-600 shadow-xs">
          <Info size={14} className="text-slate-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            {activeTab === 'ledger' ? (
              <span>
                <strong>كشف تسوية العهدة الإداري:</strong> وثيقة رقابية لإخلاء طرف الباحث الميداني وتسوية العهدة المالية مع أمانة الصندوق والمدير التنفيذي. مصمم ليتسع لكشف الـ 10 حالات مع التوقيعات الثلاثية والختم المعتمد في صفحة A4 عرضية متناسقة.
              </span>
            ) : (
              <span>
                <strong>قسائم إقرار الاستلام الفردية (3 في الصفحة):</strong> حماية كاملة لخصوصية الأسر المستفيدة. كل صفحة A4 تستوعب 3 قسائم كاملة ومستقلة يفصل بينها خط منقط هادئ مع خانة واسعة للبصمة الحية والتوقيع لمنع انشطار أي قسيمة.
              </span>
            )}
          </div>
        </div>

        {/* Printable Area Container */}
        <div
          id="printable-area"
          className={`w-full mx-auto bg-white transition-all text-slate-900 ${
            activeTab === 'ledger'
              ? 'max-w-[297mm] shadow-lg rounded-xl print:shadow-none print:rounded-none p-5 print:p-0 print:max-w-none'
              : 'max-w-[210mm] shadow-lg rounded-xl print:shadow-none print:rounded-none p-4 print:p-0 print:max-w-none'
          }`}
        >
        {/* ========================================================================= */}
        {/* TAB 1: كشف تسوية العهدة الإداري (A4 Landscape)                            */}
        {/* ========================================================================= */}
        {activeTab === 'ledger' && (
          <div className="flex flex-col space-y-2">
            {/* Header: Official Association Branding */}
            <div className="border-b-2 border-slate-800 pb-1.5 flex items-start justify-between text-xs">
              <div className="flex items-start gap-2.5 min-w-[260px] max-w-[340px]">
                <IhsanLogo variant="colored" className="w-9 h-9 mt-0.5" />
                <div className="text-right space-y-1 flex-1 min-w-0">
                  <div className="font-extrabold text-[11px] text-slate-900 leading-tight">
                    جمهورية مصر العربية - وزارة التضامن الاجتماعي
                  </div>
                <input
                  type="text"
                  value={organizationBranding.associationName}
                  onChange={(e) =>
                    updateOrganizationBranding({ associationName: e.target.value })
                  }
                  placeholder="اسم الجمعية أو المؤسسة"
                  aria-label="اسم الجمعية أو المؤسسة"
                  className={`w-full font-black text-sm text-[#172532] bg-slate-50/70 hover:bg-slate-50 focus:bg-white border border-dashed border-slate-300/90 focus:border-solid focus:border-[#005756] focus:ring-1 focus:ring-[#005756]/20 rounded-md px-2 py-0.5 placeholder:text-slate-400 placeholder:font-medium outline-none transition-colors print:border-none print:bg-transparent print:p-0 print:rounded-none print:ring-0 print:placeholder:text-transparent ${
                    !organizationBranding.associationName.trim() ? 'print:hidden' : ''
                  }`}
                />
                <div
                  className={`flex items-center gap-1.5 text-[10px] text-slate-600 font-semibold ${
                    !organizationBranding.registrationNumber.trim() &&
                    !organizationBranding.governorateOrBranch.trim()
                      ? 'print:hidden'
                      : ''
                  }`}
                >
                  <input
                    type="text"
                    size={Math.max(12, organizationBranding.registrationNumber.trim().length || 16)}
                    value={organizationBranding.registrationNumber}
                    onChange={(e) =>
                      updateOrganizationBranding({ registrationNumber: e.target.value })
                    }
                    placeholder="رقم الإشهار / الترخيص"
                    aria-label="رقم الإشهار / الترخيص"
                    className={`min-w-0 flex-1 bg-slate-50/70 hover:bg-slate-50 focus:bg-white border border-dashed border-slate-300/90 focus:border-solid focus:border-[#005756] focus:ring-1 focus:ring-[#005756]/20 rounded-md px-1.5 py-0.5 text-slate-700 placeholder:text-slate-400 placeholder:font-normal outline-none transition-colors print:flex-none print:w-auto print:border-none print:bg-transparent print:p-0 print:rounded-none print:ring-0 print:placeholder:text-transparent ${
                      !organizationBranding.registrationNumber.trim() ? 'print:hidden' : ''
                    }`}
                  />
                  <span
                    className={`text-slate-300 select-none ${
                      !organizationBranding.registrationNumber.trim() ||
                      !organizationBranding.governorateOrBranch.trim()
                        ? 'print:hidden'
                        : ''
                    }`}
                  >
                    ·
                  </span>
                  <input
                    type="text"
                    size={Math.max(10, organizationBranding.governorateOrBranch.trim().length || 13)}
                    value={organizationBranding.governorateOrBranch}
                    onChange={(e) =>
                      updateOrganizationBranding({ governorateOrBranch: e.target.value })
                    }
                    placeholder="المحافظة / الفرع"
                    aria-label="المحافظة / الفرع"
                    className={`min-w-0 flex-1 bg-slate-50/70 hover:bg-slate-50 focus:bg-white border border-dashed border-slate-300/90 focus:border-solid focus:border-[#005756] focus:ring-1 focus:ring-[#005756]/20 rounded-md px-1.5 py-0.5 text-slate-700 placeholder:text-slate-400 placeholder:font-normal outline-none transition-colors print:flex-none print:w-auto print:border-none print:bg-transparent print:p-0 print:rounded-none print:ring-0 print:placeholder:text-transparent ${
                      !organizationBranding.governorateOrBranch.trim() ? 'print:hidden' : ''
                    }`}
                  />
                </div>
                </div>
              </div>

              <div className="text-center px-4 py-1.5 bg-slate-50 rounded-xl border border-slate-300">
                <h1 className="font-black text-sm text-[#172532]">
                  كشف تسليم وصرف المساعدات النقدية الميدانية
                </h1>
                <div className="text-xs font-bold text-[#02757E] mt-0.5">
                  اسم الدفعة المعتمد: {allocation.batchTitle || allocation.periodLabel}
                </div>
                <div className="text-[10px] text-slate-600 font-semibold mt-0.5">
                  الباحث المسؤول: {selectedResearcher !== 'all' ? selectedResearcher : 'كافة الباحثين الميدانيين'} · التاريخ: {allocation.executionDate || printDateStr}
                </div>
              </div>

              <div className="text-left space-y-0.5 text-[9px] tabular-nums text-slate-600">
                <div className="font-bold text-slate-900">REF-{allocation.period}-{selectedResearcher !== 'all' ? 'RES' : 'ALL'}</div>
                <div>تاريخ الطباعة: {printDateStr}</div>
                <div className="inline-block px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 font-bold border border-emerald-300 text-[8px]">
                  كشف تسليم رسمي
                </div>
              </div>
            </div>

            {/* Researcher & Custody Metadata Bar */}
            <div className="grid grid-cols-4 gap-2 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-300 text-[10.5px]">
              <div>
                <span className="text-slate-500 ml-1">الباحث الميداني:</span>
                <span className="font-extrabold text-slate-900">
                  {selectedResearcher !== 'all' ? selectedResearcher : 'كافة الباحثين'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 ml-1">الحالات المعتمدة:</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {activeFundedItems.length} حالة مستحقة
                </span>
              </div>
              <div>
                <span className="text-slate-500 ml-1">إجمالي عهدة الصرف:</span>
                <span className="font-black text-[#02757E] tabular-nums">
                  {totalCustodyAmount.toLocaleString('en-US')} ج.م
                </span>
              </div>
              <div className="truncate">
                <span className="text-slate-500 ml-1">تفقيطاً:</span>
                <span className="font-bold text-slate-800 text-[9.5px]">
                  {tafqeetNumberToArabicWords(totalCustodyAmount)}
                </span>
              </div>
            </div>

            {/* General Cycle Approval Note Banner */}
            {allocation.generalApprovalNote && (
              <div className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-[10px] text-slate-800 flex items-start gap-1.5">
                <strong className="shrink-0 text-[#02757E]">ملاحظة عامة للدورة:</strong>
                <span>{allocation.generalApprovalNote}</span>
              </div>
            )}

            {/* Main Table: 5 columns requested by user */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-slate-400 text-[10.5px] text-right">
                <thead>
                  <tr className="bg-slate-200 text-slate-900 font-black border-b border-slate-400 text-[10.5px]">
                    <th className="border border-slate-400 px-2 py-1.5 text-center w-10">م</th>
                    <th className="border border-slate-400 px-3 py-1.5">اسم الحالة</th>
                    <th className="border border-slate-400 px-2 py-1.5 text-center w-36">الرقم القومي</th>
                    <th className="border border-slate-400 px-2 py-1.5 text-center w-32">المبلغ المقرر صرفه</th>
                    <th className="border border-slate-400 px-3 py-1.5 text-center w-48">توقيع / بصمة المستفيد</th>
                  </tr>
                </thead>
                <tbody>
                  {printItems.map((item, index) => {
                    const caseObj = caseMap.get(item.caseId);
                    const displayName = formatDisplayName(caseObj, item.caseName);
                    const nationalId = caseObj?.nationalId || 'مرفق بالملف';

                    return (
                      <tr
                        key={item.id}
                        className={`border-b border-slate-300 ${
                          item.isExcluded ? 'bg-rose-50/50 text-slate-400' : 'hover:bg-slate-50'
                        }`}
                        style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}
                      >
                        <td className="border border-slate-300 px-2 py-1.5 text-center tabular-nums font-bold text-slate-600">
                          {index + 1}
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5 font-bold text-slate-900">
                          <div>{displayName}</div>
                          <div className="text-[9px] tabular-nums font-normal text-slate-500 flex items-center gap-1.5 flex-wrap">
                            <span>{item.caseCode}</span>
                            {isDirectDeductionItem(item) && (
                              <span className="text-[#02757E] font-semibold">
                                · {formatAllocationItemNatureLabel(item.itemNature)}
                              </span>
                            )}
                          </div>
                          {isDirectDeductionItem(item) && item.deductionReason && (
                            <div className="text-[8.5px] font-normal text-slate-500">
                              {item.deductionReason}
                            </div>
                          )}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 text-center tabular-nums font-bold text-slate-800">
                          {nationalId}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 text-center tabular-nums font-black text-slate-900">
                          {item.isExcluded ? (
                            <span className="text-rose-600 text-[10px]">مستبعد</span>
                          ) : (
                            `${item.approvedAmount.toLocaleString('en-US')} ج.م`
                          )}
                        </td>
                        <td className="border border-slate-300 px-2 py-1 text-center h-11 bg-slate-50/40">
                          <div className="border border-dashed border-slate-300 rounded h-9 flex items-center justify-center text-[10px] text-slate-400 font-medium">
                            توقيع / بصمة المستفيد
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 font-black border-t-2 border-slate-500 text-slate-900 text-[11px]">
                    <td colSpan={3} className="border border-slate-400 px-3 py-2 text-left font-black">
                      الإجمالي العام لعهدة الصرف:
                    </td>
                    <td className="border border-slate-400 px-2 py-2 text-center tabular-nums font-black text-[#02757E] text-xs">
                      {totalCustodyAmount.toLocaleString('en-US')} ج.م
                    </td>
                    <td className="border border-slate-400 px-3 py-2 text-[10px] text-slate-600 font-normal">
                      {tafqeetNumberToArabicWords(totalCustodyAmount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Triple Endorsement Footer (التوقيعات الثلاثية وإخلاء الطرف) */}
            <div
              className="pt-2 border-t-2 border-slate-800 mt-2"
              style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}
            >
              <div className="grid grid-cols-3 gap-3 text-[10px]">
                {/* 1. توقيع الباحث الميداني */}
                <div className="border border-slate-300 rounded p-2 bg-slate-50 flex flex-col justify-between h-20">
                  <div>
                    <div className="font-extrabold text-slate-900">1. الباحث الميداني (مستلم العهدة)</div>
                    <p className="text-[8.5px] text-slate-600 leading-tight mt-0.5">
                      أقر باستلام مبلغ العهدة الموضح وصرفه وفق قسائم الاستلام الفردية المعتمدة والتزامي بتسوية الإيصالات المستوفاة.
                    </p>
                  </div>
                  <div className="pt-1 border-t border-slate-200 flex justify-between text-[9px] font-bold">
                    <span>الاسم: {selectedResearcher !== 'all' ? selectedResearcher : '.........................'}</span>
                    <span>التوقيع: ..................</span>
                  </div>
                </div>

                {/* 2. مراجعة أمين الصندوق */}
                <div className="border border-slate-300 rounded p-2 bg-slate-50 flex flex-col justify-between h-20">
                  <div>
                    <div className="font-extrabold text-slate-900">2. مراجعة أمين الصندوق / الإدارة المالية</div>
                    <p className="text-[8.5px] text-slate-600 leading-tight mt-0.5">
                      تم صرف عهدة الكشف دفترياً، والمراجعة جارية على قسائم الاستلام الفردية وإيصالات البصمة والتوقيع فور انتهاء التوزيع.
                    </p>
                  </div>
                  <div className="pt-1 border-t border-slate-200 flex justify-between text-[9px] font-bold">
                    <span>أمين الصندوق: .........................</span>
                    <span>التوقيع: ..................</span>
                  </div>
                </div>

                {/* 3. اعتماد المدير التنفيذي وختم الجمعية */}
                <div className="border border-slate-300 rounded p-2 bg-slate-50 flex flex-col justify-between h-20 relative">
                  <div>
                    <div className="font-extrabold text-slate-900">3. اعتماد رئيس مجلس الإدارة / المدير التنفيذي</div>
                    <p className="text-[8.5px] text-slate-600 leading-tight mt-0.5">
                      يعتمد الصرف والتسوية النهائية بناءً على محضر الجلسة رقم ({sessionMinutesNum}) وقسائم التوقيع والبصمة المستوفاة.
                    </p>
                  </div>
                  {/* Official Stamp Circle */}
                  <div className="absolute left-2 top-1.5 w-12 h-12 rounded-full border border-dashed border-[#02757E]/60 flex items-center justify-center text-[7.5px] font-bold text-[#02757E] text-center leading-none rotate-12 opacity-80 pointer-events-none">
                    ختم الجمعية
                    <br />
                    المعتمد
                  </div>
                  <div className="pt-1 border-t border-slate-200 flex justify-between text-[9px] font-bold">
                    <span>المدير التنفيذي: .........................</span>
                    <span>التوقيع: ..................</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: قسائم إقرار الاستلام الفردية (3 قسائم مستقلة بالورقة A4 Portrait)    */}
        {/* ========================================================================= */}
        {activeTab === 'slips' && (
          <div className="space-y-4 print:space-y-0">
            {slipsChunks.length === 0 ? (
              <div className="text-center py-12 text-slate-500 font-bold">
                لا توجد حالات معتمدة للصرف في هذا التحديد.
              </div>
            ) : (
              slipsChunks.map((chunk, pageIndex) => (
                <div
                  key={`page-${pageIndex}`}
                  className="slip-page flex flex-col justify-between print:h-[280mm] print:max-h-[280mm] print:overflow-hidden"
                  style={{
                    pageBreakAfter: pageIndex < slipsChunks.length - 1 ? 'always' : 'auto',
                    breakAfter: pageIndex < slipsChunks.length - 1 ? 'page' : 'auto',
                  }}
                >
                  {chunk.map((item, slipIndex) => {
                    const caseObj = caseMap.get(item.caseId);
                    const displayName = formatDisplayName(caseObj, item.caseName);
                    const nationalId = caseObj?.nationalId || 'مرفق بالملف الورقي';
                    const fullAddress = caseObj?.address || 'غير محدد';
                    const phone = caseObj?.phone || 'لا يوجد هاتف';
                    const researcherName = caseObj?.assignedResearcher || selectedResearcher || 'الباحث الميداني';
                    const amountSpellout = tafqeetNumberToArabicWords(item.approvedAmount);

                    return (
                      <React.Fragment key={item.id}>
                        {/* Individual Slip Card */}
                        <div
                          className="slip-card flex flex-col justify-between p-3 border-2 border-slate-800 rounded-xl bg-white text-slate-900 relative shadow-2xs print:h-[86mm] print:max-h-[86mm] print:overflow-hidden print:border-slate-800"
                          style={{
                            pageBreakInside: 'avoid',
                            breakInside: 'avoid',
                          }}
                        >
                          {/* Micro Header */}
                          <div className="flex items-start justify-between border-b border-slate-300 pb-1">
                            <div className="flex items-start gap-1.5 min-w-[205px] max-w-[255px]">
                              <IhsanLogo variant="colored" className="w-5 h-5 mt-0.5" />
                              <div className="space-y-0.5 flex-1 min-w-0">
                              <input
                                type="text"
                                value={organizationBranding.associationName}
                                onChange={(e) =>
                                  updateOrganizationBranding({ associationName: e.target.value })
                                }
                                placeholder="اسم الجمعية أو المؤسسة"
                                aria-label="اسم الجمعية أو المؤسسة"
                                className={`w-full text-[10px] font-black text-[#172532] leading-tight bg-slate-50/70 hover:bg-slate-50 focus:bg-white border border-dashed border-slate-300/90 focus:border-solid focus:border-[#005756] focus:ring-1 focus:ring-[#005756]/20 rounded px-1.5 py-0.5 placeholder:text-slate-400 placeholder:font-medium outline-none transition-colors print:border-none print:bg-transparent print:p-0 print:rounded-none print:ring-0 print:placeholder:text-transparent ${
                                  !organizationBranding.associationName.trim() ? 'print:hidden' : ''
                                }`}
                              />
                              <div
                                className={`flex items-center gap-1 text-[8.5px] text-slate-600 font-semibold ${
                                  !organizationBranding.registrationNumber.trim() &&
                                  !organizationBranding.governorateOrBranch.trim()
                                    ? 'print:hidden'
                                    : ''
                                }`}
                              >
                                <input
                                  type="text"
                                  size={Math.max(10, organizationBranding.registrationNumber.trim().length || 14)}
                                  value={organizationBranding.registrationNumber}
                                  onChange={(e) =>
                                    updateOrganizationBranding({ registrationNumber: e.target.value })
                                  }
                                  placeholder="رقم الإشهار / الترخيص"
                                  aria-label="رقم الإشهار / الترخيص"
                                  className={`min-w-0 flex-1 bg-slate-50/70 hover:bg-slate-50 focus:bg-white border border-dashed border-slate-300/90 focus:border-solid focus:border-[#005756] focus:ring-1 focus:ring-[#005756]/20 rounded px-1 py-0.5 text-slate-600 placeholder:text-slate-400 placeholder:font-normal outline-none transition-colors print:flex-none print:w-auto print:border-none print:bg-transparent print:p-0 print:rounded-none print:ring-0 print:placeholder:text-transparent ${
                                    !organizationBranding.registrationNumber.trim() ? 'print:hidden' : ''
                                  }`}
                                />
                                <span
                                  className={`text-slate-300 select-none ${
                                    !organizationBranding.registrationNumber.trim() ||
                                    !organizationBranding.governorateOrBranch.trim()
                                      ? 'print:hidden'
                                      : ''
                                  }`}
                                >
                                  ·
                                </span>
                                <input
                                  type="text"
                                  size={Math.max(9, organizationBranding.governorateOrBranch.trim().length || 12)}
                                  value={organizationBranding.governorateOrBranch}
                                  onChange={(e) =>
                                    updateOrganizationBranding({ governorateOrBranch: e.target.value })
                                  }
                                  placeholder="المحافظة / الفرع"
                                  aria-label="المحافظة / الفرع"
                                  className={`min-w-0 flex-1 bg-slate-50/70 hover:bg-slate-50 focus:bg-white border border-dashed border-slate-300/90 focus:border-solid focus:border-[#005756] focus:ring-1 focus:ring-[#005756]/20 rounded px-1 py-0.5 text-slate-600 placeholder:text-slate-400 placeholder:font-normal outline-none transition-colors print:flex-none print:w-auto print:border-none print:bg-transparent print:p-0 print:rounded-none print:ring-0 print:placeholder:text-transparent ${
                                    !organizationBranding.governorateOrBranch.trim() ? 'print:hidden' : ''
                                  }`}
                                />
                              </div>
                            </div>
                            </div>

                            <div className="text-center">
                              <span className="font-black text-[11px] text-[#172532] bg-slate-100 px-2 py-0.5 rounded-full border border-slate-300">
                                قسيمة إقرار استلام مساعدة مالية نقدية
                              </span>
                              <div className="text-[8.5px] text-slate-500 font-bold mt-0.5">
                                دورة: {allocation.periodLabel} (محضر رقم: {sessionMinutesNum})
                              </div>
                            </div>

                            <div className="text-left tabular-nums text-[9.5px]">
                              <span className="font-extrabold bg-[#EAF7F7] text-[#02757E] px-1.5 py-0.5 rounded border border-[#BDE3E5]">
                                {item.caseCode}
                              </span>
                              <div className="text-[7.5px] text-slate-400 mt-0.5">مسند صرف رسمي</div>
                            </div>
                          </div>

                          {/* Beneficiary Details Grid - Distributed in 2 clean, spacious rows */}
                          <div className="text-xs py-1 px-2.5 border border-slate-200 bg-slate-50/80 rounded-lg space-y-1 overflow-hidden">
                            {/* السطر الأول: اسم المستفيد والرقم القومي */}
                            <div className="grid grid-cols-12 gap-2 items-center">
                              <div className="col-span-7 min-w-0">
                                <span className="text-[8px] text-slate-500 block leading-none">اسم المستفيد / رب الأسرة:</span>
                                <span className="font-black text-slate-900 text-[11.5px] block truncate mt-0.5">
                                  {displayName}
                                </span>
                              </div>

                              <div className="col-span-5 min-w-0">
                                <span className="text-[8px] text-slate-500 block leading-none">الرقم القومي (14 رقم):</span>
                                <span
                                  className="tabular-nums font-bold text-slate-900 text-[11px] tracking-wider block mt-0.5"
                                  dir="ltr"
                                >
                                  {nationalId}
                                </span>
                              </div>
                            </div>

                            {/* السطر الثاني: العنوان وهاتف التواصل منفصلين تماماً لمنع أي خروج عن الإطار */}
                            <div className="grid grid-cols-12 gap-2 items-center border-t border-slate-200/70 pt-1">
                              <div className="col-span-7 min-w-0">
                                <span className="text-[8px] text-slate-500 block leading-none">العنوان بالتفصيل:</span>
                                <span className="text-[9.5px] text-slate-700 block truncate mt-0.5" title={fullAddress}>
                                  {fullAddress}
                                </span>
                              </div>

                              <div className="col-span-5 min-w-0">
                                <span className="text-[8px] text-slate-500 block leading-none">هاتف التواصل:</span>
                                <span
                                  className="tabular-nums font-bold text-slate-900 text-[11px] tracking-wider block mt-0.5"
                                  dir="ltr"
                                >
                                  {phone || 'لا يوجد هاتف'}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Highlighted Amount & Sharia Source Box */}
                          <div className="flex items-center justify-between bg-[#EAF7F7] border border-[#02757E] rounded px-2 py-1 text-xs">
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-[10px] font-bold text-[#172532]">المبلغ المستلم:</span>
                              <span className="tabular-nums font-black text-sm text-[#02757E]">
                                {item.approvedAmount.toLocaleString('en-US')} ج.م
                              </span>
                            </div>
                            <div className="text-[10px] font-bold text-slate-800">
                              <span className="text-slate-500 text-[9px] ml-1">تفقيطاً:</span>
                              <span>{amountSpellout}</span>
                            </div>
                            <div className="text-[8.5px] font-bold bg-white text-[#02757E] px-1.5 py-0.5 rounded border border-[#BDE3E5]">
                              {isDirectDeductionItem(item)
                                ? formatAllocationItemNatureLabel(item.itemNature)
                                : item.fundSourceName || 'حساب الزكاة والصدقات'}
                            </div>
                          </div>

                          {/* Beneficiary Legal Declaration */}
                          <p className="text-[8.5px] text-slate-700 leading-tight bg-slate-50 px-2 py-1 rounded border border-slate-200">
                            <strong>إقرار الاستلام:</strong> أقر أنا الموقع / المبصوم أدناه بصفتي رب الأسرة / المستحق، باستلام كامل مبلغ المساعدة النقدية الموضح أعلاه دون أي استقطاع أو خصم، لاستخدامه في أوجه الإعانة المعتمدة للأسرة.
                          </p>

                          {/* Signature & Fingerprint Live Proof Boxes */}
                          <div className="grid grid-cols-12 gap-2 pt-0.5">
                            {/* Thumbprint & Beneficiary Signature Box */}
                            <div className="col-span-7 border border-dashed border-slate-400 rounded p-1.5 flex items-center justify-between bg-white min-h-[50px]">
                              <div className="space-y-0.5">
                                <span className="text-[9.5px] font-black text-slate-900 block">توقيع المستلم:</span>
                                <div className="text-[9px] text-slate-400">................................................</div>
                                <span className="text-[7.5px] text-slate-500 block">
                                  [ ] تم التحقق من أصل بطاقة الرقم القومي
                                </span>
                              </div>
                              <div className="w-14 h-11 rounded border border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-[7px] text-slate-400 text-center font-bold">
                                <span>بصمة</span>
                                <span>الإبهام الحية</span>
                              </div>
                            </div>

                            {/* Field Delivery Proof Box */}
                            <div className="col-span-5 border border-slate-300 rounded p-1.5 flex flex-col justify-between bg-slate-50/80 text-[9px]">
                              <div>
                                <span className="font-bold text-slate-900 block">القائم بالصرف الميداني:</span>
                                <span className="font-extrabold text-[#02757E] truncate block">{researcherName}</span>
                              </div>
                              <div className="border-t border-slate-200 pt-0.5 flex justify-between items-center text-[8px] text-slate-600">
                                <span>التاريخ: .... / .... / 2026</span>
                                <span>التوقيع: .........</span>
                              </div>
                            </div>
                          </div>

                          {/* Micro Footnote */}
                          <div className="text-[7px] text-slate-400 text-center border-t border-slate-100 pt-0.5 truncate">
                            {allocation.generalApprovalNote
                              ? `ملاحظة الدورة: ${allocation.generalApprovalNote}`
                              : organizationBranding.associationName.trim()
                              ? `وثيقة صرف رسمية صادرة عن ${organizationBranding.associationName.trim()}. تحفظ أصول القسائم لدى أمانة الصندوق لتسوية عهدة الباحث.`
                              : 'وثيقة صرف رسمية صادرة بموجب لائحة النظام الأساسي. تحفظ أصول القسائم لدى أمانة الصندوق لتسوية عهدة الباحث.'}
                          </div>
                        </div>

                        {/* Quiet Dashed Cutting Line (No Emoji) */}
                        {slipIndex < chunk.length - 1 && (
                          <div
                            className="my-2 border-b border-dashed border-slate-300 select-none"
                            style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}
                          />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        )}
      </div>
      </div>
    </div>
  );

  return createPortal(modalJSX, document.body);
}
