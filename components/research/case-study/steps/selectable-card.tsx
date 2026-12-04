'use client';

import React from 'react';
import { Check, X } from 'lucide-react';

export interface SelectableCardProps {
  id: string;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  type?: 'checkbox' | 'radio';
  disabled?: boolean;
  onRemove?: () => void;
  removeLabel?: string;
}

export function SelectableCard({
  id,
  title,
  description,
  icon,
  checked,
  onChange,
  type = 'checkbox',
  disabled = false,
  onRemove,
  removeLabel = 'حذف',
}: SelectableCardProps) {
  return (
    <label
      htmlFor={id}
      className={`min-h-[64px] p-3.5 sm:p-4 rounded-xl select-none transition-all duration-200 flex items-center justify-between gap-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#005756]/40 ${
        disabled ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer'
      } ${
        checked
          ? 'border border-[#005756] ring-1 ring-[#005756]/20 bg-[#005756]/[0.03]'
          : 'bg-white border border-slate-200/90 hover:border-slate-300 hover:bg-slate-50/50'
      }`}
    >
      <input
        id={id}
        type={type}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />

      <div className="flex items-center gap-3 min-w-0">
        {icon && (
          <span
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
              checked
                ? 'bg-[#005756]/10 text-[#005756]'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {icon}
          </span>
        )}

        <div className="min-w-0">
          <span className="block text-sm font-semibold text-slate-800 leading-snug">
            {title}
          </span>
          {description && (
            <span className="block text-xs text-slate-500 mt-0.5 leading-relaxed">
              {description}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {onRemove && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onRemove();
            }}
            aria-label={removeLabel}
            title={removeLabel}
            className="w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <X size={13} />
          </button>
        )}

        {type === 'radio' ? (
          <span
            aria-hidden="true"
            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
              checked ? 'border-[#005756] bg-white' : 'border-slate-300 bg-white'
            }`}
          >
            {checked && <span className="w-2.5 h-2.5 rounded-full bg-[#005756]" />}
          </span>
        ) : (
          <span
            aria-hidden="true"
            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
              checked
                ? 'bg-[#005756] border-[#005756] text-white'
                : 'bg-white border-slate-300 text-transparent'
            }`}
          >
            <Check size={13} strokeWidth={2.5} />
          </span>
        )}
      </div>
    </label>
  );
}
