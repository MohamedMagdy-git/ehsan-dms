'use client';

import React from 'react';
import { RefreshCw, X } from 'lucide-react';

interface PwaUpdateBannerProps {
  visible: boolean;
  isUpdating: boolean;
  onUpdate: () => void;
  onDismiss: () => void;
}

export function PwaUpdateBanner({
  visible,
  isUpdating,
  onUpdate,
  onDismiss,
}: PwaUpdateBannerProps) {
  if (!visible) return null;

  return (
    <div
      dir="rtl"
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] sm:bottom-5 sm:left-5 sm:right-auto z-[75] flex justify-center sm:justify-start pointer-events-none"
    >
      <div className="pointer-events-auto w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-sm px-3.5 py-3 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-600 flex items-center justify-center shrink-0">
          <RefreshCw
            size={16}
            strokeWidth={1.8}
            className={isUpdating ? 'animate-spin' : ''}
            aria-hidden="true"
          />
        </div>

        <p className="flex-1 min-w-0 text-xs font-semibold text-slate-800 leading-snug">
          يتوفر تحديث جديد للتطبيق
        </p>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onUpdate}
            disabled={isUpdating}
            className="h-8 px-3 rounded-xl bg-[#005756] hover:bg-[#004746] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            تحديث الآن
          </button>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
