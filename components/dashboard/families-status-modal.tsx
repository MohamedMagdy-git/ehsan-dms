'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X, ChevronLeft, Users, CheckCircle2 } from 'lucide-react';
import type { BeneficiaryCase } from '@/types';
import { CASE_STATUS_META, normalizeCaseStatus } from '@/lib/case-status';
import { MoneyDisplay } from '@/components/common/money-display';
import { EmptyState } from '@/components/shared/empty-state';
import { ModalPortal } from '@/components/ui/modal-portal';

function getNonEligibleReason(c: BeneficiaryCase): string {
  const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
  if (canonical === 'draft') {
    return 'مسودة — بانتظار إتمام الزيارة الميدانية الأولى';
  }
  if (canonical === 'pending_review') {
    return 'بانتظار مراجعة واعتماد الإدارة';
  }
  if (canonical === 'needs_revision') {
    const revisionNote = c.adminRevisionNote?.trim();
    return revisionNote
      ? `أُعيدت للباحث لاستكمال البيانات: ${revisionNote}`
      : 'أُعيدت للباحث لاستكمال البيانات';
  }
  if (canonical === 'needs_update') {
    return c.lastVisitDate
      ? `تحتاج تحديث البيانات الدورية (آخر زيارة: ${c.lastVisitDate}).`
      : 'تحتاج زيارة ميدانية لتحديث البيانات الدورية.';
  }
  if (canonical === 'deleted') {
    return c.notes?.trim() || 'ملف محذوف ومستبعد من دورات الصرف.';
  }
  return 'قيد المراجعة واستكمال البيانات الميدانية.';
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

type ModalTab = 'eligible' | 'non_eligible';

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
  const [activeTab, setActiveTab] = useState<ModalTab>('eligible');
  const prefersReducedMotion = useReducedMotion();

  const easeOut = [0.22, 1, 0.36, 1] as const;
  const isRegistryEmpty = totalCases === 0;
  const effectiveTab: ModalTab =
    activeTab === 'eligible' && eligibleCasesList.length === 0 && nonEligibleCases.length > 0
      ? 'non_eligible'
      : activeTab === 'non_eligible' &&
          nonEligibleCases.length === 0 &&
          eligibleCasesList.length > 0
        ? 'eligible'
        : activeTab;

  const metricTransition = (delaySec: number) =>
    prefersReducedMotion
      ? { duration: 0 }
      : { duration: 0.28, delay: delaySec, ease: easeOut };

  const metricInitial = prefersReducedMotion ? false : { opacity: 0, y: 4 };
  const metricAnimate = { opacity: 1, y: 0 };

  return (
    <ModalPortal>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="families-status-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="families-status-modal-title"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.24, ease: 'easeOut' }}
            className="fixed inset-0 z-[60] bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={onClose}
          >
            <motion.div
              key="families-status-modal-panel"
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.97, y: 4 }}
              transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.32, ease: easeOut }}
              className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200/80 shadow-lg overflow-hidden flex flex-col max-h-[88vh] text-right"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
                <div className="min-w-0">
                  <h3
                    id="families-status-modal-title"
                    className="text-base sm:text-lg font-bold text-slate-800 tracking-tight"
                  >
                    توزيع الأسر المسجلة
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate tabular-nums">
                    {hasDashboardCycle ? dashboardCycleTitle : 'لا توجد دورة صرف حالياً'}
                    {' · '}
                    إجمالي {formatFamiliesCount(totalCases)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
                  aria-label="إغلاق"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Flat Hairline Summary Strip (Zero Box-in-Box, Staggered Reveal) */}
              <div className="px-6 py-4 bg-white border-b border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3 sm:gap-0 sm:[&>*:not(:first-child)]:border-s sm:[&>*:not(:first-child)]:border-slate-200/70 shrink-0">
                <motion.div
                  initial={metricInitial}
                  animate={metricAnimate}
                  transition={metricTransition(0)}
                  className="flex flex-col gap-0.5 sm:pe-4"
                >
                  <span className="text-[11px] font-medium text-slate-500">جاهزة للصرف</span>
                  <span className="text-sm font-bold text-[#005756] tabular-nums">
                    {formatFamiliesCount(eligibleCases)}
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {activeEligibleStandardCases} أساسي + {approvedExceptionCases} استثناء
                  </span>
                </motion.div>

                <motion.div
                  initial={metricInitial}
                  animate={metricAnimate}
                  transition={metricTransition(0.05)}
                  className="flex flex-col gap-0.5 sm:px-4"
                >
                  <span className="text-[11px] font-medium text-slate-500">مشمولة بالدورة</span>
                  <span className="text-sm font-bold text-slate-900 tabular-nums">
                    {formatFamiliesCount(hasDashboardCycle ? fundedFamiliesCount : 0)}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {hasDashboardCycle
                      ? isAllocationApproved
                        ? 'دورة معتمدة'
                        : 'مسودة حالية'
                      : 'لا توجد دورة'}
                  </span>
                </motion.div>

                <motion.div
                  initial={metricInitial}
                  animate={metricAnimate}
                  transition={metricTransition(0.1)}
                  className="flex flex-col gap-0.5 sm:px-4"
                >
                  <span className="text-[11px] font-medium text-slate-500">
                    {isAllocationApproved && hasDashboardCycle ? 'المبلغ المعتمد' : 'المبلغ المقترح'}
                  </span>
                  <div className="flex items-center">
                    <MoneyDisplay
                      amount={hasDashboardCycle ? totalAllocated : 0}
                      size="sm"
                      variant={hasDashboardCycle && isAllocationApproved ? 'teal' : 'neutral'}
                    />
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {hasDashboardCycle ? 'إجمالي المخصص' : 'بدون تخصيص'}
                  </span>
                </motion.div>

                <motion.div
                  initial={metricInitial}
                  animate={metricAnimate}
                  transition={metricTransition(0.15)}
                  className="flex flex-col gap-0.5 sm:ps-4"
                >
                  <span className="text-[11px] font-medium text-amber-700">غير جاهزة للصرف</span>
                  <span className="text-sm font-bold text-slate-900 tabular-nums">
                    {formatFamiliesCount(nonEligibleCases.length)}
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {awaitingReviewCasesCount > 0
                      ? `${awaitingReviewCasesCount} بانتظار المراجعة`
                      : 'لا توجد طلبات معلّقة'}
                  </span>
                </motion.div>
              </div>

              {isRegistryEmpty ? (
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.28, delay: 0.12, ease: easeOut }}
                  className="flex-1 overflow-y-auto bg-white flex items-center justify-center px-6 py-8"
                >
                  <EmptyState
                    icon={Users}
                    title="لا توجد أسر مسجلة بعد"
                    description={
                      hasDashboardCycle
                        ? 'أضف أول أسرة لمتابعة جاهزيتها للصرف أو أسباب عدم شمولها.'
                        : 'لا توجد دورة صرف حالياً ولا أسر مسجلة بعد.'
                    }
                  />
                </motion.div>
              ) : (
                <>
                  {/* Calm Underline Tab Switcher with Smooth Sliding Indicator */}
                  <div
                    role="tablist"
                    aria-label="تصنيف الأسر المسجلة"
                    className="px-6 bg-white border-b border-slate-100 flex items-center gap-6 shrink-0"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={effectiveTab === 'eligible'}
                      onClick={() => setActiveTab('eligible')}
                      className={`relative py-3 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                        effectiveTab === 'eligible'
                          ? 'text-[#005756]'
                          : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      <span>جاهزة للصرف</span>
                      <span
                        className={`tabular-nums text-[11px] font-medium transition-colors ${
                          effectiveTab === 'eligible' ? 'text-[#005756]/80' : 'text-slate-400'
                        }`}
                      >
                        ({eligibleCasesList.length})
                      </span>
                      {effectiveTab === 'eligible' && (
                        <motion.span
                          layoutId={prefersReducedMotion ? undefined : 'families-modal-tab-indicator'}
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 420, damping: 34 }
                          }
                          className="absolute inset-x-0 bottom-0 h-0.5 bg-[#005756] rounded-full"
                          aria-hidden="true"
                        />
                      )}
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={effectiveTab === 'non_eligible'}
                      onClick={() => setActiveTab('non_eligible')}
                      className={`relative py-3 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                        effectiveTab === 'non_eligible'
                          ? 'text-amber-700'
                          : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      <span>غير جاهزة للصرف</span>
                      <span
                        className={`tabular-nums text-[11px] font-medium transition-colors ${
                          effectiveTab === 'non_eligible' ? 'text-amber-700/80' : 'text-slate-400'
                        }`}
                      >
                        ({nonEligibleCases.length})
                      </span>
                      {effectiveTab === 'non_eligible' && (
                        <motion.span
                          layoutId={prefersReducedMotion ? undefined : 'families-modal-tab-indicator'}
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 420, damping: 34 }
                          }
                          className="absolute inset-x-0 bottom-0 h-0.5 bg-amber-500 rounded-full"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </div>

                  {/* Borderless Hairline-Divided List Body with Gentle Reveal */}
                  <div className="flex-1 overflow-y-auto bg-white">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={effectiveTab}
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                        transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2, ease: easeOut }}
                      >
                        {effectiveTab === 'eligible' ? (
                          eligibleCasesList.length > 0 ? (
                            <div className="divide-y divide-slate-100">
                              {eligibleCasesList.map((c, index) => {
                                const canonicalStatus = normalizeCaseStatus(c.status, c.isVisitOverdue);
                                const statusMeta = CASE_STATUS_META[canonicalStatus];
                                return (
                                  <motion.button
                                    key={c.id}
                                    type="button"
                                    initial={prefersReducedMotion ? false : { opacity: 0, y: 7 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={
                                      prefersReducedMotion
                                        ? { duration: 0 }
                                        : {
                                            duration: 0.22,
                                            delay: Math.min(index, 8) * 0.025,
                                            ease: easeOut,
                                          }
                                    }
                                    onClick={() => {
                                      onClose();
                                      onSelectCase(c.id);
                                    }}
                                    className="w-full px-6 py-3.5 hover:bg-slate-50/80 transition-colors flex items-center justify-between gap-4 text-right cursor-pointer group"
                                  >
                                    <div className="min-w-0 space-y-0.5">
                                      <p className="text-sm font-semibold text-slate-900 group-hover:text-[#005756] transition-colors truncate">
                                        {c.fullName}
                                      </p>
                                      <p className="text-xs text-slate-500 flex items-center gap-1.5 truncate">
                                        <span className="tabular-nums">{c.code}</span>
                                        <span aria-hidden="true">·</span>
                                        <span className="truncate">{c.district}</span>
                                      </p>
                                    </div>

                                    <div className="flex items-center gap-2.5 shrink-0">
                                      <span className={statusMeta.badgeClassName}>{statusMeta.label}</span>
                                      <ChevronLeft
                                        size={15}
                                        className="text-slate-300 group-hover:text-[#005756] transition-colors shrink-0"
                                        aria-hidden="true"
                                      />
                                    </div>
                                  </motion.button>
                                );
                              })}
                            </div>
                          ) : (
                            <EmptyState
                              icon={Users}
                              title="لا توجد أسر جاهزة للصرف حالياً"
                              description={
                                !hasDashboardCycle
                                  ? 'لا توجد دورة صرف حالياً أو حالات معتمدة جاهزة.'
                                  : 'راجع قائمة الأسر غير الجاهزة للصرف لاستكمال المراجعة أو تحديث البيانات.'
                              }
                              compact
                              className="py-12"
                            />
                          )
                        ) : nonEligibleCases.length > 0 ? (
                          <div className="divide-y divide-slate-100">
                            {nonEligibleCases.map((c, index) => {
                              const canonicalStatus = normalizeCaseStatus(c.status, c.isVisitOverdue);
                              const statusMeta = CASE_STATUS_META[canonicalStatus];
                              return (
                                <motion.button
                                  key={c.id}
                                  type="button"
                                  initial={prefersReducedMotion ? false : { opacity: 0, y: 7 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={
                                    prefersReducedMotion
                                      ? { duration: 0 }
                                      : {
                                          duration: 0.22,
                                          delay: Math.min(index, 8) * 0.025,
                                          ease: easeOut,
                                        }
                                  }
                                  onClick={() => {
                                    onClose();
                                    onSelectCase(c.id);
                                  }}
                                  className="w-full px-6 py-3.5 hover:bg-slate-50/80 transition-colors text-right cursor-pointer group space-y-1.5"
                                >
                                  <div className="flex items-center justify-between gap-3">
                                    <div className="min-w-0 flex items-baseline gap-2 flex-wrap">
                                      <span className="text-sm font-semibold text-slate-900 group-hover:text-[#005756] transition-colors truncate">
                                        {c.fullName}
                                      </span>
                                      <span className="text-xs text-slate-400 tabular-nums shrink-0">
                                        {c.code} · {c.district}
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                      <span className={statusMeta.badgeClassName}>{statusMeta.label}</span>
                                      <ChevronLeft
                                        size={15}
                                        className="text-slate-300 group-hover:text-[#005756] transition-colors shrink-0"
                                        aria-hidden="true"
                                      />
                                    </div>
                                  </div>

                                  <p className="text-xs text-slate-500 leading-relaxed">
                                    {getNonEligibleReason(c)}
                                  </p>
                                </motion.button>
                              );
                            })}
                          </div>
                        ) : (
                          <EmptyState
                            icon={CheckCircle2}
                            title="جميع الأسر المسجلة جاهزة للصرف"
                            description="لا توجد حالات غير جاهزة للصرف حالياً."
                            compact
                            className="py-12"
                          />
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </>
              )}

              {/* Footer */}
              <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div>
                  {awaitingReviewCasesCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAwaitingApprovalCases();
                      }}
                      className="text-xs text-[#005756] font-semibold hover:underline cursor-pointer tabular-nums"
                    >
                      مراجعة الحالات المنتظرة ({awaitingReviewCasesCount})
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 ms-auto">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-all active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
                  >
                    إغلاق
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAllCases();
                    }}
                    className="px-4 py-2 text-xs font-bold bg-[#005756] text-white rounded-xl hover:bg-[#004746] transition-all active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
                  >
                    عرض سجل الحالات
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ModalPortal>
  );
}
