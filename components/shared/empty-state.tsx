'use client';

import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        compact ? 'py-6 px-4' : 'py-10 px-4',
        className
      )}
    >
      <div
        className={cn(
          'rounded-full bg-slate-50 border border-slate-200/80 text-slate-400 flex items-center justify-center mb-2.5 shrink-0',
          compact ? 'w-9 h-9' : 'w-10 h-10'
        )}
      >
        <Icon size={compact ? 17 : 18} aria-hidden="true" />
      </div>

      <p className="text-sm font-semibold text-slate-700">{title}</p>

      {description && (
        <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
          {description}
        </p>
      )}

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="bg-[#005756] hover:bg-[#004746] text-white text-xs font-medium px-3.5 py-2 rounded-lg mt-3 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
