'use client';

import React from 'react';
import { Calendar, Plus, Users, Wallet } from 'lucide-react';
import { MoneyDisplay } from '@/components/common/money-display';
import { CustomSelect } from '@/components/ui/custom-select';

interface AllocationCycleOption {
  value: string;
  label: string;
}

interface AllocationEmptyStateProps {
  availableTreasuryBalance: number;
  eligibleCasesCount: number;
  pendingReviewCasesCount: number;
  canEditAllocation: boolean;
  allocationOptions: AllocationCycleOption[];
  currentPeriod: string;
  onSelectPeriod: (period: string) => void;
  onOpenNewDonation: () => void;
  onOpenNewCase: () => void;
  onReviewPendingCases: () => void;
  onPrepareFirstCycle: () => void;
  onOpenNewCycleModal: () => void;
}

function formatApprovedCasesPhrase(count: number): string {
  if (count === 1) return 'حالة واحدة معتمدة';
  if (count === 2) return 'حالتان معتمدتان';
  if (count >= 3 && count <= 10) return `${count} حالات معتمدة`;
  return `${count} حالة معتمدة`;
}

function formatPendingCasesPhrase(count: number): string {
  if (count === 1) return 'حالة واحدة';
  if (count === 2) return 'حالتان';
  if (count >= 3 && count <= 10) return `${count} حالات`;
  return `${count} حالة`;
}

export function AllocationEmptyState({
  availableTreasuryBalance,
  eligibleCasesCount,
  pendingReviewCasesCount,
  canEditAllocation,
  allocationOptions,
  currentPeriod,
  onSelectPeriod,
  onOpenNewDonation,
  onOpenNewCase,
  onReviewPendingCases,
  onPrepareFirstCycle,
  onOpenNewCycleModal,
}: AllocationEmptyStateProps) {
  const hasEligibleCases = eligibleCasesCount > 0;
  const hasTreasuryBalance = availableTreasuryBalance > 0;

  return (
    <div className="space-y-4">
      {/* Quick Treasury Balance Card (Always visible with direct + Add Donation CTA) */}
      <div className="bg-white border border-slate-200/80 rounded-xl shadow-none px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div className="space-y-1 min-w-0">
          <span className="text-xs font-medium text-slate-500 block">
            الرصيد المتاح بالخزينة
          </span>
          <div className="tabular-nums">
            <MoneyDisplay amount={availableTreasuryBalance} size="lg" variant="neutral" />
          </div>
          <p className="text-[11px] text-slate-500 leading-snug">
            {hasTreasuryBalance
              ? 'السيولة النقدية المعتمدة من سجل التبرعات'
              : 'لا يوجد رصيد متاح حالياً بالخزينة'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          {allocationOptions.length > 0 && (
            <CustomSelect
              size="sm"
              value={currentPeriod}
              onChange={onSelectPeriod}
              options={allocationOptions}
              placeholder="اختر دورة الصرف"
              prefix={
                <>
                  <Calendar size={14} className="text-slate-400 shrink-0" />
                  <span className="text-slate-500 font-medium text-[11px] shrink-0">الدورة:</span>
                </>
              }
              ariaLabel="اختيار دورة الصرف"
              triggerClassName="bg-slate-50 border-slate-200/80 font-semibold"
            />
          )}

          <button
            type="button"
            onClick={onOpenNewDonation}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#005756]/10 text-[#005756] hover:bg-[#005756] hover:text-white active:scale-95 transition-colors text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30"
          >
            <Plus size={14} strokeWidth={2.25} aria-hidden="true" className="shrink-0" />
            <span>إضافة تبرع</span>
          </button>
        </div>
      </div>

      {/* Smart Readiness Setup Card */}
      <div className="bg-white border border-slate-200/80 rounded-xl shadow-none px-6 py-10 text-center flex flex-col items-center gap-3.5">
        <div className="w-11 h-11 rounded-full bg-slate-50 border border-slate-200/80 text-slate-400 flex items-center justify-center shrink-0">
          {hasEligibleCases ? (
            <Wallet size={20} aria-hidden="true" />
          ) : (
            <Users size={20} aria-hidden="true" />
          )}
        </div>

        {hasEligibleCases ? (
          <>
            <div className="space-y-1.5 max-w-md">
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                لا توجد دورات صرف بعد
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed tabular-nums">
                يوجد {formatApprovedCasesPhrase(eligibleCasesCount)} وجاهزة لتوزيع الميزانية
              </p>
            </div>

            {!hasTreasuryBalance && (
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200/80 rounded-lg px-4 py-2.5 max-w-md leading-relaxed">
                رصيد الخزينة فارغ حالياً — يمكنك تجهيز مسودة لمعرفة الاحتياج، وإضافة تبرع قبل الاعتماد النهائي.
              </p>
            )}

            <div className="flex items-center justify-center gap-2.5 flex-wrap pt-1">
              <button
                type="button"
                onClick={onPrepareFirstCycle}
                className="min-h-[38px] px-4 py-2 bg-[#005756] hover:bg-[#004746] text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30"
              >
                تجهيز مقترح أول دورة صرف
              </button>

              {!hasTreasuryBalance ? (
                <button
                  type="button"
                  onClick={onOpenNewDonation}
                  className="min-h-[38px] px-4 py-2 bg-white border border-slate-200/80 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30"
                >
                  تسجيل تبرع
                </button>
              ) : (
                canEditAllocation && (
                  <button
                    type="button"
                    onClick={onOpenNewCycleModal}
                    className="min-h-[38px] px-4 py-2 bg-white border border-slate-200/80 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30"
                  >
                    <Plus size={14} aria-hidden="true" className="shrink-0" />
                    <span>فتح دورة صرف جديدة</span>
                  </button>
                )
              )}
            </div>
          </>
        ) : (
          <>
            <div className="space-y-1.5 max-w-md">
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                لا توجد حالات معتمدة للصرف بعد
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed tabular-nums">
                {pendingReviewCasesCount > 0
                  ? `يوجد ${formatPendingCasesPhrase(pendingReviewCasesCount)} بانتظار المراجعة والاعتماد قبل بدء التوزيع.`
                  : 'سجّل أول حالة واعتمد ملفها لبدء تجهيز دورة الصرف الشهرية.'}
              </p>
            </div>

            <div className="flex items-center justify-center gap-2.5 flex-wrap pt-1">
              {pendingReviewCasesCount > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={onReviewPendingCases}
                    className="min-h-[38px] px-4 py-2 bg-[#005756] hover:bg-[#004746] text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30"
                  >
                    مراجعة الحالات
                  </button>
                  <button
                    type="button"
                    onClick={onOpenNewCase}
                    className="min-h-[38px] px-4 py-2 bg-white border border-slate-200/80 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30"
                  >
                    تسجيل حالة جديدة
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onOpenNewCase}
                  className="min-h-[38px] px-4 py-2 bg-[#005756] hover:bg-[#004746] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30"
                >
                  <Plus size={14} aria-hidden="true" className="shrink-0" />
                  <span>تسجيل حالة جديدة</span>
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
