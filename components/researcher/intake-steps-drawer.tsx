'use client';

import React, { useMemo } from 'react';
import { Check, ClipboardCheck, X } from 'lucide-react';
import type { Question } from '@/lib/researcher/intake-engine';

export interface IntakeStepsDrawerProps {
  isOpen: boolean;
  questions: Question[];
  answeredIds: Set<string>;
  currentIndex: number;
  isReviewMode: boolean;
  onSelectQuestion: (index: number) => void;
  onSelectReview: () => void;
  onClose: () => void;
}

interface SectionGroup {
  section: string;
  items: Array<{ question: Question; index: number }>;
}

export function IntakeStepsDrawer({
  isOpen,
  questions,
  answeredIds,
  currentIndex,
  isReviewMode,
  onSelectQuestion,
  onSelectReview,
  onClose,
}: IntakeStepsDrawerProps) {
  const groups = useMemo<SectionGroup[]>(() => {
    const map = new Map<string, Array<{ question: Question; index: number }>>();
    questions.forEach((question, index) => {
      const existing = map.get(question.section);
      if (existing) existing.push({ question, index });
      else map.set(question.section, [{ question, index }]);
    });
    return Array.from(map.entries()).map(([section, items]) => ({ section, items }));
  }, [questions]);

  if (!isOpen) return null;

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="فهرس خطوات الاستمارة"
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-end justify-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[430px] max-h-[82vh] bg-white rounded-t-3xl border-t border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-2.5 pb-3 px-4 border-b border-slate-100 shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3" />
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">أقسام وخطوات الاستمارة</h3>
              <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                مكتمل {answeredIds.size} من {questions.length}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق الفهرس"
              className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center cursor-pointer"
            >
              <X size={17} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {groups.map((group, groupIdx) => {
            const groupDone = group.items.filter((i) => answeredIds.has(i.question.id)).length;
            return (
              <div key={group.section} className="space-y-1.5">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold text-[#005756]">
                    {groupIdx + 1}. {group.section}
                  </span>
                  <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                    {groupDone} / {group.items.length}
                  </span>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white divide-y divide-slate-100 overflow-hidden">
                  {group.items.map(({ question, index }) => {
                    const isDone = answeredIds.has(question.id);
                    const isCurrent = !isReviewMode && index === currentIndex;
                    const statusLabel = isDone ? 'مكتمل' : question.required ? 'مطلوب' : 'اختياري';
                    const statusTone = isDone
                      ? 'text-[#005756]'
                      : question.required
                        ? 'text-slate-700 font-semibold'
                        : 'text-slate-400';

                    return (
                      <button
                        key={question.id}
                        type="button"
                        onClick={() => {
                          onSelectQuestion(index);
                          onClose();
                        }}
                        className={`w-full min-h-[46px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-right transition-colors cursor-pointer ${
                          isCurrent ? 'bg-[#005756]/[0.06]' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-full text-[11px] font-bold tabular-nums flex items-center justify-center shrink-0 ${
                              isDone
                                ? 'bg-[#005756] text-white'
                                : isCurrent
                                  ? 'border-2 border-[#005756] text-[#005756] bg-white'
                                  : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {isDone ? <Check size={12} strokeWidth={2.8} /> : index + 1}
                          </span>
                          <span
                            className={`text-xs truncate ${
                              isCurrent ? 'font-bold text-[#005756]' : 'font-medium text-slate-800'
                            }`}
                          >
                            {question.label}
                          </span>
                        </div>

                        <span className={`text-[11px] shrink-0 whitespace-nowrap ${statusTone}`}>
                          {statusLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => {
              onSelectReview();
              onClose();
            }}
            className={`w-full min-h-[48px] px-4 py-3 rounded-2xl border flex items-center justify-between gap-2 text-right transition-colors cursor-pointer ${
              isReviewMode
                ? 'bg-[#005756]/[0.06] border-[#005756] text-[#005756]'
                : 'bg-slate-50 border-slate-200/80 text-slate-800 hover:bg-slate-100/70'
            }`}
          >
            <span className="inline-flex items-center gap-2 text-xs font-bold">
              <ClipboardCheck size={16} className="text-[#005756]" aria-hidden="true" />
              <span>مراجعة الدراسة والإرسال</span>
            </span>
            <span className="text-[11px] text-slate-500 tabular-nums">
              الخطوة {questions.length + 1}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
