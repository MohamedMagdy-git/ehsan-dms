'use client';

import React from 'react';
import { Check, X } from 'lucide-react';
import {
  formatFamiliesCountArabic,
  type ResearcherDeliveryCycleGroup,
} from '@/lib/researcher/delivery-helpers';
import { MobileBottomSheet } from './mobile-bottom-sheet';

export interface DeliveryCyclePickerSheetProps {
  isOpen: boolean;
  cycles: ResearcherDeliveryCycleGroup[];
  selectedPeriod: string;
  onSelect: (period: string) => void;
  onClose: () => void;
}

export function DeliveryCyclePickerSheet({
  isOpen,
  cycles,
  selectedPeriod,
  onSelect,
  onClose,
}: DeliveryCyclePickerSheetProps) {
  const headerContent = (
    <div className="px-4 pt-1.5 pb-3 border-b border-slate-100 flex items-center justify-between gap-2">
      <h2 className="text-base font-bold text-slate-900">اختيار الدورة</h2>

      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onClose}
        aria-label="إغلاق"
        className="w-8 h-8 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors cursor-pointer shrink-0"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <MobileBottomSheet
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="اختيار الدورة"
      header={headerContent}
      bodyClassName="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3.5 space-y-2.5"
    >
      {cycles.map((cycle) => {
        const isSelected = cycle.period === selectedPeriod;
        const isCompleted =
          cycle.totalCount > 0 && cycle.deliveredCount >= cycle.totalCount;

        const progressSummary = isCompleted
          ? 'مكتمل التسليم'
          : `تم تسليم ${cycle.deliveredCount} من ${formatFamiliesCountArabic(cycle.totalCount)}`;

        return (
          <button
            key={cycle.period}
            type="button"
            onClick={() => {
              onSelect(cycle.period);
              onClose();
            }}
            className={`w-full rounded-2xl border p-3.5 text-right flex items-center justify-between gap-3 transition-colors cursor-pointer ${
              isSelected
                ? 'bg-[#005756]/[0.05] border-[#005756]/30'
                : 'bg-white border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="min-w-0 flex-1 space-y-0.5">
              <p
                className={`text-sm font-bold truncate ${
                  isSelected ? 'text-[#005756]' : 'text-slate-900'
                }`}
              >
                {cycle.label}
              </p>
              <p className="text-xs text-slate-500 tabular-nums">
                {progressSummary}
              </p>
            </div>

            {isSelected && (
              <span
                aria-hidden="true"
                className="w-6 h-6 rounded-full bg-[#005756]/10 text-[#005756] flex items-center justify-center shrink-0"
              >
                <Check size={14} strokeWidth={2.5} />
              </span>
            )}
          </button>
        );
      })}
    </MobileBottomSheet>
  );
}
