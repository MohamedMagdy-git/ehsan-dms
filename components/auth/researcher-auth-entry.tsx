'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { IhsanLogo } from '@/components/ui/ihsan-logo';
import {
  hasSeenResearcherOnboarding,
  markResearcherOnboardingSeen,
} from '@/lib/researcher/onboarding-storage';
import {
  QuranicVerseBanner,
  ResearcherCalmBackdrop,
} from './researcher-calm-backdrop';
import { ResearcherOnboarding } from './researcher-onboarding';
import { ResearcherLoginView } from './researcher-login-view';

type EntryStage = 'splash' | 'onboarding' | 'login';

export function ResearcherAuthEntry() {
  const reduced = useReducedMotion();
  const [stage, setStage] = useState<EntryStage>(() =>
    hasSeenResearcherOnboarding() ? 'login' : 'splash'
  );

  useEffect(() => {
    if (stage !== 'splash') return;
    const delayMs = reduced ? 450 : 1100;
    const timer = window.setTimeout(() => {
      setStage('onboarding');
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [stage, reduced]);

  const handleCompleteOnboarding = useCallback(() => {
    markResearcherOnboardingSeen();
    setStage('login');
  }, []);

  return (
    <AnimatePresence mode="wait">
      {stage === 'splash' && (
        <motion.div
          key="researcher-splash"
          dir="rtl"
          initial={reduced ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
          transition={{ duration: reduced ? 0.12 : 0.3, ease: 'easeOut' }}
          className="relative min-h-dvh w-full bg-white flex items-center justify-center px-6 overflow-hidden"
        >
          <ResearcherCalmBackdrop glowPosition="center" />

          <motion.div
            initial={reduced ? false : { opacity: 0, scale: 0.94, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={reduced ? { duration: 0 } : { duration: 0.4, ease: 'easeOut' }}
            className="relative z-10 text-center space-y-4"
          >
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#005756] text-white flex items-center justify-center shadow-xs">
              <IhsanLogo variant="white" className="w-9 h-9" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                منظومة إحسان
              </h1>
              <QuranicVerseBanner variant="splash" />
            </div>
          </motion.div>
        </motion.div>
      )}

      {stage === 'onboarding' && (
        <motion.div
          key="researcher-onboarding"
          initial={reduced ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0.12 : 0.22, ease: 'easeOut' }}
        >
          <ResearcherOnboarding
            mode="first-launch"
            onComplete={handleCompleteOnboarding}
          />
        </motion.div>
      )}

      {stage === 'login' && (
        <motion.div
          key="researcher-login"
          initial={reduced ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0.12 : 0.22, ease: 'easeOut' }}
        >
          <ResearcherLoginView />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
