'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, Save, Send } from 'lucide-react';
import { Answers, buildQuestions, Question, suggestPriority } from '@/lib/researcher/intake-engine';
import { CaseStatus, PriorityLevel } from '@/types/field-case';
import { CasePriorityBadge } from './case-priority-badge';
import { QuestionField } from './question-field';

export interface IntakeViewProps {
  initialAnswers?: Answers;
  caseId?: string;
  onSaveDraft: (answers: Answers) => void;
  onSubmitReview: (answers: Answers, priority: PriorityLevel, financialGap: number) => void;
  onBack?: () => void;
  hideHeader?: boolean;
}

const isFilled = (val: unknown): boolean => {
  if (val === null || val === undefined || val === '') return false;
  if (Array.isArray(val)) return val.some((item) => String(item).trim().length > 0);
  if (typeof val === 'object') return Object.keys(val).length > 0;
  return true;
};

export function IntakeView({
  initialAnswers,
  caseId,
  onSaveDraft,
  onSubmitReview,
  onBack,
  hideHeader = false,
}: IntakeViewProps) {
  const [answers, setAnswers] = useState<Answers>(() => initialAnswers ?? {});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [skippedKeys, setSkippedKeys] = useState<string[]>([]);
  const [isReviewMode, setIsReviewMode] = useState(false);

  const questions = useMemo(() => buildQuestions(answers), [answers]);
  const safeIndex = Math.min(currentIndex, Math.max(0, questions.length - 1));
  const currentQuestion: Question | undefined = questions[safeIndex];

  const progressPercent = useMemo(() => {
    if (questions.length === 0) return 0;
    if (isReviewMode) return 100;
    return Math.round(((safeIndex + 1) / questions.length) * 100);
  }, [isReviewMode, questions.length, safeIndex]);

  const { priority: suggestedPriority, gap } = useMemo(() => suggestPriority(answers), [answers]);
  const finalPriority = (
    typeof answers.priority === 'number' && answers.priority >= 1 && answers.priority <= 5
      ? answers.priority
      : suggestedPriority
  ) as PriorityLevel;

  const answeredCount = useMemo(
    () => questions.filter((q) => isFilled(answers[q.id])).length,
    [answers, questions]
  );

  const handleAnswerChange = useCallback((key: string, val: unknown) => {
    setAnswers((prev) => ({ ...prev, [key]: val }));
    if (isFilled(val)) {
      setSkippedKeys((prev) => prev.filter((k) => k !== key));
    }
  }, []);

  const advanceStep = useCallback(() => {
    if (safeIndex + 1 >= questions.length) setIsReviewMode(true);
    else setCurrentIndex(safeIndex + 1);
  }, [questions.length, safeIndex]);

  const handlePrevious = useCallback(() => {
    if (isReviewMode) {
      setIsReviewMode(false);
      return;
    }
    if (safeIndex > 0) {
      setCurrentIndex(safeIndex - 1);
      return;
    }
    onBack?.();
  }, [isReviewMode, onBack, safeIndex]);

  const handleSkip = useCallback(() => {
    if (!currentQuestion) return;
    setSkippedKeys((prev) => (prev.includes(currentQuestion.id) ? prev : [...prev, currentQuestion.id]));
    advanceStep();
  }, [advanceStep, currentQuestion]);

  const handleSaveAndContinue = useCallback(() => {
    if (!currentQuestion) return;
    setSkippedKeys((prev) => prev.filter((k) => k !== currentQuestion.id));
    advanceStep();
  }, [advanceStep, currentQuestion]);

  const targetStatus = skippedKeys.length === 0 ? CaseStatus.UnderReview : CaseStatus.NeedsCompletion;

  return (
    <div dir="rtl" data-case-id={caseId} className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between">
      <div>
        {!hideHeader && (
          <header className="sticky top-0 z-30 h-12 bg-white/85 backdrop-blur-md border-b border-slate-200/70 flex flex-col justify-between">
            <div className="flex-1 px-3 flex items-center justify-between gap-2 min-h-0">
              <button
                type="button"
                onClick={handlePrevious}
                aria-label="رجوع"
                className="w-9 h-9 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-700 transition-all duration-150 ease-out active:scale-95 cursor-pointer select-none shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25"
              >
                <ChevronRight size={20} aria-hidden="true" />
              </button>

              <span className="flex-1 min-w-0 text-center text-sm font-bold text-slate-800 truncate">
                {isReviewMode ? 'مراجعة الاستمارة' : (currentQuestion?.section ?? 'استمارة البحث')}
              </span>

              <span className="tabular-nums text-xs font-bold text-[#005756] min-w-[36px] text-left shrink-0">
                {isReviewMode ? '100%' : `${safeIndex + 1}/${questions.length}`}
              </span>
            </div>

            <progress
              value={progressPercent}
              max={100}
              aria-label={`نسبة التقدم ${progressPercent}%`}
              className="block w-full h-0.5 appearance-none bg-slate-100 [&::-webkit-progress-bar]:bg-slate-100 [&::-webkit-progress-value]:bg-[#005756] [&::-webkit-progress-value]:transition-all [&::-webkit-progress-value]:duration-300 [&::-moz-progress-bar]:bg-[#005756]"
            />
          </header>
        )}

        {/* Main Content */}
        <main className="px-4 py-5 pb-24">
          {isReviewMode ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-white border border-slate-200/80 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={18} className="text-[#005756] shrink-0" aria-hidden="true" />
                    <h2 className="text-base font-bold text-slate-900">مراجعة الاستمارة قبل الإرسال</h2>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-lg bg-slate-100/70 backdrop-blur-xs border border-slate-200/60 text-slate-700 text-[11px] font-semibold whitespace-nowrap">
                    {targetStatus}
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  تأكد من صحة البيانات قبل الحفظ أو الإرسال للمراجعة.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-white border border-slate-200/80 p-4 space-y-1">
                  <span className="text-xs text-slate-500 block">الأسئلة المجابة</span>
                  <p className="tabular-nums text-xl font-bold text-slate-900">
                    {answeredCount}{' '}
                    <span className="text-xs font-medium text-slate-400">/ {questions.length}</span>
                  </p>
                </div>

                <div className="rounded-xl bg-white border border-slate-200/80 p-4 space-y-1">
                  <span className="text-xs text-slate-500 flex items-center gap-1">
                    <AlertCircle size={13} className="text-slate-400" aria-hidden="true" />
                    <span>المتخطاة</span>
                  </span>
                  <p className="tabular-nums text-xl font-bold text-slate-900">
                    {skippedKeys.length}
                  </p>
                </div>

                <div className="rounded-xl bg-white border border-slate-200/80 p-4 space-y-1">
                  <span className="text-xs text-slate-500 block">العجز الشهري (الفجوة)</span>
                  <p className="tabular-nums text-lg font-bold text-slate-900">
                    {gap.toLocaleString('en-US')}{' '}
                    <span className="text-xs font-medium text-slate-500">ج.م</span>
                  </p>
                </div>

                <div className="rounded-xl bg-white border border-slate-200/80 p-4 space-y-2">
                  <span className="text-xs text-slate-500 block">درجة الأولوية</span>
                  <CasePriorityBadge level={finalPriority} />
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSaveDraft(answers)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform duration-150 ease-out active:scale-[0.97] select-none cursor-pointer whitespace-nowrap"
              >
                <Save size={16} className="text-slate-400" aria-hidden="true" />
                <span>حفظ كمسودة</span>
              </button>
            </div>
          ) : (
            currentQuestion && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="tabular-nums font-medium">
                      {currentQuestion.required ? 'مطلوب' : 'اختياري'}
                    </span>
                    <button
                      type="button"
                      onClick={handleSkip}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      تخطي مؤقتاً
                    </button>
                  </div>
                  <h1 className="text-lg font-bold text-slate-900 leading-snug">
                    {currentQuestion.label}
                  </h1>
                </div>

                <QuestionField
                  question={currentQuestion}
                  value={answers[currentQuestion.id]}
                  onChange={(val) => handleAnswerChange(currentQuestion.id, val)}
                />
              </div>
            )
          )}
        </main>
      </div>

      {/* Bottom Sticky Action Bar (Single-line 48px buttons) */}
      <footer className="sticky bottom-0 z-20 bg-white/85 backdrop-blur-md border-t border-slate-200/80 px-4 py-3">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handlePrevious}
            className="min-h-[48px] px-4 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-transform duration-150 ease-out active:scale-[0.97] select-none cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25"
          >
            <ArrowRight size={16} aria-hidden="true" />
            <span>السابق</span>
          </button>

          {isReviewMode ? (
            <button
              type="button"
              onClick={() => onSubmitReview(answers, finalPriority, gap)}
              className="min-h-[48px] px-4 rounded-xl bg-[#005756] hover:bg-[#004746] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-transform duration-150 ease-out active:scale-[0.97] select-none cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30"
            >
              <Send size={15} aria-hidden="true" />
              <span>إرسال للمراجعة</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSaveAndContinue}
              className="min-h-[48px] px-4 rounded-xl bg-[#005756] hover:bg-[#004746] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-transform duration-150 ease-out active:scale-[0.97] select-none cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30"
            >
              <span>التالي</span>
              <ArrowLeft size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
