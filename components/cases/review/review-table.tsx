'use client';

import React from 'react';
import { CheckCircle2, RotateCcw, Eye, FileCheck } from 'lucide-react';
import type { BeneficiaryCase } from '@/types';
import {
  calculateFieldSurveyCompleteness,
  getCoreDocumentsStats,
} from '@/lib/survey-completeness';
import { getEffectiveCasePriorityInfo } from '@/services/scoring-engine';
import { CASE_STATUS_META, normalizeCaseStatus } from '@/lib/case-status';

interface ReviewTableProps {
  cases: BeneficiaryCase[];
  onInspect: (c: BeneficiaryCase, action: 'none' | 'return' | 'approve') => void;
}

export function ReviewTable({ cases, onInspect }: ReviewTableProps) {
  return (
    <div className="hidden lg:block bg-white rounded-xl border border-slate-200/80 shadow-none overflow-hidden">
      <div className="overflow-x-auto w-full">
        <table className="w-full text-right text-xs min-w-[950px]">
          <thead>
            <tr className="bg-slate-50/80 text-slate-500 border-b border-slate-200/80 text-[11px] whitespace-nowrap">
              <th className="py-3 px-3.5 font-semibold">كود الحالة</th>
              <th className="py-3 px-3 font-semibold">اسم المستفيد</th>
              <th className="py-3 px-3 font-semibold">الباحث المسؤول</th>
              <th className="py-3 px-3 font-semibold">تاريخ النزول</th>
              <th className="py-3 px-3 font-semibold">الأولوية</th>
              <th className="py-3 px-3 font-semibold">الأوراق</th>
              <th className="py-3 px-3 font-semibold">العجز الشهري</th>
              <th className="py-3 px-3 font-semibold text-center">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
            {cases.map((c) => {
              const priorityInfo = getEffectiveCasePriorityInfo(c);
              const canonicalStatus = normalizeCaseStatus(c.status, c.isVisitOverdue);
              const isNeedsRevision = canonicalStatus === 'needs_revision';
              const docStats = getCoreDocumentsStats(c);
              const checklist = calculateFieldSurveyCompleteness(c);
              const isReady = checklist.missingCount === 0 && docStats.isComplete && !isNeedsRevision;

              return (
                <tr key={c.id} className="hover:bg-slate-50/70 transition-colors whitespace-nowrap">
                  <td className="py-3 px-3.5 font-semibold text-slate-600 tabular-nums">
                    {c.code}
                  </td>

                  <td className="py-3 px-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-slate-900">
                          {c.primaryName || c.fullName}
                        </span>
                        {c.secondaryName && (
                          <span className="text-[11px] text-slate-400 font-normal">
                            ({c.secondaryName})
                          </span>
                        )}
                        <span className={CASE_STATUS_META[canonicalStatus].badgeClassName}>
                          {CASE_STATUS_META[canonicalStatus].label}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 block">
                        {c.governorate} · {c.district}
                      </span>

                      <div className="pt-0.5 space-y-1 max-w-[210px]">
                        <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                          <span>اكتمال الاستمارة: {checklist.completenessPercentage}%</span>
                          <span
                            className={
                              checklist.missingCount === 0
                                ? 'text-[var(--brand-primary)] font-semibold'
                                : 'text-amber-700 font-medium'
                            }
                          >
                            {checklist.missingCount === 0
                              ? 'مكتمل'
                              : `${checklist.missingCount} ناقص`}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            style={{ width: `${checklist.completenessPercentage}%` }}
                            className={`h-full rounded-full transition-all ${
                              checklist.missingCount === 0
                                ? 'bg-[var(--brand-primary)]'
                                : 'bg-slate-500'
                            }`}
                          />
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-3 text-slate-700">
                    {c.assignedResearcher || 'غير معين'}
                  </td>

                  <td className="py-3 px-3 text-slate-600 tabular-nums">
                    {c.lastVisitDate || c.registrationDate}
                  </td>

                  <td className="py-3 px-3 tabular-nums">
                    <span className={priorityInfo.tableTextClassName}>
                      {priorityInfo.badgeText}
                    </span>
                  </td>

                  <td className="py-3 px-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 tabular-nums">
                      <FileCheck size={13} className="text-slate-400" />
                      <span>
                        {docStats.completed}/{docStats.total} ({docStats.percentage}%)
                      </span>
                    </span>
                  </td>

                  <td className="py-3 px-3 font-bold text-slate-900 tabular-nums">
                    {(c.financials?.netFinancialGap || 0).toLocaleString('en-US')} ج.م
                  </td>

                  <td className="py-3 px-3 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      {isReady ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onInspect(c, 'approve')}
                            className="px-3 py-1.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-lg font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <CheckCircle2 size={13} />
                            <span>اعتماد الحالة</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onInspect(c, 'none')}
                            className="px-2.5 py-1.5 bg-white border border-slate-200/80 hover:bg-slate-50 text-slate-700 rounded-lg font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Eye size={12} className="text-slate-400" />
                            <span>عرض</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onInspect(c, 'none')}
                            className="px-3 py-1.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-lg font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Eye size={12} />
                            <span>فحص واعتماد</span>
                          </button>
                          {isNeedsRevision ? (
                            <button
                              type="button"
                              onClick={() => onInspect(c, 'none')}
                              className="px-2.5 py-1.5 bg-white border border-slate-200/80 hover:bg-slate-50 text-slate-700 rounded-lg font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Eye size={12} className="text-slate-400" />
                              <span>عرض التقرير</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onInspect(c, 'return')}
                              className="px-2.5 py-1.5 bg-white border border-slate-200/80 hover:bg-slate-50 text-slate-700 rounded-lg font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <RotateCcw size={12} className="text-slate-400" />
                              <span>إعادة لاستكمال البيانات</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
