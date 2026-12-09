'use client';

import React from 'react';

export type IhsanLogoVariant = 'colored' | 'white';

export interface IhsanLogoProps {
  variant?: IhsanLogoVariant;
  className?: string;
}

export function IhsanLogo({
  variant = 'colored',
  className = 'w-7 h-7',
}: IhsanLogoProps) {
  const fillColor = variant === 'white' ? '#FFFFFF' : '#005756';

  return (
    <svg
      viewBox="0 0 1381.93 1383.64"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="شعار منظومة إحسان"
      className={`aspect-square shrink-0 ${className}`}
    >
      <path
        d="M232.21,1383.64C93.57,1023.47,267.89,738.16,660.45,732.71c285.91-4,636.09,28.9,721.48-420.19-306,298-599.84,90.91-966.34,191.27-448.79,122.92-570.8,649.36-183.38,879.85"
        fill={fillColor}
        fillRule="evenodd"
      />
      <path
        d="M526.16,7.39C641.1-23.4,759.24,44.81,790,159.75S752.62,392.82,637.69,423.62s-233.08-37.4-263.88-152.34S411.22,38.19,526.16,7.39"
        fill={fillColor}
        fillRule="evenodd"
      />
    </svg>
  );
}
