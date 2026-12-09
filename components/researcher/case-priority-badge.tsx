'use client';

import React from 'react';
import { getPriorityMeta } from '@/lib/priority';

export interface CasePriorityBadgeProps {
  level: number | undefined | null;
  className?: string;
}

export function CasePriorityBadge({ level, className }: CasePriorityBadgeProps) {
  const meta = getPriorityMeta(level);
  const classes = [
    'text-xs inline-flex items-center gap-1 select-none tabular-nums whitespace-nowrap',
    meta.tableTextClassName,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes}>
      {meta.level === 5 && (
        <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full shrink-0 bg-rose-500/80" />
      )}
      <span>{meta.badgeText}</span>
    </span>
  );
}
