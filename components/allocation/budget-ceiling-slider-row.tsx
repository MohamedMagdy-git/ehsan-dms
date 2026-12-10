'use client';

import React, { useMemo, useState } from 'react';
import { RefreshCw, SlidersHorizontal } from 'lucide-react';
import { CalmRangeSlider } from '@/components/ui/calm-range-slider';

export interface BudgetCeilingSliderRowProps {
  value: number;
  availableTreasuryBalance: number;
  hasManualOverrides: boolean;
  onChange: (nextBudget: number) => void;
  onAutoRedistribute: () => void;
}

export function BudgetCeilingSliderRow({
  value,
  availableTreasuryBalance,
  hasManualOverrides,
  onChange,
  onAutoRedistribute,
}: BudgetCeilingSliderRowProps) {
  const maxBudget = Math.max(0, Math.round(availableTreasuryBalance));
  const clampedValue = Math.min(maxBudget, Math.max(0, Math.round(value)));

  const [isEditingInput, setIsEditingInput] = useState(false);
  const [draftInput, setDraftInput] = useState<string>(String(clampedValue));
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const presets = useMemo(
    () => [
      {
        id: '100',
        label: 'كامل الرصيد (100%)',
        val: maxBudget,
      },
      {
        id: '75',
        label: '75% من الرصيد',
        val: Math.round(maxBudget * 0.75),
      },
      {
        id: '50',
        label: 'نصف الرصيد (50%)',
        val: Math.round(maxBudget * 0.5),
      },
      {
        id: '25',
        label: 'ربع الرصيد (25%)',
        val: Math.round(maxBudget * 0.25),
      },
    ],
    [maxBudget]
  );

  const handleNumericChange = (raw: string) => {
    setDraftInput(raw);
    if (raw.trim() === '') return;
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.min(maxBudget, Math.max(0, Math.round(parsed)));
    if (clamped !== clampedValue) {
      onChange(clamped);
    }
  };

  const handleNumericBlur = () => {
    setIsEditingInput(false);
    const parsed = Number(draftInput);
    if (draftInput.trim() === '' || Number.isNaN(parsed)) {
      setDraftInput(String(clampedValue));
      return;
    }
    const clamped = Math.min(maxBudget, Math.max(0, Math.round(parsed)));
    setDraftInput(String(clamped));
    if (clamped !== clampedValue) {
      onChange(clamped);
    }
  };

  const handleSliderChange = (nextVal: number) => {
    const clamped = Math.min(maxBudget, Math.max(0, Math.round(nextVal)));
    setIsEditingInput(false);
    setDraftInput(String(clamped));
    onChange(clamped);
  };

  const handleResetClick = () => {
    if (hasManualOverrides) {
      setShowResetConfirm(true);
      return;
    }
    onAutoRedistribute();
  };

  const handleConfirmReset = () => {
    setShowResetConfirm(false);
    onAutoRedistribute();
  };

  return (
    <div className="pt-3 border-t border-slate-100 space-y-2.5 text-xs">
      <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2.5 md:gap-y-3">
        {/* Title: Top Right on both Mobile & Desktop */}
        <label
          htmlFor="allocation-budget-ceiling-input"
          className="col-start-1 row-start-1 justify-self-start h-5 leading-5 text-xs font-semibold text-slate-600 flex items-center gap-1.5"
        >
          <SlidersHorizontal size={13} className="text-slate-400 shrink-0" />
          <span>سقف الصرف المعتمد للدورة</span>
        </label>

        {/* Synced Numeric Input: Top Left on Mobile, Bottom Far Left on Desktop */}
        <div className="col-start-2 row-start-1 justify-self-end md:col-start-2 md:row-start-3 md:justify-self-end flex items-center gap-1.5 h-8 px-2.5 bg-slate-50 border border-slate-200/90 focus-within:bg-white focus-within:border-[var(--brand-primary)] focus-within:ring-2 focus-within:ring-[#005756]/15 rounded-lg transition-colors shrink-0">
          <input
            id="allocation-budget-ceiling-input"
            type="number"
            inputMode="numeric"
            lang="en"
            dir="ltr"
            min={0}
            max={maxBudget}
            step={500}
            value={isEditingInput ? draftInput : clampedValue}
            onFocus={() => {
              setIsEditingInput(true);
              setDraftInput(String(clampedValue));
            }}
            onChange={(e) => handleNumericChange(e.target.value)}
            onBlur={handleNumericBlur}
            aria-label="سقف الصرف المعتمد للدورة"
            className="w-20 text-left text-xs font-bold tabular-nums text-slate-900 bg-transparent focus:outline-hidden"
          />
          <span className="text-[11px] font-medium text-slate-400 select-none shrink-0">
            ج.م
          </span>
        </div>

        {/* Full-Width Interactive Range Slider: Middle Row on both Mobile & Desktop */}
        <div className="col-span-2 row-start-2 w-full pt-1">
          <CalmRangeSlider
            value={clampedValue}
            min={0}
            max={maxBudget}
            step={500}
            ariaLabel="سقف الصرف المعتمد للدورة"
            formatValue={(val) => `${val.toLocaleString('en-US')} ج.م`}
            onChange={handleSliderChange}
            className="w-full"
          />
        </div>

        {/* Quick Percentage Presets: Bottom Row Right on Desktop, Below Slider on Mobile */}
        <div className="col-span-2 row-start-3 md:col-span-1 md:col-start-1 md:row-start-3 flex flex-wrap items-center gap-1.5 min-w-0">
          {presets.map((preset) => {
            const isSelected = maxBudget > 0 && clampedValue === preset.val;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSliderChange(preset.val)}
                className={`h-8 px-3 rounded-lg border text-[11.5px] font-medium transition-colors cursor-pointer tabular-nums whitespace-nowrap inline-flex items-center ${
                  isSelected
                    ? 'bg-[#005756] border-[#005756] text-white font-semibold'
                    : 'bg-slate-50/80 border-slate-200/80 text-slate-600 hover:bg-white hover:text-[#005756] hover:border-[#005756]/30'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Auto-Redistribute Button: Top Far Left on Desktop, Bottom on Mobile */}
        <button
          type="button"
          onClick={handleResetClick}
          className="col-span-2 row-start-4 w-full sm:w-auto justify-self-start md:col-span-1 md:col-start-2 md:row-start-1 md:justify-self-end md:w-auto inline-flex items-center justify-center gap-1.5 h-9 md:h-8 px-3.5 rounded-xl bg-white border border-slate-200/80 text-slate-700 hover:bg-slate-50 hover:text-slate-900 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title="إعادة التوزيع التلقائي"
        >
          <RefreshCw size={12.5} className="text-slate-400 shrink-0" />
          <span>إعادة التوزيع التلقائي</span>
        </button>
      </div>

      {/* Calm Inline Confirmation when Manual Adjustments / Exclusions Exist */}
      {showResetConfirm && (
        <div
          role="alertdialog"
          aria-label="تأكيد إعادة التوزيع التلقائي"
          className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/90 animate-in fade-in duration-150"
        >
          <p className="text-xs text-slate-700 leading-relaxed">
            توجد تعديلات يدوية على الكشف الحالي، وإعادة التوزيع التلقائي ستستبدلها بالتوزيع المحسوب الجديد.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleConfirmReset}
              className="h-8 px-3 rounded-lg bg-[#005756] hover:bg-[#004746] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              تأكيد إعادة التوزيع
            </button>
            <button
              type="button"
              onClick={() => setShowResetConfirm(false)}
              className="h-8 px-3 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100/70 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              تراجع
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
