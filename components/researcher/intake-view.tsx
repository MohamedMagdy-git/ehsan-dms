'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, Send, X } from 'lucide-react';
import { formatCaseCode } from '@/lib/case-code';
import { Answers, buildQuestions, Question, suggestPriority } from '@/lib/researcher/intake-engine';
import { parseGpsPoint, type ResearcherGpsPoint } from '@/lib/researcher/case-mappers';
import { clearResearcherDraft, readResearcherDraft, saveResearcherDraft } from '@/lib/researcher/offline-queue';
import { getMultiSelectHelperText } from '@/lib/researcher/question-option-meta';
import type { PriorityLevel } from '@/types/field-case';
import { CloseConfirmModal } from './close-confirm-modal';
import { IntakeReviewStep } from './intake-review-step';
import { IntakeStepsDrawer } from './intake-steps-drawer';
import { IntakeSuccessScreen } from './intake-success-screen';
import { QuestionField } from './question-field';
import { isAnswerFilled } from './survey-progress-helper';

export interface IntakeSubmitMeta {
  skippedCount: number;
  totalQuestions: number;
}

export interface IntakeSubmitResult {
  caseCode: string;
  isOffline: boolean;
  headName?: string;
}

export interface IntakeDraftMeta {
  currentIndex: number;
  skippedKeys: string[];
}

export interface IntakeViewProps {
  initialAnswers?: Answers;
  initialStepIndex?: number;
  caseId?: string;
  onSaveDraft: (answers: Answers, meta?: IntakeDraftMeta) => void;
  onDiscardDraft?: (caseId?: string) => boolean | void;
  onSubmitReview: (answers: Answers, priority: PriorityLevel, financialGap: number, meta: IntakeSubmitMeta) => IntakeSubmitResult | void;
  onStartNewCase?: () => void;
  onReturnHome?: () => void;
  onBack?: () => void;
  hideHeader?: boolean;
}

export function IntakeView({
  initialAnswers,
  initialStepIndex,
  caseId,
  onSaveDraft,
  onDiscardDraft,
  onSubmitReview,
  onStartNewCase,
  onReturnHome,
  onBack,
  hideHeader = false,
}: IntakeViewProps) {
  const initialDraft = useMemo(() => readResearcherDraft(caseId), [caseId]);
  const [answers, setAnswers] = useState<Answers>(() =>
    initialDraft ? { ...(initialAnswers ?? {}), ...initialDraft.answers } : { ...(initialAnswers ?? {}) }
  );
  const [currentIndex, setCurrentIndex] = useState<number>(() =>
    typeof initialStepIndex === 'number' && initialStepIndex >= 0
      ? initialStepIndex
      : (initialDraft?.currentIndex ?? 0)
  );
  const [skippedStepIds, setSkippedStepIds] = useState<Set<string>>(
    () => new Set(initialDraft?.skippedKeys ?? [])
  );
  const skippedKeys = useMemo(() => Array.from(skippedStepIds), [skippedStepIds]);
  const [isExistingOrDraft, setIsExistingOrDraft] = useState<boolean>(() =>
    Boolean(
      caseId ||
        (initialDraft &&
          (Object.values(initialDraft.answers).some(isAnswerFilled) ||
            initialDraft.skippedKeys.length > 0)) ||
        (initialAnswers && Object.values(initialAnswers).some(isAnswerFilled))
    )
  );
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [returnToReview, setReturnToReview] = useState(false);
  const [isStepsDrawerOpen, setIsStepsDrawerOpen] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<IntakeSubmitResult | null>(null);

  const questions = useMemo(() => buildQuestions(answers), [answers]);
  const safeIndex = Math.min(currentIndex, Math.max(0, questions.length - 1));
  const currentQuestion: Question | undefined = questions[safeIndex];
  const totalSteps = questions.length + 1;
  const currentStepNumber = isReviewMode ? totalSteps : safeIndex + 1;
  const progressPercent = totalSteps > 0 ? Math.round((currentStepNumber / totalSteps) * 100) : 0;
  const hasAnyInput = useMemo(() => Object.values(answers).some((v) => isAnswerFilled(v)), [answers]);

  const autoSaveTimerRef = useRef<number | null>(null);
  const suppressAutoSaveRef = useRef(false);

  const cancelPendingAutoSave = useCallback(() => {
    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
  }, []);

  // Auto-save per-case draft to localStorage
  useEffect(() => {
    if (!hasAnyInput || submittedResult || suppressAutoSaveRef.current) return;
    cancelPendingAutoSave();
    autoSaveTimerRef.current = window.setTimeout(() => {
      autoSaveTimerRef.current = null;
      if (!suppressAutoSaveRef.current) {
        saveResearcherDraft(caseId, { answers, currentIndex: safeIndex, skippedKeys });
      }
    }, 300);
    return cancelPendingAutoSave;
  }, [answers, cancelPendingAutoSave, caseId, hasAnyInput, safeIndex, skippedKeys, submittedResult]);

  const { priority: suggestedPriority, gap } = useMemo(() => suggestPriority(answers), [answers]);
  const finalPriority = (
    typeof answers.priority === 'number' && answers.priority >= 1 && answers.priority <= 5 ? answers.priority : suggestedPriority
  ) as PriorityLevel;

  const answeredIds = useMemo(() => new Set(questions.filter((q) => isAnswerFilled(answers[q.id])).map((q) => q.id)), [answers, questions]);
  const unansweredQuestions = useMemo(
    () => questions.map((question, index) => ({ question, index })).filter(({ question }) => !answeredIds.has(question.id)),
    [answeredIds, questions]
  );
  const missingCount = unansweredQuestions.length;
  const isCurrentAnswered = Boolean(currentQuestion && isAnswerFilled(answers[currentQuestion.id]));
  const isCurrentBlocked = Boolean(!isReviewMode && !isCurrentAnswered);
  const isCurrentSkipped = Boolean(currentQuestion && skippedStepIds.has(currentQuestion.id));
  const badgeStatus: 'complete' | 'missing' | null = isCurrentAnswered
    ? 'complete'
    : isExistingOrDraft || isCurrentSkipped
      ? 'missing'
      : null;

  const handleAnswerChange = useCallback((key: string, val: unknown) => {
    setAnswers((prev) => ({ ...prev, [key]: val }));
    if (isAnswerFilled(val)) {
      setSkippedStepIds((prev) => {
        if (!prev.has(key)) return prev;
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  }, []);

  const handleGpsChange = useCallback((gps: ResearcherGpsPoint | undefined) => setAnswers((prev) => ({ ...prev, gps_location: gps })), []);
  const handleRequestClose = useCallback(() => { if (hasAnyInput) setShowCloseConfirm(true); else onBack?.(); }, [hasAnyInput, onBack]);

  const advanceStep = useCallback(() => {
    if (returnToReview) { setReturnToReview(false); setIsReviewMode(true); return; }
    if (safeIndex + 1 >= questions.length) setIsReviewMode(true);
    else setCurrentIndex(safeIndex + 1);
  }, [questions.length, returnToReview, safeIndex]);

  const handlePrevious = useCallback(() => {
    if (isReviewMode) { setIsReviewMode(false); setReturnToReview(false); return; }
    if (returnToReview) { setReturnToReview(false); setIsReviewMode(true); return; }
    if (safeIndex > 0) setCurrentIndex(safeIndex - 1);
  }, [isReviewMode, returnToReview, safeIndex]);

  const handleSkip = useCallback(() => {
    if (!currentQuestion) return;
    setSkippedStepIds((prev) => {
      if (prev.has(currentQuestion.id)) return prev;
      const next = new Set(prev);
      next.add(currentQuestion.id);
      return next;
    });
    advanceStep();
  }, [advanceStep, currentQuestion]);

  const handleSaveAndContinue = useCallback(() => {
    if (!currentQuestion || isCurrentBlocked) return;
    setSkippedStepIds((prev) => {
      if (!prev.has(currentQuestion.id)) return prev;
      const next = new Set(prev);
      next.delete(currentQuestion.id);
      return next;
    });
    advanceStep();
  }, [advanceStep, currentQuestion, isCurrentBlocked]);

  const handleEditFromReview = useCallback((index: number) => {
    setCurrentIndex(index);
    setIsReviewMode(false);
    setReturnToReview(true);
  }, []);

  const handleSaveAndExit = useCallback(() => {
    suppressAutoSaveRef.current = true;
    cancelPendingAutoSave();
    setShowCloseConfirm(false);
    onSaveDraft(answers, { currentIndex: safeIndex, skippedKeys });
  }, [answers, cancelPendingAutoSave, onSaveDraft, safeIndex, skippedKeys]);

  const handleDiscardAndExit = useCallback(() => {
    suppressAutoSaveRef.current = true;
    cancelPendingAutoSave();
    clearResearcherDraft(caseId);
    setShowCloseConfirm(false);
    const handledNavigation = onDiscardDraft?.(caseId);
    if (!handledNavigation) onBack?.();
  }, [cancelPendingAutoSave, caseId, onBack, onDiscardDraft]);

  const handleSubmitFinal = useCallback(() => {
    if (missingCount > 0) return;
    suppressAutoSaveRef.current = true;
    cancelPendingAutoSave();
    clearResearcherDraft(caseId);
    const result = onSubmitReview(answers, finalPriority, gap, { skippedCount: missingCount, totalQuestions: questions.length });
    const fallbackHead = typeof answers.head_name === 'string' ? answers.head_name.trim() : '';
    const isOffline = result?.isOffline ?? (typeof navigator !== 'undefined' && !navigator.onLine);
    setSubmittedResult({ caseCode: result?.caseCode ?? formatCaseCode(caseId), isOffline, headName: result?.headName ?? fallbackHead });
  }, [answers, cancelPendingAutoSave, caseId, finalPriority, gap, missingCount, onSubmitReview, questions.length]);

  const handleStartNewCase = useCallback(() => {
    suppressAutoSaveRef.current = false;
    cancelPendingAutoSave();
    clearResearcherDraft(caseId);
    clearResearcherDraft(undefined);
    setAnswers({});
    setCurrentIndex(0);
    setSkippedStepIds(new Set());
    setIsExistingOrDraft(false);
    setIsReviewMode(false);
    setReturnToReview(false);
    setIsStepsDrawerOpen(false);
    setSubmittedResult(null);
    onStartNewCase?.();
  }, [cancelPendingAutoSave, caseId, onStartNewCase]);

  const handleReturnHome = useCallback(() => { if (onReturnHome) onReturnHome(); else onBack?.(); }, [onBack, onReturnHome]);

  if (submittedResult) {
    return (
      <IntakeSuccessScreen
        headName={submittedResult.headName}
        caseCode={submittedResult.caseCode}
        isOffline={submittedResult.isOffline}
        onStartNewCase={handleStartNewCase}
        onReturnHome={handleReturnHome}
      />
    );
  }

  const activeSectionLabel = isReviewMode ? 'مراجعة الدراسة' : (currentQuestion?.section ?? 'الاستمارة');
  const showPreviousButton = isReviewMode || returnToReview || safeIndex > 0;
  const isMultiChoice = currentQuestion?.type === 'multi' || currentQuestion?.type === 'grid';
  const primaryDisabled = isReviewMode ? missingCount > 0 : isCurrentBlocked;

  return (
    <div dir="rtl" data-case-id={caseId} className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between">
      <div>
        {!hideHeader && (
          <header className="sticky top-0 z-30 bg-white border-b border-slate-100">
            <div className="h-14 px-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={handleRequestClose}
                  aria-label="إغلاق الاستمارة"
                  className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25"
                >
                  <X size={18} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsStepsDrawerOpen(true)}
                  aria-label="فتح فهرس الخطوات والأقسام"
                  className="h-9 px-2.5 rounded-xl hover:bg-slate-50 text-slate-700 inline-flex items-center gap-1 text-xs font-bold tabular-nums whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25"
                >
                  <span>الخطوة {currentStepNumber} من {totalSteps}</span>
                  <ChevronDown size={14} className="text-slate-400" aria-hidden="true" />
                </button>
              </div>

              <span
                key={activeSectionLabel}
                className="rounded-full bg-[#005756]/[0.08] text-[#005756] px-3 py-1 text-[11px] font-bold truncate max-w-[128px] shrink-0 animate-in fade-in zoom-in-95 duration-300 ease-out motion-reduce:animate-none"
              >
                {activeSectionLabel}
              </span>
            </div>

            <div className="mx-4 mb-2.5 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#005756] rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </header>
        )}

        <main className="px-4 py-5 pb-28">
          {isReviewMode ? (
            <IntakeReviewStep
              questions={questions}
              answers={answers}
              answeredCount={answeredIds.size}
              unansweredQuestions={unansweredQuestions}
              missingCount={missingCount}
              financialGap={gap}
              finalPriority={finalPriority}
              onEditQuestion={handleEditFromReview}
            />
          ) : (
            currentQuestion && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs min-h-[20px]">
                    {badgeStatus ? (
                      <span
                        key={badgeStatus}
                        className={`inline-flex items-center h-5 animate-in fade-in zoom-in-95 duration-200 ease-out motion-reduce:animate-none ${
                          badgeStatus === 'complete'
                            ? 'font-semibold text-[#005756]'
                            : 'font-medium text-amber-700'
                        }`}
                      >
                        {badgeStatus === 'complete' ? 'مكتمل' : 'ناقص'}
                      </span>
                    ) : (
                      <span aria-hidden="true" className="inline-block h-5" />
                    )}
                    {!isCurrentAnswered && (
                      <button
                        type="button"
                        onClick={handleSkip}
                        className="inline-flex items-center h-5 text-xs font-semibold text-slate-500 hover:text-[#005756] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        تخطي مؤقتاً
                      </button>
                    )}
                  </div>
                  <h1 className="text-lg font-bold text-slate-900 leading-snug">{currentQuestion.label}</h1>
                  {isMultiChoice && <p className="text-xs text-slate-500">{getMultiSelectHelperText(currentQuestion.id)}</p>}
                </div>

                <QuestionField
                  question={currentQuestion}
                  value={answers[currentQuestion.id]}
                  onChange={(val) => handleAnswerChange(currentQuestion.id, val)}
                  gpsLocation={parseGpsPoint(answers.gps_location)}
                  onGpsChange={handleGpsChange}
                  suggestedPriority={suggestedPriority}
                  financialGap={gap}
                />
              </div>
            )
          )}
        </main>
      </div>

      <footer className="sticky bottom-0 z-20 bg-white border-t border-slate-100 px-4 py-3 space-y-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={primaryDisabled}
            onClick={isReviewMode ? handleSubmitFinal : handleSaveAndContinue}
            className={`flex-1 h-12 px-4 rounded-2xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              primaryDisabled ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-[#005756] hover:bg-[#004746] text-white cursor-pointer'
            }`}
          >
            {isReviewMode ? (
              <>
                <Send size={15} aria-hidden="true" />
                <span>إرسال الدراسة للمراجعة</span>
              </>
            ) : (
              <>
                <span>{returnToReview ? 'حفظ والعودة للمراجعة' : 'حفظ ومتابعة'}</span>
                {!returnToReview && <ArrowLeft size={16} aria-hidden="true" />}
              </>
            )}
          </button>

          {showPreviousButton && (
            <button
              type="button"
              onClick={handlePrevious}
              className="h-12 px-5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-sm font-semibold inline-flex items-center justify-center transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>السابق</span>
            </button>
          )}
        </div>

        {isReviewMode && missingCount > 0 && (
          <button
            type="button"
            onClick={handleSaveAndExit}
            className="w-full h-11 px-4 rounded-2xl border border-[#005756]/30 bg-white hover:bg-slate-50 text-[#005756] text-sm font-bold inline-flex items-center justify-center transition-colors cursor-pointer whitespace-nowrap"
          >
            حفظ كمسودة
          </button>
        )}
      </footer>

      <IntakeStepsDrawer
        isOpen={isStepsDrawerOpen}
        questions={questions}
        answeredIds={answeredIds}
        currentIndex={safeIndex}
        isReviewMode={isReviewMode}
        onSelectQuestion={(idx) => { setReturnToReview(false); setIsReviewMode(false); setCurrentIndex(idx); }}
        onSelectReview={() => { setReturnToReview(false); setIsReviewMode(true); }}
        onClose={() => setIsStepsDrawerOpen(false)}
      />

      <CloseConfirmModal
        isOpen={showCloseConfirm}
        currentStep={currentStepNumber}
        totalSteps={totalSteps}
        onSaveAndExit={handleSaveAndExit}
        onContinue={() => setShowCloseConfirm(false)}
        onDiscardAndExit={handleDiscardAndExit}
      />
    </div>
  );
}
