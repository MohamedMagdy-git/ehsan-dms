'use client';

import React from 'react';
import { motion } from 'motion/react';
import { ClipboardList, Eye, MapPin, RotateCcw, Users } from 'lucide-react';
import type { BeneficiaryCase } from '@/types';
import { CASE_STATUS_META, normalizeCaseStatus } from '@/lib/case-status';
import { getArabicCasesNoun, type CaseQuickFilter } from './researcher-profile-helpers';
import { ResearcherCasesMobileList } from './researcher-cases-mobile-list';

interface ResearcherCasesTabProps {
  assignedCases: BeneficiaryCase[];
  filteredCases: BeneficiaryCase[];
  overdueCount: number;
  needsRevisionCount: number;
  firstVisitPendingCount: number;
  caseFilter: CaseQuickFilter;
  prefersReducedMotion: boolean | null;
  sectionTransition: { duration: number; ease?: 'easeOut' };
  isCaseOverdueLive: (c: BeneficiaryCase) => boolean;
  onChangeCaseFilter: (filter: CaseQuickFilter) => void;
  onResetFilters: () => void;
  onOpenFieldSurvey: (caseId?: string) => void;
  onSelectCaseId: (caseId: string) => void;
}

export function ResearcherCasesTab({
  assignedCases,
  filteredCases,
  overdueCount,
  needsRevisionCount,
  firstVisitPendingCount,
  caseFilter,
  prefersReducedMotion,
  sectionTransition,
  isCaseOverdueLive,
  onChangeCaseFilter,
  onResetFilters,
  onOpenFieldSurvey,
  onSelectCaseId,
}: ResearcherCasesTabProps) {
  return (
    <motion.div
      key="cases"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={sectionTransition}
    >
      {assignedCases.length > 0 && (
        <div className="px-4 sm:px-6 py-2.5 sm:py-3 border-b border-slate-100 flex items-center justify-between gap-2.5 flex-wrap">
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-100/80 border border-slate-200/70 rounded-lg overflow-x-auto max-w-full"
            role="group"
            aria-label="تصفية الحالات المسندة"
          >
            {[
              { id: 'all' as const, label: 'الكل', count: assignedCases.length },
              { id: 'overdue' as const, label: 'تحديث البيانات', count: overdueCount },
              { id: 'revision' as const, label: 'استكمال البيانات', count: needsRevisionCount },
              { id: 'first_visit' as const, label: 'مسودات', count: firstVisitPendingCount },
            ].map((f) => {
              const isSelected = caseFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onChangeCaseFilter(f.id)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums shadow-none ${
                    isSelected
                      ? 'bg-white text-slate-900 border border-slate-200/80 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  {f.label} ({f.count})
                </button>
              );
            })}
          </div>

          <span className="text-xs text-slate-500 tabular-nums">
            عرض {filteredCases.length} من {assignedCases.length} {getArabicCasesNoun(assignedCases.length)}
          </span>
        </div>
      )}

      {filteredCases.length === 0 ? (
        <div className="py-10 px-6 text-center space-y-2.5">
          <Users size={24} className="mx-auto text-slate-300" />
          <p className="text-sm font-semibold text-slate-800">
            {assignedCases.length === 0
              ? 'مفيش حالات مسندة للباحث ده حالياً'
              : 'مفيش حالات مطابقة لبحثك أو الفلتر المختار'}
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            {assignedCases.length === 0
              ? 'تقدر تبدأ بحث حالة جديدة أو تسند حالات من سجل الحالات وهتظهر هنا تلقائياً.'
              : 'جرّب تمسح نص البحث أو ترجع لعرض كل الحالات.'}
          </p>
          {assignedCases.length > 0 ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 mt-1 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 shadow-none rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw size={13} className="text-slate-400" />
              <span>عرض كل الحالات</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenFieldSurvey()}
              className="inline-flex items-center gap-1.5 mt-1 px-4 py-2 text-xs font-semibold text-white bg-[#005756] hover:bg-[#004746] shadow-none rounded-lg transition-colors cursor-pointer"
            >
              <MapPin size={14} />
              <span>ابدأ بحث حالة جديدة</span>
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-right border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200/80 text-slate-600 font-semibold">
                  <th className="py-3 px-5 whitespace-nowrap">الحالة</th>
                  <th className="py-3 px-4 whitespace-nowrap">المنطقة</th>
                  <th className="py-3 px-4 whitespace-nowrap">حالة الملف</th>
                  <th className="py-3 px-4 whitespace-nowrap">آخر زيارة</th>
                  <th className="py-3 px-4 whitespace-nowrap">العجز الشهري</th>
                  <th className="py-3 px-5 text-left whitespace-nowrap">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCases.map((c) => {
                  const overdue = isCaseOverdueLive(c);
                  const canonicalStatus = normalizeCaseStatus(c.status, overdue || c.isVisitOverdue);
                  const statusMeta = CASE_STATUS_META[canonicalStatus];
                  const needsFieldAction =
                    canonicalStatus === 'needs_update' ||
                    canonicalStatus === 'needs_revision' ||
                    canonicalStatus === 'draft';

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5">
                        <button
                          type="button"
                          onClick={() => onSelectCaseId(c.id)}
                          className="text-right group cursor-pointer focus-visible:outline-hidden focus-visible:underline"
                        >
                          <div className="font-semibold text-slate-900 group-hover:text-[var(--brand-primary)] transition-colors">
                            {c.fullName}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 tabular-nums">
                            <span>{c.code}</span>
                            {c.secondaryName && (
                              <>
                                <span className="text-slate-300" aria-hidden="true">·</span>
                                <span>{c.secondaryName}</span>
                              </>
                            )}
                          </div>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        <div>{c.district}</div>
                        <div className="text-[11px] text-slate-400">{c.governorate}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={statusMeta.badgeClassName}>{statusMeta.label}</span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                        <span className={overdue ? 'text-amber-700 font-semibold' : 'text-slate-600'}>
                          {c.lastVisitDate || 'لم تتم بعد'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap tabular-nums font-semibold text-slate-900">
                        {c.financials.netFinancialGap.toLocaleString('en-US')} ج.م
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {needsFieldAction && (
                            <button
                              type="button"
                              onClick={() => onOpenFieldSurvey(c.id)}
                              className="inline-flex items-center gap-1.5 h-8 px-3 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50 shadow-none rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <ClipboardList size={13} className="text-slate-400 shrink-0" />
                              <span>{c.lastVisitDate ? 'تحديث الزيارة' : 'ابدأ البحث'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectCaseId(c.id)}
                            className="inline-flex items-center gap-1.5 h-8 px-3 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 shadow-none rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Eye size={13} className="text-slate-400 shrink-0" />
                            <span>افتح الملف</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ResearcherCasesMobileList
            cases={filteredCases}
            isCaseOverdueLive={isCaseOverdueLive}
            onSelectCaseId={onSelectCaseId}
            onOpenFieldSurvey={(id) => onOpenFieldSurvey(id)}
          />
        </>
      )}
    </motion.div>
  );
}
