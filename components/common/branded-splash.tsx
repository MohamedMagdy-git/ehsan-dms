import React from 'react';

const BRAND_ARC_PATH =
  'M232.21,1383.64C93.57,1023.47,267.89,738.16,660.45,732.71c285.91-4,636.09,28.9,721.48-420.19-306,298-599.84,90.91-966.34,191.27-448.79,122.92-570.8,649.36-183.38,879.85';
const BRAND_DOT_PATH =
  'M526.16,7.39C641.1-23.4,759.24,44.81,790,159.75S752.62,392.82,637.69,423.62s-233.08-37.4-263.88-152.34S411.22,38.19,526.16,7.39';

interface BrandedSplashProps {
  fullScreen?: boolean;
}

function SplashBrandLogo({ className }: { className: string }) {
  return (
    <svg
      viewBox="-60 -60 1502 1504"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="شعار منظومة إحسان"
      overflow="visible"
      className={`aspect-square shrink-0 overflow-visible text-white ${className}`}
    >
      <path d={BRAND_ARC_PATH} fill="#FFFFFF" fillRule="evenodd" />
      <path d={BRAND_DOT_PATH} fill="#FFFFFF" fillRule="evenodd" />
    </svg>
  );
}

function SplashWatermark({ className }: { className: string }) {
  return (
    <svg
      viewBox="-40 -40 1462 1464"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`pointer-events-none absolute opacity-[0.04] ${className}`}
    >
      <path d={BRAND_ARC_PATH} fill="#FFFFFF" fillRule="evenodd" />
      <path d={BRAND_DOT_PATH} fill="#FFFFFF" fillRule="evenodd" />
    </svg>
  );
}

export function BrandedSplash({ fullScreen = true }: BrandedSplashProps) {
  if (!fullScreen) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label="جاري تهيئة منظومة إحسان"
        className="w-full min-h-[calc(100dvh-11rem)] flex flex-col items-center justify-center px-4 select-none"
      >
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[var(--brand-primary)] border border-[#006B6A]/25 flex items-center justify-center text-white shadow-sm animate-splash-pulse motion-reduce:animate-none">
            <SplashBrandLogo className="w-7 h-7" />
          </div>
          <span className="inline-block py-0.5 text-lg font-bold tracking-tight leading-tight brand-splash-shimmer">
            منظومة إحسان
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="جاري تهيئة منظومة إحسان"
      className="fixed inset-0 z-[100] overflow-hidden select-none flex flex-col items-center justify-center bg-gradient-to-b from-[#003635] via-[#004A49] to-[#005756] px-4"
    >
      {/* Soft center radial glow behind the logo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,122,120,0.30)_0%,rgba(0,122,120,0.10)_32%,transparent_64%)]"
      />

      {/* Subtle top-right & bottom-left SVG brand watermarks */}
      <SplashWatermark className="-top-24 -right-24 w-[24rem] h-[24rem] sm:w-[32rem] sm:h-[32rem]" />
      <SplashWatermark className="-bottom-28 -left-24 w-[24rem] h-[24rem] sm:w-[32rem] sm:h-[32rem]" />

      {/* Centered full white SVG logo & luminous title (unclipped with safe viewBox margin) */}
      <div className="relative z-10 flex flex-col items-center gap-4">
        <div className="w-20 h-20 rounded-full flex items-center justify-center animate-splash-pulse motion-reduce:animate-none">
          <SplashBrandLogo className="w-16 h-16" />
        </div>
        <span className="inline-block py-0.5 text-2xl font-bold tracking-tight leading-tight brand-splash-shimmer-white">
          منظومة إحسان
        </span>
      </div>
    </div>
  );
}
