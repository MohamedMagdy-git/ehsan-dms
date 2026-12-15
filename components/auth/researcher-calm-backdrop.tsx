'use client';

import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { IhsanLogo } from '@/components/ui/ihsan-logo';

interface ResearcherCalmBackdropProps {
  glowPosition?: 'center' | 'top';
}

export function ResearcherCalmBackdrop({
  glowPosition = 'top',
}: ResearcherCalmBackdropProps) {
  const reduced = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Ultra-subtle #005756 geometric hairline grid fading gently toward edges */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,87,86,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,87,86,0.035)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_center,black_38%,transparent_80%)]" />

      {/* Slow-breathing Calm Ambient Glow behind logo/card */}
      <motion.div
        animate={
          reduced
            ? undefined
            : {
                scale: [1, 1.06, 1],
                opacity: [0.85, 1, 0.85],
              }
        }
        transition={
          reduced
            ? undefined
            : {
                duration: 9,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
        className={`absolute left-1/2 -translate-x-1/2 w-[22rem] h-[22rem] sm:w-[26rem] sm:h-[26rem] rounded-full bg-[radial-gradient(circle,rgba(0,87,86,0.065)_0%,rgba(0,87,86,0.03)_48%,transparent_72%)] blur-3xl ${
          glowPosition === 'center' ? 'top-1/2 -translate-y-1/2' : '-top-16'
        }`}
      />

      {/* Quiet corner watermark of IhsanLogo */}
      <div className="absolute -bottom-10 -left-10 w-56 h-56 opacity-[0.035]">
        <IhsanLogo variant="colored" className="w-full h-full" />
      </div>
    </div>
  );
}

interface QuranicVerseBannerProps {
  variant?: 'splash' | 'login';
}

export function QuranicVerseBanner({
  variant = 'login',
}: QuranicVerseBannerProps) {
  const isSplash = variant === 'splash';

  return (
    <div
      className={`inline-flex items-center justify-center gap-3 mx-auto ${
        isSplash ? 'pt-1' : 'pt-0.5'
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-px shrink-0 bg-[#005756]/20 ${isSplash ? 'w-10' : 'w-8'}`}
      />
      <p
        className={`font-quran [font-family:var(--font-amiri,'Amiri_Quran','Amiri',serif)] text-[#005756]/85 leading-relaxed tracking-normal ${
          isSplash ? 'text-xl sm:text-2xl font-normal' : 'text-base sm:text-lg font-normal'
        }`}
      >
        ﴿هَلْ جَزَاءُ الْإِحْسَانِ إِلَّا الْإِحْسَانُ﴾
      </p>
      <span
        aria-hidden="true"
        className={`h-px shrink-0 bg-[#005756]/20 ${isSplash ? 'w-10' : 'w-8'}`}
      />
    </div>
  );
}
