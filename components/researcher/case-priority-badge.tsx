'use client';

import React from 'react';
import { normalizePriorityLevel } from '@/lib/priority';
import type { NumericPriorityLevel } from '@/types';

export interface CasePriorityBadgeProps {
  level: number | undefined | null;
  className?: string;
}

const COMPACT_PRIORITY_LABELS: Record<NumericPriorityLevel, string> = {
  5: 'حرجة (5)',
  4: 'عالية (4)',
  3: 'متوسطة (3)',
  2: 'منخفضة (2)',
  1: 'عادية (1)',
};

export function CasePriorityBadge({ level, className }: CasePriorityBadgeProps) {
  const normalizedLevel = normalizePriorityLevel(level);
  const colorClassName =
    normalizedLevel === 5
      ? 'bg-rose-50 text-rose-700'
      : 'bg-slate-100 text-slate-600';

  const classes = [
    'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium shrink-0 select-none tabular-nums whitespace-nowrap',
    colorClassName,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return <span className={classes}>{COMPACT_PRIORITY_LABELS[normalizedLevel]}</span>;
}
