'use client';

import React from 'react';
import { X, Check } from 'lucide-react';
import type { BeneficiaryCase } from '@/types';
import { CASE_STATUS_META, normalizeCaseStatus } from '@/lib/case-status';
import { MoneyDisplay } from '@/components/common/money-display';
import { ModalPortal } from '@/components/ui/modal-portal';

function getNonEligibleReason(c: BeneficiaryCase): string {
  const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
  if (canonical === 'needs_update') {
    return (
      c.notes?.trim() ||
      (c.lastVisitDate
        ? `تجاوزت موعد التحديث الدوري (آخر زيارة: ${c.lastVisitDate}) وموقوفة لحين إتمام الزيارة الميدانية.`
        : 'موقوفة مؤقتاً لحين إتمام زيارة التحديث الدوري للبيانات.')
    );
  }
  if (canonical === 'deleted') {
    return c.notes?.trim() || 'ملف محذوف ومستبعد من دورات الصرف.';
  }
  return (
    c.adminRevisionNote?.trim() ||
    c.notes?.trim() ||
    c.researcherJustification?.trim() ||
    'قيد المراجعة الإدارية واستكمال البيانات الميدانية.'
  );
}

export interface FamiliesStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalCases: number;
  eligibleCases: number;
  activeEligibleStandardCases: number;
  approvedExceptionCases: number;
  fundedFamiliesCount: number;
  totalAllocated: number;
  isAllocationApproved: boolean;
  hasDashboardCycle?: boolean;
  dashboardCycleTitle: string;
  eligibleCasesList: BeneficiaryCase[];
  nonEligibleCases: BeneficiaryCase[];
  awaitingReviewCasesCount: number;
  formatFamiliesCount: (count: number, zeroLabel?: string) => string;
  onSelectCase: (caseId: string) => void;
  onOpenAwaitingApprovalCases: () => void;
  onOpenAllCases: () => void;
}

export function FamiliesStatusModal({
  isOpen,
  onClose,
  totalCases,
  eligibleCases,
  activeEligibleStandardCases,
  approvedExceptionCases,
  fundedFamiliesCount,
  totalAllocated,
  isAllocationApproved,
  hasDashboardCycle = true,
  dashboardCycleTitle,
  eligibleCasesList,
  nonEligibleCases,
  awaitingReviewCasesCount,
  formatFamiliesCount,
  onSelectCase,
  onOpenAwaitingApprovalCases,
  onOpenAllCases,
}: FamiliesStatusModalProps) {
  if (!isOpen) return null;

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-[60] bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
        onClick={onClose}
      >
        <div
          className="bg-white rounded-2xl max-w-3xl w-full border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[90vh] text-right"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
            <div>
              <h3 className="text-lg font-bold text-slate-800">
                توزيع الأسر المسجلة (إجمالي {formatFamiliesCount(totalCases)})
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {hasDashboardCycle
                  ? `توضيح الحالات الجاهزة للصرف والأسباب الخاصة بباقي الأسر لـ «${dashboardCycleTitle}»`
                  : 'لا توجد دورة صرف حالياً'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
              aria-label="إغلاق"
            >
              <X size={20} />
            </button>
          </div>

          <div className="p-6 space-y-5 overflow-y-auto text-xs text-slate-700">
            <div className="px-3.5 py-2.5 bg-slate-50 border border-slate-200/80 rounded-xl text-[11px] text-slate-600 space-y-1 leading-relaxed">
              <p className="font-semibold text-slate-700 flex items-center gap-1.5">
                <Check size={14} className="text-slate-400 shrink-0" />
                <span>
                  {hasDashboardCycle
                    ? `ملخص استحقاق الأسر في «${dashboardCycleTitle}»`
                    : 'لا توجد دورة صرف حالياً'}
                </span>
              </p>
              <p suppressHydrationWarning>
                {totalCases === 0 ? (
                  'لا توجد أسر مسجلة بعد'
                ) : (
                  <>
                    من بين {formatFamiliesCount(totalCases)} مسجلة، توجد{' '}
                    {formatFamiliesCount(eligibleCases)} جاهزة للصرف ({activeEligibleStandardCases}{' '}
                    أساسي + {approvedExceptionCases} استثناء معتمد)، وشُملت{' '}
                    {formatFamiliesCount(fundedFamiliesCount)} في الدورة بإجمالي مخصص (
                    {totalAllocated.toLocaleString('en-US')} ج.م)، بينما{' '}
                    {nonEligibleCases.length === 0
                      ? 'لا توجد أسر غير مشمولة حالياً.'
                      : `${formatFamiliesCount(nonEligibleCases.length)} غير مشمولة حالياً للأسباب الموضحة أدناه.`}
                  </>
                )}
              </p>
            </div>

            {/* Group 1: Ready for Disbursement */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-bold text-slate-700 text-xs flex items-center gap-2">
                  <span className="w-2 h-2 rounded-xs bg-[#005756] inline-block" />
                  <span>
                    المجموعة الأولى: {formatFamiliesCount(eligibleCasesList.length)} جاهزة للصرف
                  </span>
                </h4>
                <span className="text-[11px] font-bold text-slate-700 bg-slate-50 px-2.5 py-0.5 rounded-md border border-slate-200 inline-flex items-center gap-1 shrink-0">
                  <span>{isAllocationApproved ? 'المعتمد:' : 'المقترح:'}</span>
                  <MoneyDisplay amount={totalAllocated} size="xs" variant="teal" />
                </span>
              </div>

              {eligibleCasesList.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  {eligibleCasesList.map((c) => {
                    const canonicalStatus = normalizeCaseStatus(c.status, c.isVisitOverdue);
                    const statusMeta = CASE_STATUS_META[canonicalStatus];
                    return (
                      <div
                        key={c.id}
                        onClick={() => {
                          onClose();
                          onSelectCase(c.id);
                        }}
                        className="p-2.5 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 hover:border-[#005756]/40 transition-colors cursor-pointer space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-slate-800 text-[11px] truncate">
                            {c.fullName}
                          </span>
                          <span className="text-[10px] tabular-nums text-slate-500 shrink-0">
                            {c.code}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1 text-[10px] text-slate-500">
                          <span className="truncate">{c.district}</span>
                          <span className={statusMeta.badgeClassName}>{statusMeta.label}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 text-center text-xs text-slate-500">
                  لا توجد أسر جاهزة للصرف حالياً.
                </div>
              )}
            </div>

            {/* Group 2: Non-Eligible (Needs Update / Draft / Pending Review / Needs Revision / Deleted) */}
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-700 text-xs flex items-center gap-2">
                  <span className="w-2 h-2 rounded-xs bg-slate-400 inline-block" />
                  <span>
                    المجموعة الثانية: {formatFamiliesCount(nonEligibleCases.length)} غير مشمولة
                    حالياً
                  </span>
                </h4>
                <span className="text-[11px] text-slate-500">أسباب عدم الإدراج</span>
              </div>

              {nonEligibleCases.length > 0 ? (
                <div className="space-y-2 text-xs">
                  {nonEligibleCases.map((c) => {
                    const canonicalStatus = normalizeCaseStatus(c.status, c.isVisitOverdue);
                    const statusMeta = CASE_STATUS_META[canonicalStatus];
                    return (
                      <div
                        key={c.id}
                        onClick={() => {
                          onClose();
                          onSelectCase(c.id);
                        }}
                        className="p-3 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-200 hover:border-[#005756]/40 transition-colors cursor-pointer space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-800">
                              {c.fullName}{' '}
                              <span className="tabular-nums text-xs font-normal text-slate-500">
                                ({c.code})
                              </span>
                            </span>
                            <span className={statusMeta.badgeClassName}>{statusMeta.label}</span>
                          </div>
                          <span className="text-[11px] text-slate-500 font-medium shrink-0">
                            {c.district}
                          </span>
                        </div>
                        <p className="text-slate-600 text-[11.5px] leading-relaxed">
                          <strong>السبب:</strong> {getNonEligibleReason(c)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 text-center text-xs text-slate-500">
                  {totalCases === 0
                    ? 'لا توجد أسر مسجلة بعد'
                    : 'جميع الأسر المسجلة جاهزة للصرف حالياً.'}
                </div>
              )}
            </div>
          </div>

          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-xl hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              إغلاق
            </button>
            {awaitingReviewCasesCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAwaitingApprovalCases();
                }}
                className="px-4 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer tabular-nums"
              >
                مراجعة الحالات المنتظرة ({awaitingReviewCasesCount})
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAllCases();
              }}
              className="px-5 py-2 text-xs font-bold bg-[#005756] text-white rounded-xl hover:bg-[#004746] transition-colors cursor-pointer"
            >
              عرض سجل الحالات
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
