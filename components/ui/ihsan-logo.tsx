'use client';

import React, { useId } from 'react';

export type IhsanLogoVariant = 'colored' | 'white';

export interface IhsanLogoProps {
  variant?: IhsanLogoVariant;
  className?: string;
  hoverShimmer?: boolean;
  shimmerActive?: boolean;
}

const ARC_PATH =
  'M232.21,1383.64C93.57,1023.47,267.89,738.16,660.45,732.71c285.91-4,636.09,28.9,721.48-420.19-306,298-599.84,90.91-966.34,191.27-448.79,122.92-570.8,649.36-183.38,879.85';
const DOT_PATH =
  'M526.16,7.39C641.1-23.4,759.24,44.81,790,159.75S752.62,392.82,637.69,423.62s-233.08-37.4-263.88-152.34S411.22,38.19,526.16,7.39';

export function IhsanLogo({
  variant = 'colored',
  className = 'w-7 h-7',
  hoverShimmer = false,
  shimmerActive,
}: IhsanLogoProps) {
  const hasShimmer = hoverShimmer || shimmerActive !== undefined;
  const fillColor = variant === 'white' ? '#FFFFFF' : '#005756';
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `ihsan-logo-clip-${safeId}`;
  const gradId = `ihsan-logo-grad-${safeId}`;

  return (
    <svg
      viewBox="0 0 1381.93 1383.64"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="شعار منظومة إحسان"
      className={`aspect-square shrink-0 ${className}`}
    >
      {hasShimmer && (
        <defs>
          <clipPath id={clipId}>
            <path d={ARC_PATH} clipRule="evenodd" />
            <path d={DOT_PATH} clipRule="evenodd" />
          </clipPath>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="28%" stopColor="#99F6E4" stopOpacity="0.92" />
            <stop offset="50%" stopColor="#5EEAD4" stopOpacity="1" />
            <stop offset="72%" stopColor="#99F6E4" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
      )}
      <path d={ARC_PATH} fill={fillColor} fillRule="evenodd" />
      <path d={DOT_PATH} fill={fillColor} fillRule="evenodd" />
      {hasShimmer && (
        <g clipPath={`url(#${clipId})`} aria-hidden="true">
          <rect
            x="0"
            y="-300"
            width="900"
            height="2000"
            fill={`url(#${gradId})`}
            className={`brand-logo-sweep-hover motion-reduce:hidden motion-reduce:animate-none ${
              shimmerActive
                ? '[animation:ehsan-logo-sweep_0.8s_cubic-bezier(0.22,1,0.36,1)_0.12s_1_forwards]'
                : ''
            }`}
          />
        </g>
      )}
    </svg>
  );
}
