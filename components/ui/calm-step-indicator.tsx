'use client';

import React from 'react';
import { Check } from 'lucide-react';

export interface CalmStepIndicatorProps {
  isCompleted: boolean;
  isActive: boolean;
  stepNumber?: number;
}

export function CalmStepIndicator({
  isCompleted,
  isActive,
  stepNumber,
}: CalmStepIndicatorProps) {
  if (isCompleted) {
    return (
      <Check
        aria-hidden="true"
        className="w-4 h-4 text-[#005756] stroke-[2.5] shrink-0 transition-all duration-200"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`w-4 text-center text-xs tabular-nums shrink-0 transition-all duration-200 ${
        isActive ? 'font-bold text-[#005756]' : 'font-medium text-slate-400'
      }`}
    >
      {stepNumber ?? ''}
    </span>
  );
}
