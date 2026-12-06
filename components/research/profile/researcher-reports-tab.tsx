'use client';

import React from 'react';
import { motion } from 'motion/react';
import { Eye, FileText, MapPin, RotateCcw } from 'lucide-react';
import type { UnifiedFieldReportEntry } from './researcher-profile-helpers';

interface ResearcherReportsTabProps {
  unifiedFieldReports: UnifiedFieldReportEntry[];
  filteredReports: UnifiedFieldReportEntry[];
  prefersReducedMotion: boolean | null;
  sectionTransition: { duration: number; ease?: 'easeOut' };
  onClearSearch: () => void;
  onOpenFieldSurvey: () => void;
  onSelectCaseId: (caseId: string) => void;
}

export function ResearcherReportsTab({
  unifiedFieldReports,
  filteredReports,
  prefersReducedMotion,
  sectionTransition,
  onClearSearch,
  onOpenFieldSurvey,
  onSelectCaseId,
}: ResearcherReportsTabProps) {
  return (
    <motion.div
      key="reports"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={sectionTransition}
    >
      {filteredReports.length === 0 ? (
        <div className="py-10 px-6 text-center space-y-2.5">
          <FileText size={24} className="mx-auto text-slate-300" />
          <p className="text-sm font-semibold text-slate-800">
            {unifiedFieldReports.length === 0
              ? 'مفيش تقارير زيارات مسجلة للباحث ده لحد دلوقتي'
              : 'مفيش تقارير مطابقة لبحثك'}
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            {unifiedFieldReports.length === 0
              ? 'أول ما تتسجل زيارة ميدانية أو بحث حالة باسم الباحث، هيظهر التقرير والتوصية هنا فوراً.'
              : 'جرّب كلمات بحث تانية أو امسح خانة البحث.'}
          </p>
          {unifiedFieldReports.length > 0 ? (
            <button
              type="button"
              onClick={onClearSearch}
              className="inline-flex items-center gap-1.5 mt-1 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 shadow-none rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw size={13} className="text-slate-400" />
              <span>مسح البحث</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenFieldSurvey}
              className="inline-flex items-center gap-1.5 mt-1 px-4 py-2 text-xs font-semibold text-white bg-[#005756] hover:bg-[#004746] shadow-none rounded-lg transition-colors cursor-pointer"
            >
              <MapPin size={14} />
              <span>ابدأ بحث حالة</span>
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filteredReports.map((entry) => (
            <article
              key={entry.id}
              className="p-4 sm:p-6 hover:bg-slate-50/50 transition-colors space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectCaseId(entry.caseId)}
                    className="font-bold text-sm text-slate-900 hover:text-[var(--brand-primary)] transition-colors cursor-pointer text-right"
                  >
                    {entry.caseName}
                  </button>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="text-xs text-slate-500 tabular-nums">{entry.caseCode}</span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span
                    className={`text-xs font-medium ${
                      entry.isUrgentStatus ? 'text-amber-700 font-semibold' : 'text-slate-500'
                    }`}
                  >
                    {entry.typeLabel}
                  </span>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-slate-500 tabular-nums">{entry.date}</span>
                  <button
                    type="button"
                    onClick={() => onSelectCaseId(entry.caseId)}
                    className="inline-flex items-center gap-1.5 h-8 px-3 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 shadow-none rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Eye size={13} className="text-slate-400 shrink-0" />
                    <span>ملف الحالة</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 block">
                    الرصد الميداني
                  </span>
                  <p className="text-slate-600">{entry.observations}</p>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 block">
                    توصية الباحث
                  </span>
                  <p className="text-slate-800 font-medium">{entry.recommendation}</p>
                </div>
              </div>

              {(entry.attachmentsCount || entry.trustScore || entry.recommendedMonthlyAmount) && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] text-slate-500 tabular-nums">
                  {entry.attachmentsCount ? (
                    <span>مرفقات موثقة: {entry.attachmentsCount}</span>
                  ) : null}
                  {entry.attachmentsCount &&
                  (entry.trustScore || entry.recommendedMonthlyAmount) ? (
                    <span className="text-slate-300" aria-hidden="true">·</span>
                  ) : null}
                  {entry.trustScore ? <span>نسبة ثقة الباحث: {entry.trustScore}%</span> : null}
                  {entry.trustScore && entry.recommendedMonthlyAmount ? (
                    <span className="text-slate-300" aria-hidden="true">·</span>
                  ) : null}
                  {entry.recommendedMonthlyAmount ? (
                    <span>
                      المقترح الشهري: {entry.recommendedMonthlyAmount.toLocaleString('en-US')} ج.م
                    </span>
                  ) : null}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </motion.div>
  );
}
