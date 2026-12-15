'use client';

import React, { useMemo } from 'react';
import { Check, ClipboardCheck, X } from 'lucide-react';
import type { Question } from '@/lib/researcher/intake-engine';
import { groupSurveyQuestions } from './survey-progress-helper';
import { MobileBottomSheet } from './mobile-bottom-sheet';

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
  const groups = useMemo(
    () => groupSurveyQuestions(questions, answeredIds),
    [questions, answeredIds]
  );

  const headerContent = (
    <div className="pt-1 pb-3 px-4 border-b border-slate-100">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">أقسام وخطوات الاستمارة</h3>
          <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
            مكتمل {answeredIds.size} من {questions.length}
          </p>
        </div>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onClose}
          aria-label="إغلاق الفهرس"
          className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
        >
          <X size={17} aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  return (
    <MobileBottomSheet
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="فهرس خطوات الاستمارة"
      header={headerContent}
      bodyClassName="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3 space-y-4"
    >
      {groups.map((group) => (
        <div key={group.section} className="space-y-1.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-[#005756]">
              {group.sectionNumber}. {group.section}
            </span>
            <span className="text-[11px] font-medium text-slate-400 tabular-nums">
              {group.doneCount} من {group.totalCount}
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white divide-y divide-slate-100 overflow-hidden">
            {group.items.map(({ question, index }) => {
              const isDone = answeredIds.has(question.id);
              const isCurrent = !isReviewMode && index === currentIndex;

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
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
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

                  {isDone ? (
                    <span className="text-[11px] font-semibold text-[#005756] shrink-0 whitespace-nowrap">
                      مكتمل
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-semibold shrink-0 whitespace-nowrap">
                      ناقص
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}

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
    </MobileBottomSheet>
  );
}
