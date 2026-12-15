'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X, User } from 'lucide-react';
import { MonthlyAllocation, BeneficiaryCase, AllocationItem } from '@/types';
import { tafqeetNumberToArabicWords } from '@/lib/tafqeet';
import { resolveEffectiveDeliveryNote } from '@/lib/payout-helpers';
import { CustomSelect } from '@/components/ui/custom-select';
import { IhsanLogo } from '@/components/ui/ihsan-logo';

interface QuickFieldDeliveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  allocation: MonthlyAllocation;
  cases: BeneficiaryCase[];
  initialResearcher?: string;
  fieldNotes?: Record<string, string>;
}

function formatBeneficiaryDisplayName(caseObj?: BeneficiaryCase, fallbackName?: string): string {
  if (!caseObj) return fallbackName || 'غير محدد';
  const primary = caseObj.primaryName || caseObj.fullName;
  if (caseObj.secondaryName && caseObj.secondaryName.trim()) {
    return `${primary} (${caseObj.secondaryName.trim()})`;
  }
  return primary;
}

function formatCasesCountLabel(count: number): string {
  if (count === 0) return '0 حالة';
  if (count === 1) return 'حالة واحدة';
  if (count === 2) return 'حالتان';
  if (count >= 3 && count <= 10) return `${count} حالات`;
  return `${count} حالة`;
}

export function QuickFieldDeliveryModal({
  isOpen,
  onClose,
  allocation,
  cases,
  initialResearcher = 'all',
  fieldNotes = {},
}: QuickFieldDeliveryModalProps) {
  const [mounted, setMounted] = useState(false);
  const [selectedResearcher, setSelectedResearcher] = useState<string>(initialResearcher);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const caseMap = useMemo(() => {
    const map = new Map<string, BeneficiaryCase>();
    cases.forEach((c) => map.set(c.id, c));
    return map;
  }, [cases]);

  // جميع الحالات الميدانية المستحقة للصرف في هذه الدورة
  const allEligibleItems = useMemo(
    () => allocation.items.filter((item) => !item.isExcluded && item.approvedAmount > 0),
    [allocation.items]
  );

  // الباحثون المشاركون في هذه الدورة مع عدد حالات كل باحث
  const participatingResearchers = useMemo(() => {
    const counts = new Map<string, number>();
    allEligibleItems.forEach((item) => {
      const researcher = caseMap.get(item.caseId)?.assignedResearcher?.trim();
      if (researcher) {
        counts.set(researcher, (counts.get(researcher) ?? 0) + 1);
      }
    });
    if (initialResearcher !== 'all' && !counts.has(initialResearcher)) {
      counts.set(initialResearcher, 0);
    }
    return Array.from(counts.entries())
      .sort(([a], [b]) => a.localeCompare(b, 'ar'))
      .map(([name, count]) => ({ name, count }));
  }, [allEligibleItems, caseMap, initialResearcher]);

  // الحالات المصفاة حسب الباحث المختار داخل المودال
  const items = useMemo(() => {
    if (selectedResearcher === 'all') return allEligibleItems;
    return allEligibleItems.filter((item) => {
      const c = caseMap.get(item.caseId);
      return c && c.assignedResearcher === selectedResearcher;
    });
  }, [allEligibleItems, selectedResearcher, caseMap]);

  const totalCustody = useMemo(
    () => items.reduce((sum, item) => sum + item.approvedAmount, 0),
    [items]
  );

  const batchTitle = allocation.batchTitle || allocation.periodLabel;
  const executionDate =
    allocation.executionDate ||
    new Date().toLocaleDateString('ar-EG-u-nu-latn', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

  // تحديد اسم النطاق أو الباحث لعنوان الترويسة
  const scopeLabel = useMemo(() => {
    if (selectedResearcher === 'all') return 'كافة المناطق';
    // البحث عن الحي/القرية أو اسم الباحث
    const firstCase = items[0] ? caseMap.get(items[0].caseId) : null;
    return firstCase?.district || selectedResearcher;
  }, [selectedResearcher, items, caseMap]);

  // تقسيم قائمة الحالات إلى عمودين متجاورين (Two-column split) لتوفير الورق في A4
  const { col1Items, col2Items } = useMemo(() => {
    const mid = Math.ceil(items.length / 2);
    return {
      col1Items: items.slice(0, mid),
      col2Items: items.slice(mid),
    };
  }, [items]);

  if (!isOpen || !mounted) return null;

  const renderTableColumn = (columnItems: AllocationItem[], startIndex: number) => {
    return (
      <table className="w-full text-right border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100 text-slate-900 border-b-2 border-slate-900 font-black">
            <th className="py-1.5 px-2.5 border border-slate-400">الاسم والملاحظة الميدانية</th>
            <th className="py-1.5 px-2 text-center w-24 border border-slate-400 whitespace-nowrap">المبلغ</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-300">
          {columnItems.map((item, idx) => {
            const caseObj = caseMap.get(item.caseId);
            const displayName = formatBeneficiaryDisplayName(caseObj, item.caseName);
            const noteText =
              fieldNotes[item.id] !== undefined
                ? fieldNotes[item.id]
                : resolveEffectiveDeliveryNote(item, caseObj);
            const globalIndex = startIndex + idx + 1;

            return (
              <tr key={item.id} className="border-b border-slate-300 hover:bg-slate-50/50 print:hover:bg-transparent">
                {/* الاسم والملاحظة في خانة مدمجة واحدة */}
                <td className="py-1.5 px-2.5 border border-slate-300 align-top">
                  <div className="font-bold text-slate-950 text-xs flex items-baseline gap-1">
                    <span className="tabular-nums text-slate-500 font-normal text-[11px] shrink-0">#{globalIndex}.</span>
                    <span>{displayName}</span>
                  </div>
                  {noteText && noteText.trim() && (
                    <div className="text-xs text-slate-700 font-medium bg-amber-50/90 print:bg-transparent p-1 rounded mt-0.5 border border-amber-200 print:border-none print:p-0 print:text-black leading-tight">
                      📌 {noteText}
                    </div>
                  )}
                </td>

                {/* المبلغ المقرر صرفه كبير وواضح */}
                <td className="py-1.5 px-2 border border-slate-300 text-center tabular-nums font-black text-sm text-slate-950 whitespace-nowrap bg-slate-50/30 print:bg-transparent align-middle">
                  {item.approvedAmount.toLocaleString('en-US')}
                  <span className="text-[10px] font-bold text-slate-500 mr-1 print:text-black">ج.م</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  };

  const modalJSX = (
    <div
      id="quick-delivery-modal-root"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-delivery-modal-title"
      className="fixed inset-0 h-dvh z-[70] bg-slate-900/80 backdrop-blur-xs flex flex-col overflow-hidden print:p-0 print:bg-white print:overflow-visible print:static print:inset-auto print:block print:w-full print:h-auto"
      dir="rtl"
    >
      {/* إعدادات الطباعة A4 Portrait مع عمودين متجاورين لتوفير الورق */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @media print {
              @page {
                size: A4 portrait;
                margin: 6mm 6mm 6mm 6mm;
              }
              body {
                background: white !important;
                color: black !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              #quick-delivery-modal-root {
                position: static !important;
                height: auto !important;
                overflow: visible !important;
                display: block !important;
                background: white !important;
                padding: 0 !important;
              }
              .no-print {
                display: none !important;
              }
              .print-sheet {
                box-shadow: none !important;
                border: none !important;
                margin: 0 !important;
                padding: 0 !important;
                width: 100% !important;
                max-width: 100% !important;
              }
              table {
                width: 100% !important;
                border-collapse: collapse !important;
              }
              th, td {
                border: 1.2px solid #1e293b !important;
              }
            }
          `,
        }}
      />

      {/* شريط التحكم الثابت للشاشة فقط */}
      <div className="no-print print:hidden shrink-0 w-full bg-white border-b border-slate-200 sm:border-none sm:bg-transparent sm:px-4 sm:pt-4 z-10">
        <div className="w-full sm:max-w-4xl sm:mx-auto bg-white sm:rounded-2xl sm:border sm:border-slate-200 sm:shadow-xl overflow-hidden pt-[env(safe-area-inset-top,0px)] sm:pt-0">
          <div className="px-4 py-3 sm:px-6 sm:py-4 bg-slate-50 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="quick-delivery-modal-title"
                  className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 flex-wrap"
                >
                  <span className="truncate">كشف الصرف الميداني للباحث</span>
                  <span className="text-[11px] bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-semibold shrink-0 tabular-nums">
                    {formatCasesCountLabel(items.length)} · A4
                  </span>
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1 truncate">
                  قائمة مختصرة مقسمة على عمودين لسهولة الطباعة والحركة الميدانية
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="sm:hidden min-w-[44px] min-h-[44px] -mt-1 -ml-1.5 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer shrink-0"
                title="إغلاق النافذة"
                aria-label="إغلاق"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer size={15} className="shrink-0" />
                <span>
                  طباعة كشف الصرف <span className="hidden sm:inline">(Ctrl + P)</span>
                </span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="hidden sm:flex min-w-[40px] min-h-[40px] items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer shrink-0"
                title="إغلاق النافذة"
                aria-label="إغلاق"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* شريط اختيار الباحث (مخفي عند الطباعة) */}
          <div className="no-print print:hidden px-4 py-2.5 sm:px-6 bg-white flex items-center justify-between sm:justify-start gap-2.5">
            <span className="text-xs text-slate-500 font-medium shrink-0">
              الباحث المسؤول
            </span>
            <CustomSelect
              size="sm"
              value={selectedResearcher}
              onChange={setSelectedResearcher}
              options={[
                { value: 'all', label: 'كافة الباحثين (شامل)' },
                ...participatingResearchers.map((r) => ({
                  value: r.name,
                  label: `${r.name} (${formatCasesCountLabel(r.count)})`,
                })),
              ]}
              prefix={<User size={13} className="text-slate-400 shrink-0" />}
              ariaLabel="الباحث المسؤول"
              className="flex-1 sm:flex-initial sm:w-auto sm:min-w-[240px]"
              triggerClassName="bg-slate-50 font-semibold text-xs rounded-lg min-w-[200px]"
              menuMinWidth={240}
            />
          </div>
        </div>
      </div>

      {/* حاوية التمرير المستقلة لورقة الكشف الميداني A4 */}
      <div className="flex-1 overflow-y-auto overscroll-contain w-full px-2.5 py-3 sm:p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] print:overflow-visible print:h-auto print:flex-none print:p-0">
        <div className="print-sheet w-full max-w-4xl mx-auto bg-white rounded-2xl shadow-xl border border-slate-200 p-4 sm:p-6 space-y-3 text-slate-900">
          {/* 1. الترويسة العلوية العريضة والمباشرة */}
          <div className="border-b-2 border-slate-900 pb-2 text-center">
            <div className="flex items-center justify-center gap-2.5">
              <IhsanLogo variant="colored" className="w-7 h-7" />
              <h1 className="text-lg sm:text-xl font-black text-slate-950 tracking-tight tabular-nums">
                {batchTitle} - {scopeLabel} - إجمالي: {totalCustody.toLocaleString('en-US')} ج.م
              </h1>
            </div>
            <div className="text-xs font-bold text-slate-700 mt-1 flex items-center justify-center gap-2 flex-wrap">
              <span>الباحث المسؤول: {selectedResearcher === 'all' ? 'كافة الباحثين' : selectedResearcher}</span>
              <span>·</span>
              <span>تاريخ التوزيع: {executionDate}</span>
              <span>·</span>
              <span>عدد الحالات: {formatCasesCountLabel(items.length)}</span>
            </div>
            {allocation.generalApprovalNote && (
              <div className="mt-2 px-3 py-1 bg-slate-50 border border-slate-300 rounded text-[11px] text-slate-800 text-right">
                <strong className="ml-1">ملاحظة عامة للدورة:</strong>
                <span>{allocation.generalApprovalNote}</span>
              </div>
            )}
          </div>

          {/* 2. جدول الحالات على عمودين متجاورين (Two-column split) */}
          {items.length === 0 ? (
            <div className="py-12 text-center text-slate-400 font-bold text-xs">
              لا توجد حالات مستحقة للصرف مطابقة للمحددات المختارة
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-3.5 print:gap-2.5 items-start">
              {/* العمود الأول */}
              <div className="overflow-hidden">
                {renderTableColumn(col1Items, 0)}
              </div>

              {/* العمود الثاني */}
              <div className="overflow-hidden">
                {col2Items.length > 0 ? (
                  renderTableColumn(col2Items, col1Items.length)
                ) : (
                  <div className="p-4 text-center text-slate-400 text-xs border border-dashed border-slate-300 rounded-xl print:hidden">
                    (اكتمال الحالات في العمود الأول)
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. شريط ملخص سفلي نظيف بدون إقرارات أو خانات بصمة */}
          <div className="border-t-2 border-slate-900 pt-2 flex items-center justify-between text-xs font-black text-slate-950 mt-2">
            <div>
              إجمالي الحالات: <span className="tabular-nums">{formatCasesCountLabel(items.length)}</span>
            </div>
            <div className="text-left tabular-nums">
              إجمالي المبلغ: {totalCustody.toLocaleString('en-US')} ج.م ({tafqeetNumberToArabicWords(totalCustody)})
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalJSX, document.body);
}
