'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Check, Plus, X } from 'lucide-react';
import type { IntakeOptionActionResult } from '@/context/slices/use-intake-options-actions';

export interface QuickChipOption {
  id: string;
  label: string;
}

interface QuickOptionChipsProps {
  label: string;
  required?: boolean;
  helperText?: string;
  options: QuickChipOption[];
  selectedValues: string[];
  onToggle: (optionLabel: string) => void;
  addButtonLabel?: string;
  inputPlaceholder?: string;
  onQuickAdd?: (newLabel: string) => IntakeOptionActionResult<{ label: string }>;
}

export function QuickOptionChips({
  label,
  required = false,
  helperText,
  options,
  selectedValues,
  onToggle,
  addButtonLabel,
  inputPlaceholder,
  onQuickAdd,
}: QuickOptionChipsProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [draftValue, setDraftValue] = useState('');
  const [inlineError, setInlineError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isAdding) {
      inputRef.current?.focus();
    }
  }, [isAdding]);

  const handleConfirmAdd = () => {
    if (!onQuickAdd) return;
    const res = onQuickAdd(draftValue);
    if (!res.ok) {
      setInlineError(res.error || 'تعذر إضافة هذا الخيار.');
      return;
    }
    setDraftValue('');
    setInlineError('');
    setIsAdding(false);
  };

  const handleCancelAdd = () => {
    setDraftValue('');
    setInlineError('');
    setIsAdding(false);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-slate-700">
          {label} {required && <span className="text-rose-600">*</span>}
        </label>
        {helperText && (
          <span className="text-[11px] text-slate-400">{helperText}</span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {options.map((opt) => {
          const isSelected = selectedValues.includes(opt.label);
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onToggle(opt.label)}
              aria-pressed={isSelected}
              className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[var(--brand-tint)] border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium'
              }`}
            >
              {isSelected && <Check size={13} className="shrink-0" />}
              <span>{opt.label}</span>
            </button>
          );
        })}

        {onQuickAdd && !isAdding && (
          <button
            type="button"
            onClick={() => {
              setIsAdding(true);
              setInlineError('');
            }}
            className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-xl border border-dashed border-slate-300 bg-white text-slate-600 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] text-xs font-medium transition-colors cursor-pointer"
          >
            <Plus size={13} className="shrink-0" />
            <span>{(addButtonLabel || 'إضافة خيار').replace(/^\+\s*/, '')}</span>
          </button>
        )}
      </div>

      {onQuickAdd && isAdding && (
        <div className="p-2.5 bg-slate-50/80 border border-slate-200 rounded-xl space-y-1.5 animate-in fade-in duration-150">
          <div className="flex items-center gap-1.5">
            <input
              ref={inputRef}
              type="text"
              value={draftValue}
              onChange={(e) => {
                setDraftValue(e.target.value);
                if (inlineError) setInlineError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleConfirmAdd();
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  handleCancelAdd();
                }
              }}
              placeholder={inputPlaceholder}
              className="flex-1 h-9 px-3 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-1 focus:ring-[var(--brand-primary)]/20"
            />
            <button
              type="button"
              onClick={handleConfirmAdd}
              className="h-9 px-3 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              إضافة
            </button>
            <button
              type="button"
              onClick={handleCancelAdd}
              className="h-9 w-9 inline-flex items-center justify-center bg-white border border-slate-200 text-slate-500 hover:text-slate-700 rounded-lg transition-colors cursor-pointer shrink-0"
              aria-label="إلغاء الإضافة"
            >
              <X size={14} />
            </button>
          </div>
          {inlineError && (
            <p className="text-[11px] font-medium text-rose-600">{inlineError}</p>
          )}
        </div>
      )}
    </div>
  );
}
