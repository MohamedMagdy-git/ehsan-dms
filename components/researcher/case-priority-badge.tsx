'use client';

import React from 'react';
import { normalizePriorityLevel } from '@/lib/priority';
import type { NumericPriorityLevel } from '@/types';

export interface CasePriorityBadgeProps {
  level: number | undefined | null;
  className?: string;
}

const COMPACT_PRIORITY_LABELS: Record<NumericPriorityLevel, string> = {
  5: 'حرجة',
  4: 'عالية',
  3: 'متوسطة',
  2: 'منخفضة',
  1: 'عادية',
};

export function getResearcherPriorityLabel(level: number | undefined | null): string {
  return COMPACT_PRIORITY_LABELS[normalizePriorityLevel(level)];
}

export function CasePriorityBadge({ level, className }: CasePriorityBadgeProps) {
  const normalizedLevel = normalizePriorityLevel(level);
  const colorClassName =
    normalizedLevel === 5
      ? 'bg-rose-50 text-rose-700'
      : 'bg-slate-100 text-slate-600';

  const classes = [
    'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium shrink-0 select-none tabular-nums whitespace-nowrap',
    colorClassName,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes}>
      <span>{COMPACT_PRIORITY_LABELS[normalizedLevel]}</span>
      <span aria-hidden="true" className="opacity-50">
        ·
      </span>
      <span>{normalizedLevel}</span>
    </span>
  );
}
