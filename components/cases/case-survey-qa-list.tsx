'use client';

import React, { useState, useMemo } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import type { BeneficiaryCase } from '@/types';
import {
  calculateFieldSurveyCompleteness,
  SURVEY_SECTIONS,
  type SurveyQuestionAnswerItem,
} from '@/lib/survey-completeness';
import { SurveyQaSectionCard } from '@/components/cases/survey-qa/survey-qa-section-card';

export type SurveyQAFilterMode = 'all' | 'missing';

interface CaseSurveyQAListProps {
  caseData: BeneficiaryCase;
  canViewPII?: boolean;
  initialFilterMode?: SurveyQAFilterMode;
  onInsertMissingQuestions?: (questionsText: string) => void;
}

export function CaseSurveyQAList({
  caseData,
  canViewPII = true,
  initialFilterMode = 'all',
  onInsertMissingQuestions,
}: CaseSurveyQAListProps) {
  const [filterMode, setFilterMode] = useState<SurveyQAFilterMode>(initialFilterMode);

  const completeness = useMemo(
    () => calculateFieldSurveyCompleteness(caseData),
    [caseData]
  );

  const allQuestions = completeness.questions;
  const missingQuestions = useMemo(
    () => allQuestions.filter((q) => q.isMissingRequired),
    [allQuestions]
  );

  const totalCount = completeness.totalFields;
  const missingCount = completeness.missingCount;
  const answeredCount = completeness.completedFields;

  const groupedSections = useMemo(() => {
    const source = filterMode === 'missing' ? missingQuestions : allQuestions;
    return SURVEY_SECTIONS.map((sec) => ({
      section: sec,
      items: source.filter((q) => q.sectionId === sec.id),
    })).filter((group) => group.items.length > 0);
  }, [allQuestions, missingQuestions, filterMode]);

  const handleInsertAllMissing = () => {
    if (!onInsertMissingQuestions || missingQuestions.length === 0) return;
    const lines = missingQuestions.map(
      (q) => q.missingLabel || q.question
    );
    onInsertMissingQuestions(
      `يرجى استكمال وتعديل نواقص البحث الميداني:\n- ${lines.join('\n- ')}`
    );
  };

  const handleInsertSingleMissing = (item: SurveyQuestionAnswerItem) => {
    if (!onInsertMissingQuestions) return;
    onInsertMissingQuestions(`- ${item.missingLabel || item.question}`);
  };

  return (
    <div className="space-y-4">
      {/* Top Calm Summary & Filter Strip */}
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-slate-800 text-sm">
              استمارة البحث الميداني (سؤال وجواب)
            </h3>
            <span
              className={`text-xs font-semibold tabular-nums ${
                missingCount === 0 ? 'text-[var(--brand-primary)]' : 'text-amber-700'
              }`}
            >
              · {completeness.completenessPercentage}%
            </span>
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            إجمالي الأسئلة: {totalCount} · المستوفى: {answeredCount} · النواقص:{' '}
            {missingCount}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div
            className="inline-flex items-center bg-white border border-slate-200 p-0.5 rounded-lg text-xs font-semibold tabular-nums"
            role="tablist"
            aria-label="فلترة أسئلة الاستمارة"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filterMode === 'all'}
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                filterMode === 'all'
                  ? 'bg-[var(--brand-primary)] text-white'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              كل الأسئلة ({totalCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filterMode === 'missing'}
              onClick={() => setFilterMode('missing')}
              className={`px-3 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                filterMode === 'missing'
                  ? 'bg-[var(--brand-primary)] text-white'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              الناقص فقط ({missingCount})
            </button>
          </div>

          {missingCount > 0 && onInsertMissingQuestions && (
            <button
              type="button"
              onClick={handleInsertAllMissing}
              className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw size={13} className="text-slate-400 shrink-0" />
              <span>إدراج النواقص للإعادة</span>
            </button>
          )}
        </div>
      </div>

      {/* Empty state when filtering missing on a 100% complete survey */}
      {groupedSections.length === 0 ? (
        <div className="py-10 px-4 text-center border border-slate-200 rounded-xl bg-white space-y-2">
          <CheckCircle2 size={24} className="text-[var(--brand-primary)] mx-auto" />
          <p className="text-sm font-bold text-slate-800">
            جميع بنود استمارة البحث الميداني مستوفاة بالكامل
          </p>
          <p className="text-xs text-slate-500">
            لا توجد أي بيانات أو مستندات ناقصة في هذا الملف.
          </p>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className="mt-1 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
          >
            عرض كل الأسئلة ({totalCount})
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedSections.map((group) => (
            <SurveyQaSectionCard
              key={group.section.id}
              section={group.section}
              items={group.items}
              canViewPII={canViewPII}
              onInsertSingleMissing={
                onInsertMissingQuestions ? handleInsertSingleMissing : undefined
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
