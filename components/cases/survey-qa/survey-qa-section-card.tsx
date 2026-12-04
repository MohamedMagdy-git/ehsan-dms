'use client';

import React from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  User,
  Users,
  Home,
  ClipboardCheck,
  Plus,
} from 'lucide-react';
import type {
  SurveyQuestionAnswerItem,
  SurveySectionDefinition,
  SurveySectionId,
} from '@/lib/survey-completeness';

interface SurveyQaSectionCardProps {
  section: SurveySectionDefinition;
  items: SurveyQuestionAnswerItem[];
  canViewPII: boolean;
  onInsertSingleMissing?: (item: SurveyQuestionAnswerItem) => void;
}

const SECTION_ICONS: Record<SurveySectionId, React.ElementType> = {
  section1_admin_reasons: FileText,
  section2_breadwinner: User,
  section3_children: Users,
  section4_relatives: Users,
  section5_housing_financials: Home,
  section6_evaluation: ClipboardCheck,
};

function maskSensitiveText(text: string, canViewPII: boolean): string {
  if (canViewPII || !text) return text;
  return text
    .replace(/\b(\d{5})\d{9}\b/g, '$1*********')
    .replace(/\b(01[0125]\d)\d{7}\b/g, '$1*******');
}

export function SurveyQaSectionCard({
  section,
  items,
  canViewPII,
  onInsertSingleMissing,
}: SurveyQaSectionCardProps) {
  const SectionIcon = SECTION_ICONS[section.id] || FileText;
  const countLabel =
    items.length === 1
      ? 'سؤال واحد'
      : items.length === 2
        ? 'سؤالان'
        : `${items.length} أسئلة`;

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
      {/* Section Header */}
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <SectionIcon size={15} className="text-slate-400 shrink-0" />
          <h4 className="text-xs sm:text-sm font-bold text-slate-800">
            {section.title}
          </h4>
        </div>
        <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
          {countLabel}
        </span>
      </div>

      {/* Questions & Answers List */}
      <div className="divide-y divide-slate-100">
        {items.map((item) => {
          const isMissing = item.isMissingRequired;
          const isOptionalEmpty = item.isOptional && !item.hasValue;
          const displayAnswer = maskSensitiveText(item.answerText, canViewPII);
          const displayDetail = item.answerDetail
            ? maskSensitiveText(item.answerDetail, canViewPII)
            : undefined;

          return (
            <div
              key={item.key}
              className="px-4 py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-4 hover:bg-slate-50/40 transition-colors"
            >
              {/* Question Title */}
              <div className="sm:w-[40%] shrink-0 flex items-start gap-2 min-w-0">
                {isMissing ? (
                  <Clock size={15} className="text-amber-700 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2
                    size={15}
                    className={`shrink-0 mt-0.5 ${
                      isOptionalEmpty ? 'text-slate-300' : 'text-[var(--brand-primary)]'
                    }`}
                  />
                )}
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold text-slate-400 tabular-nums ml-1.5">
                    {String(item.number).padStart(2, '0')}
                  </span>
                  <span className="text-xs font-semibold text-slate-700 leading-relaxed">
                    {item.question}
                  </span>
                </div>
              </div>

              {/* Answer & Optional Sub-items */}
              <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <p
                    className={`text-xs leading-relaxed whitespace-pre-line break-words ${
                      isMissing
                        ? 'text-amber-800 font-semibold'
                        : isOptionalEmpty
                          ? 'text-slate-400 font-normal'
                          : 'text-slate-800 font-semibold'
                    }`}
                  >
                    {isMissing
                      ? item.missingLabel || 'غير مجاب — مطلوب استكماله'
                      : displayAnswer}
                  </p>

                  {displayDetail && (
                    <p className="text-[11px] text-slate-500 leading-relaxed whitespace-pre-line break-words">
                      {displayDetail}
                    </p>
                  )}

                  {item.subItems && item.subItems.length > 0 && (
                    <ul className="space-y-1 pt-1 border-t border-slate-100 text-[11px] text-slate-600">
                      {item.subItems.map((sub, idx) => (
                        <li key={idx} className="leading-relaxed break-words">
                          {maskSensitiveText(sub, canViewPII)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Status / Return Action */}
                <div className="flex items-center gap-2 shrink-0 self-start">
                  {isMissing ? (
                    <>
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200/80 text-[11px] font-semibold whitespace-nowrap">
                        ناقص
                      </span>
                      {onInsertSingleMissing && (
                        <button
                          type="button"
                          onClick={() => onInsertSingleMissing(item)}
                          className="px-2 py-0.5 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                          title="إدراج هذا البند في ملاحظات الإعادة للباحث"
                        >
                          <Plus size={11} className="text-slate-400" />
                          <span>إدراج للإعادة</span>
                        </button>
                      )}
                    </>
                  ) : (
                    <span className="text-[11px] font-semibold text-[var(--brand-primary)] whitespace-nowrap">
                      {isOptionalEmpty ? 'اختياري' : 'مستوفى'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
