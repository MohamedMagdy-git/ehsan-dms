'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { IhsanLogo } from '@/components/ui/ihsan-logo';
import {
  DeliverySlideCard,
  FollowUpNotesSlideCard,
  OfflineDraftSlideCard,
  SmartSurveySlideCard,
} from '@/components/researcher/onboarding-tour-slides';

export interface ResearcherOnboardingProps {
  mode?: 'first-launch' | 'replay';
  onComplete: () => void;
}

interface OnboardingSlide {
  id: string;
  title: string;
  description: string;
  renderPreview: () => React.ReactNode;
}

const SLIDES: OnboardingSlide[] = [
  {
    id: 'smart-survey',
    title: 'استمارة ذكية بتمشي معاك في الزيارة',
    description:
      'سجّل بيانات الأسرة خطوة بخطوة، والتطبيق هيفتحلك بس الأسئلة اللي تخص حالتها، وتقدر تتخطى أي بند مؤقتاً من غير ما تتعطل.',
    renderPreview: () => <SmartSurveySlideCard />,
  },
  {
    id: 'offline-drafts',
    title: 'شغلك محفوظ حتى لو الإنترنت قطع',
    description:
      'إجاباتك والمرفقات بتتحفظ تلقائياً على جهازك كمسودة، وأي دراسة تبعتها بدون شبكة بتتزامن تلقائياً فور عودة الاتصال.',
    renderPreview: () => <OfflineDraftSlideCard />,
  },
  {
    id: 'followup-notes',
    title: 'تابع حالة الملف ورد على الإدارة',
    description:
      'اعرف حالة كل ملف أول بأول، واستقبل ملاحظات فريق المراجعة ورد عليها مباشرة من نفس الشاشة.',
    renderPreview: () => <FollowUpNotesSlideCard />,
  },
  {
    id: 'delivery',
    title: 'أكّد تسليم المساعدة بضغطة واحدة',
    description:
      'من تبويب «التسليم» راجع طريقة الصرف وأكّد تسليم المساعدة للأسرة بتاريخ اليوم حتى لو بدون إنترنت.',
    renderPreview: () => <DeliverySlideCard />,
  },
];

const SWIPE_THRESHOLD_PX = 45;

export function ResearcherOnboarding({
  mode = 'first-launch',
  onComplete,
}: ResearcherOnboardingProps) {
  const isReplay = mode === 'replay';
  const reduced = useReducedMotion();

  const [step, setStep] = useState(0);
  // 1 = moving forward (RTL: card exits right +48, next enters from left -48)
  // -1 = moving backward (RTL: card exits left -48, prev enters from right +48)
  const [direction, setDirection] = useState<1 | -1>(1);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const isLastStep = step === SLIDES.length - 1;
  const currentSlide = SLIDES[step];

  const goToStep = useCallback(
    (targetIndex: number) => {
      if (targetIndex < 0 || targetIndex >= SLIDES.length || targetIndex === step) return;
      setDirection(targetIndex > step ? 1 : -1);
      setStep(targetIndex);
    },
    [step]
  );

  const handleNext = useCallback(() => {
    if (isLastStep) {
      onComplete();
      return;
    }
    setDirection(1);
    setStep((prev) => Math.min(SLIDES.length - 1, prev + 1));
  }, [isLastStep, onComplete]);

  const handlePrev = useCallback(() => {
    if (step === 0) return;
    setDirection(-1);
    setStep((prev) => Math.max(0, prev - 1));
  }, [step]);

  useEffect(() => {
    if (!isReplay || typeof window === 'undefined') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onComplete();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isReplay, onComplete]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    const startY = touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    const touch = e.changedTouches[0];
    if (startX === null || startY === null || !touch) return;

    const deltaX = touch.clientX - startX;
    const deltaY = touch.clientY - startY;

    // Ignore vertical scrolling gestures
    if (Math.abs(deltaX) < SWIPE_THRESHOLD_PX || Math.abs(deltaX) <= Math.abs(deltaY)) {
      return;
    }

    // RTL natural paging:
    // Finger drags right (deltaX > 0) -> current card follows right, next card enters from left
    // Finger drags left (deltaX < 0) -> current card follows left, previous card enters from right
    if (deltaX > 0 && step < SLIDES.length - 1) {
      setDirection(1);
      setStep((prev) => prev + 1);
    } else if (deltaX < 0 && step > 0) {
      handlePrev();
    }
  };

  const slideVariants = {
    enter: (dir: 1 | -1) => ({
      opacity: 0,
      x: reduced ? 0 : dir === 1 ? -44 : 44,
    }),
    center: {
      opacity: 1,
      x: 0,
    },
    exit: (dir: 1 | -1) => ({
      opacity: 0,
      x: reduced ? 0 : dir === 1 ? 44 : -44,
    }),
  };

  return (
    <div
      dir="rtl"
      role={isReplay ? 'dialog' : undefined}
      aria-modal={isReplay ? 'true' : undefined}
      aria-label="جولة تعريفية بالتطبيق"
      className="min-h-dvh w-full bg-white flex flex-col"
    >
      <div className="w-full max-w-md mx-auto flex-1 flex flex-col justify-between px-5 pt-5 pb-7">
        {/* Top Bar: Quiet Logo + Skip/Close */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#005756] text-white flex items-center justify-center shrink-0">
              <IhsanLogo variant="white" className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-800">منظومة إحسان</span>
          </div>

          <button
            type="button"
            onClick={onComplete}
            className="h-9 px-3 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {isReplay ? 'إغلاق' : 'تخطي'}
          </button>
        </header>

        {/* Interactive Swipeable Center Content */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="flex-1 flex flex-col justify-center py-6 overflow-hidden select-none touch-pan-y"
        >
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={currentSlide.id}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={
                reduced
                  ? { duration: 0.12 }
                  : { duration: 0.26, ease: [0.22, 1, 0.36, 1] }
              }
              className="space-y-6"
            >
              {/* Calm Showcase Canvas */}
              <motion.div
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  reduced
                    ? { duration: 0.1 }
                    : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
                }
                className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4 flex items-center justify-center min-h-[248px]"
              >
                {currentSlide.renderPreview()}
              </motion.div>

              {/* Staggered Slide Copy */}
              <div className="text-center px-2 space-y-2.5">
                <motion.h1
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    reduced
                      ? { duration: 0.1 }
                      : { duration: 0.24, delay: 0.07, ease: [0.22, 1, 0.36, 1] }
                  }
                  className="text-xl font-bold text-slate-900 leading-snug tracking-tight"
                >
                  {currentSlide.title}
                </motion.h1>
                <motion.p
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    reduced
                      ? { duration: 0.1 }
                      : { duration: 0.24, delay: 0.14, ease: [0.22, 1, 0.36, 1] }
                  }
                  className="text-sm text-slate-600 leading-relaxed"
                >
                  {currentSlide.description}
                </motion.p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom Navigation: Dots + Primary CTA */}
        <footer className="space-y-5 pt-2">
          <div
            role="tablist"
            aria-label="خطوات الجولة التعريفية"
            className="flex items-center justify-center gap-2"
          >
            {SLIDES.map((slide, idx) => {
              const active = idx === step;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`الشاشة ${idx + 1} من ${SLIDES.length}`}
                  onClick={() => goToStep(idx)}
                  className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${
                    active
                      ? 'w-7 bg-[#005756]'
                      : 'w-2 bg-slate-200 hover:bg-slate-300'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="w-full h-12 rounded-2xl bg-[#005756] hover:bg-[#004746] active:scale-[0.99] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span>{isLastStep ? 'فهمت، ابدأ الآن' : 'التالي'}</span>
            {!isLastStep && <ArrowLeft size={16} aria-hidden="true" />}
          </button>
        </footer>
      </div>
    </div>
  );
}
