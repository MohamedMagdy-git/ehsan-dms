import React from 'react';
import { IhsanLogo } from '@/components/ui/ihsan-logo';

interface BrandedSplashProps {
  fullScreen?: boolean;
}

export function BrandedSplash({ fullScreen = true }: BrandedSplashProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="جاري تهيئة منظومة إحسان"
      className={
        fullScreen
          ? 'fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--app-canvas)] px-4 select-none overflow-hidden'
          : 'w-full min-h-[calc(100dvh-11rem)] flex flex-col items-center justify-center px-4 select-none'
      }
    >
      <div className="flex flex-col items-center gap-3.5">
        <div className="w-14 h-14 rounded-2xl bg-[var(--brand-primary)] border border-[#006B6A]/25 flex items-center justify-center text-white shadow-sm animate-splash-pulse motion-reduce:animate-none">
          <IhsanLogo variant="white" className="w-8 h-8" />
        </div>
        <span className="inline-block py-0.5 text-xl font-bold tracking-tight leading-tight brand-splash-shimmer">
          منظومة إحسان
        </span>
      </div>
    </div>
  );
}
