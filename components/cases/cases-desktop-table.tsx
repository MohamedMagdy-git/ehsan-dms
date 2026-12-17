'use client';

import React from 'react';
import { CheckCircle2, Eye, FileText, MapPin, RotateCcw, ShieldCheck, Users } from 'lucide-react';
import type { BeneficiaryCase } from '@/types';
import { CASE_STATUS_META, normalizeCaseStatus } from '@/lib/case-status';
import { getEffectiveCasePriorityInfo } from '@/services/scoring-engine';
import {
  calculateFieldSurveyCompleteness,
  getCoreDocumentsStats,
} from '@/lib/survey-completeness';
import { EmptyState } from '@/components/shared/empty-state';

interface CasesDesktopTableProps {
  cases: BeneficiaryCase[];
  totalCasesCount?: number;
  hasActiveFilters?: boolean;
  canViewBeneficiaryPII: boolean;
  canManageCases: boolean;
  onSelectCase: (caseId: string) => void;
  onEditCase: (c: BeneficiaryCase) => void;
  onOpenReviewModal: (
    c: BeneficiaryCase,
    initialAction?: 'none' | 'approve' | 'return' | 'reject'
  ) => void;
  onOpenFieldSurvey: (caseId: string) => void;
  onCreateNewCase?: () => void;
}

export function CasesDesktopTable({
  cases,
  totalCasesCount,
  hasActiveFilters = false,
  canViewBeneficiaryPII,
  canManageCases,
  onSelectCase,
  onEditCase,
  onOpenReviewModal,
  onOpenFieldSurvey,
  onCreateNewCase,
}: CasesDesktopTableProps) {
  const isRegistryEmpty = totalCasesCount === 0 && !hasActiveFilters;

  return (
    <div className="hidden md:block overflow-x-auto">
      <table className="w-full text-right border-collapse">
        <thead>
          <tr className="bg-slate-50/80 border-b border-slate-200/80 text-slate-600 text-xs font-semibold">
            <th className="py-3.5 px-4 tracking-tight">الأسرة والكود</th>
            <th className="py-3.5 px-3 tracking-tight">الرقم القومي والموبايل</th>
            <th className="py-3.5 px-3 tracking-tight">المنطقة والمحافظة</th>
            <th className="py-3.5 px-3 tracking-tight">العجز الشهري</th>
            <th className="py-3.5 px-3 tracking-tight">حالة الملف</th>
            <th className="py-3.5 px-3 tracking-tight">الأولوية</th>
            <th className="py-3.5 px-3 tracking-tight">الباحث وآخر نزول</th>
            <th className="py-3.5 px-4 text-center tracking-tight">إجراءات</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-xs">
          {cases.length === 0 ? (
            <tr>
              <td colSpan={8} className={isRegistryEmpty ? 'p-2' : 'py-12 text-center text-slate-500'}>
                {isRegistryEmpty ? (
                  <EmptyState
                    icon={Users}
                    title="لا توجد حالات مسجلة بعد"
                    description="ابدأ بتسجيل أول أسرة لمتابعة بحثها وتقييم استحقاقها"
                    actionLabel={canManageCases && onCreateNewCase ? 'تسجيل حالة جديدة' : undefined}
                    onAction={canManageCases ? onCreateNewCase : undefined}
                  />
                ) : (
                  <>
                    <p className="font-semibold text-sm text-slate-700">لا توجد حالات مطابقة للبحث</p>
                    <p className="text-xs mt-1 text-slate-400">
                      جرّب تغيير كلمات البحث أو إعادة ضبط الفلاتر
                    </p>
                  </>
                )}
              </td>
            </tr>
          ) : (
            cases.map((c) => {
              const priorityInfo = getEffectiveCasePriorityInfo(c);
              const completeness = calculateFieldSurveyCompleteness(c);
              const docStats = getCoreDocumentsStats(c);
              const canonicalStatus = normalizeCaseStatus(c.status, c.isVisitOverdue);
              const statusMeta = CASE_STATUS_META[canonicalStatus];
              const isDeletedCase = canonicalStatus === 'deleted';
              const isReadyToApprove =
                canonicalStatus === 'pending_review' &&
                completeness.missingCount === 0 &&
                docStats.isComplete;

              return (
                <tr
                  key={c.id}
                  className={`hover:bg-slate-50/70 transition-colors cursor-pointer group ${
                    isDeletedCase ? 'opacity-75' : ''
                  }`}
                  onClick={() => onSelectCase(c.id)}
                >
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900 group-hover:text-[var(--brand-primary)] transition-colors flex items-center gap-1.5 flex-wrap">
                      <span>{c.primaryName || c.fullName}</span>
                      {c.secondaryName && (
                        <span className="text-slate-500 font-normal text-xs">
                          ({c.secondaryName})
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 flex items-center flex-wrap gap-1.5">
                      <span className="tabular-nums">{c.code}</span>
                      {c.vulnerability.isOrphanHousehold && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>أيتام ({c.vulnerability.orphanCount})</span>
                        </>
                      )}
                      {c.vulnerability.hasChronicIllness && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>مرض مزمن</span>
                        </>
                      )}
                    </div>
                  </td>

                  <td className="py-3.5 px-3 tabular-nums">
                    <div className="text-slate-700 font-medium">
                      {canViewBeneficiaryPII
                        ? c.nationalId
                        : `${c.nationalId.substring(0, 5)}*********`}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {canViewBeneficiaryPII ? c.phone : '010********'}
                    </div>
                  </td>

                  <td className="py-3.5 px-3">
                    <div className="font-medium text-slate-700">{c.district}</div>
                    <div className="text-[11px] text-slate-500 truncate max-w-[140px]">
                      {c.governorate}
                    </div>
                  </td>

                  <td className="py-3.5 px-3 tabular-nums">
                    <div className="font-semibold text-slate-800">
                      {c.financials.netFinancialGap.toLocaleString('en-US')} ج.م
                    </div>
                    <div className="text-[11px] text-slate-400 font-sans">عجز شهري</div>
                  </td>

                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span className={statusMeta.badgeClassName}>{statusMeta.label}</span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {completeness.completenessPercentage}%
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                      الأوراق: {docStats.completed}/{docStats.total}
                    </div>
                  </td>

                  <td className="py-3.5 px-3 whitespace-nowrap tabular-nums">
                    <span className={priorityInfo.tableTextClassName}>{priorityInfo.badgeText}</span>
                  </td>

                  <td className="py-3.5 px-3">
                    <div className="text-slate-700 font-medium">{c.assignedResearcher}</div>
                    <div className="text-[11px] mt-0.5">
                      {canonicalStatus === 'draft' && !c.lastVisitDate ? (
                        <span className="text-slate-400">لم يتم النزول</span>
                      ) : canonicalStatus === 'needs_update' ? (
                        <span className="text-amber-700 font-medium tabular-nums">
                          {c.lastVisitDate || 'غير مسجل'} · تحديث دوري
                        </span>
                      ) : (
                        <span className="text-slate-400 tabular-nums">
                          {c.lastVisitDate || 'غير مسجل'}
                        </span>
                      )}
                    </div>
                  </td>

                  <td
                    className="py-3.5 px-4 text-center whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectCase(c.id)}
                        className="px-2 py-1.5 rounded-lg text-slate-600 hover:text-[var(--brand-primary)] hover:bg-slate-100/80 transition-colors inline-flex items-center gap-1 font-medium text-xs whitespace-nowrap cursor-pointer"
                        title="عرض تفاصيل الأسرة"
                      >
                        <Eye size={14} className="text-slate-400" />
                        <span>التفاصيل</span>
                      </button>

                      {isDeletedCase ? null : canonicalStatus === 'pending_review' ? (
                        isReadyToApprove ? (
                          <button
                            type="button"
                            onClick={() => onOpenReviewModal(c, 'none')}
                            className="px-3 py-1.5 rounded-lg bg-[#005756] hover:bg-[#004746] text-white transition-colors inline-flex items-center gap-1.5 font-semibold text-xs whitespace-nowrap cursor-pointer"
                            title="اعتماد الحالة وإدراجها في الصرف"
                          >
                            <CheckCircle2 size={14} />
                            <span>اعتماد الحالة</span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => onOpenReviewModal(c, 'none')}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80 hover:border-[var(--brand-tint-border)] hover:text-[var(--brand-primary)] hover:bg-slate-50 text-slate-700 transition-colors inline-flex items-center gap-1.5 font-medium text-xs whitespace-nowrap cursor-pointer"
                              title="مراجعة واعتماد التقرير الميداني"
                            >
                              <ShieldCheck size={14} className="text-slate-400" />
                              <span>فحص واعتماد</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenReviewModal(c, 'return')}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80 hover:bg-slate-50 text-slate-700 transition-colors inline-flex items-center gap-1.5 font-medium text-xs whitespace-nowrap cursor-pointer"
                              title="إعادة الحالة لاستكمال البيانات"
                            >
                              <RotateCcw size={13} className="text-slate-400" />
                              <span>إعادة لاستكمال البيانات</span>
                            </button>
                          </>
                        )
                      ) : canonicalStatus === 'needs_revision' ? (
                        <button
                          type="button"
                          onClick={() => onOpenReviewModal(c, 'none')}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80 hover:border-[var(--brand-tint-border)] hover:text-[var(--brand-primary)] hover:bg-slate-50 text-slate-700 transition-colors inline-flex items-center gap-1.5 font-medium text-xs whitespace-nowrap cursor-pointer"
                          title="متابعة استكمال الملاحظات"
                        >
                          <RotateCcw size={14} className="text-slate-400" />
                          <span>متابعة التعديل</span>
                        </button>
                      ) : canManageCases ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenFieldSurvey(c.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80 hover:border-[var(--brand-tint-border)] hover:text-[var(--brand-primary)] hover:bg-slate-50 text-slate-700 transition-colors inline-flex items-center gap-1.5 font-medium text-xs whitespace-nowrap cursor-pointer"
                            title={
                              canonicalStatus === 'draft'
                                ? 'بدء النزول الميداني للأسرة'
                                : 'تسجيل بحث ميداني جديد'
                            }
                          >
                            <MapPin size={14} className="text-slate-400" />
                            <span>{canonicalStatus === 'draft' ? 'بدء بحث' : 'بحث ميداني'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditCase(c)}
                            className="px-2 py-1.5 rounded-lg text-slate-500 hover:text-[var(--brand-primary)] hover:bg-slate-100/80 transition-colors inline-flex items-center gap-1 font-medium text-xs whitespace-nowrap cursor-pointer"
                            title="تعديل بيانات الأسرة"
                          >
                            <FileText size={14} className="text-slate-400" />
                            <span>تعديل</span>
                          </button>
                        </>
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
