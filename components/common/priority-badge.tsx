'use client';

import React from 'react';
import { getPriorityMeta } from '@/lib/priority';

export interface PriorityBadgeProps {
  level: number | undefined | null;
  className?: string;
}

export function PriorityBadge({ level, className }: PriorityBadgeProps) {
  const meta = getPriorityMeta(level);
  const classes = className ? `${meta.badgeClassName} ${className}` : meta.badgeClassName;

  return (
    <span className={classes}>
      <span aria-hidden="true" className={meta.dotClassName} />
      <span>{meta.badgeText}</span>
    </span>
  );
}
