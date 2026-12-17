'use client';

import React, { useMemo } from 'react';
import { AlertCircle, CheckCircle2, ChevronLeft } from 'lucide-react';
import type { Answers, Question } from '@/lib/researcher/intake-engine';
import { extractDocName } from '@/lib/researcher/case-mappers';
import { PriorityLevel } from '@/types/field-case';
import { CasePriorityBadge } from './case-priority-badge';

export interface IntakeReviewStepProps {
  questions: Question[];
  answers: Answers;
  answeredCount: number;
  unansweredQuestions: Array<{ question: Question; index: number }>;
  missingCount: number;
  financialGap: number;
  finalPriority: PriorityLevel;
  onEditQuestion: (index: number) => void;
}

function summarizeAnswer(question: Question, raw: unknown): string {
  if (raw === null || raw === undefined || raw === '') return '';
  if (typeof raw === 'boolean') return raw ? 'نعم' : 'لا';
  if (typeof raw === 'number') {
    return question.unit ? `${raw.toLocaleString('en-US')} ${question.unit}` : String(raw);
  }
  if (typeof raw === 'string') return raw.trim();
  if (Array.isArray(raw)) {
    const clean = raw.map((item) => String(item).trim()).filter(Boolean);
    return clean.join('، ');
  }
  if (typeof raw === 'object') {
    const names = Object.values(raw as Record<string, unknown>)
      .map(extractDocName)
      .filter((n): n is string => Boolean(n));
    if (names.length > 0) {
      return names.length === 1 ? names[0] : `${names.length} مرفقات`;
    }
  }
  return '';
}

export function IntakeReviewStep({
  questions,
  answers,
  answeredCount,
  unansweredQuestions,
  missingCount,
  financialGap,
  finalPriority,
  onEditQuestion,
}: IntakeReviewStepProps) {
  const isReadyToSubmit = missingCount === 0;
  const statusText = isReadyToSubmit ? 'جاهزة للإرسال' : 'تحتاج استكمال';

  const answeredItems = useMemo(
    () =>
      questions
        .map((question, index) => ({
          question,
          index,
          preview: summarizeAnswer(question, answers[question.id]),
        }))
        .filter((item) => item.preview.length > 0),
    [answers, questions]
  );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white border border-slate-200/70 p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 size={18} className="text-[#005756] shrink-0" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-900 truncate">
              مراجعة الدراسة قبل الإرسال
            </h2>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 ${
              isReadyToSubmit
                ? 'bg-[#005756]/[0.08] text-[#005756]'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {statusText}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {isReadyToSubmit
              ? 'اضغط على أي بند أدناه لتعديله والعودة مباشرة'
              : 'استكمل البنود الناقصة لإرسال الملف للمراجعة، أو احفظه كمسودة للمتابعة لاحقاً.'}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#005756] shrink-0">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#005756]" />
            <span>يتم الحفظ تلقائياً</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-white border border-slate-200/70 p-3.5 space-y-1">
          <span className="text-xs text-slate-500 block">الأسئلة المجابة</span>
          <p className="tabular-nums text-xl font-bold text-slate-900">
            {answeredCount}{' '}
            <span className="text-xs font-medium text-slate-500">من {questions.length}</span>
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/70 p-3.5 space-y-1">
          <span className="text-xs text-slate-500 flex items-center gap-1">
            <AlertCircle size={13} className="text-amber-600" aria-hidden="true" />
            <span>البنود الناقصة</span>
          </span>
          <p className="tabular-nums text-xl font-bold text-slate-900">
            {missingCount}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/70 p-3.5 space-y-1">
          <span className="text-xs text-slate-500 block">العجز الشهري المحسوب</span>
          <p className="tabular-nums text-lg font-bold text-[#005756]">
            {Math.max(0, financialGap).toLocaleString('en-US')}{' '}
            <span className="text-xs font-medium text-slate-500">ج.م</span>
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/70 p-3.5 space-y-2">
          <span className="text-xs text-slate-500 block">درجة الأولوية</span>
          <CasePriorityBadge level={finalPriority} />
        </div>
      </div>

      {unansweredQuestions.length > 0 && (
        <section aria-label="أسئلة غير مجابة" className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold text-slate-800">
              أسئلة غير مجابة ({unansweredQuestions.length})
            </h3>
            <span className="text-[11px] text-slate-500">اضغط للاستكمال</span>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/70 divide-y divide-slate-100 overflow-hidden">
            {unansweredQuestions.map(({ question, index }) => (
              <button
                key={question.id}
                type="button"
                onClick={() => onEditQuestion(index)}
                className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-right hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-slate-800 truncate">
                    {question.label}
                  </span>
                  <span className="block text-[11px] text-slate-500 mt-0.5">
                    {question.section} · ناقص
                  </span>
                </div>
                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#005756] shrink-0">
                  <span>تعديل</span>
                  <ChevronLeft size={14} aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {answeredItems.length > 0 && (
        <section aria-label="الإجابات المسجلة" className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold text-slate-800">
              الإجابات المسجلة ({answeredItems.length})
            </h3>
            <span className="text-[11px] text-slate-500">اضغط للتعديل</span>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/70 divide-y divide-slate-100 overflow-hidden">
            {answeredItems.map(({ question, index, preview }) => (
              <button
                key={question.id}
                type="button"
                onClick={() => onEditQuestion(index)}
                className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-right hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <span className="block text-[11px] text-slate-500 truncate">
                    {question.label}
                  </span>
                  <span className="block text-xs font-semibold text-slate-800 truncate mt-0.5">
                    {preview}
                  </span>
                </div>
                <ChevronLeft size={15} className="text-slate-400 shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
