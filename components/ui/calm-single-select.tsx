/*
 * From Uiverse.io by PriyanshuGupta28 - https://uiverse.io/PriyanshuGupta28/thin-hound-49
 * MIT License, Copyright (c) PriyanshuGupta28 (Priyanshu Gupta)
 * Adapted for Calm UI Single-Select Radio in React & Tailwind CSS
 */

'use client';

import React from 'react';

export interface CalmSingleSelectOption<T extends string = string> {
  value: T;
  label: string;
}

export interface CalmSingleSelectProps<T extends string = string> {
  id?: string;
  ariaLabel?: string;
  options: readonly CalmSingleSelectOption<T>[];
  value: T | '' | null | undefined;
  onChange: (val: T) => void;
  layout?: 'grid' | 'flex';
  columns?: string;
  className?: string;
}

export function CalmSingleSelect<T extends string = string>({
  id,
  ariaLabel,
  options,
  value,
  onChange,
  layout = 'grid',
  columns = 'grid-cols-2 sm:grid-cols-3 gap-2',
  className = '',
}: CalmSingleSelectProps<T>) {
  const containerClass =
    layout === 'flex' ? `flex flex-wrap gap-2 ${className}` : `grid ${columns} ${className}`;

  const itemDirectionClass =
    layout === 'flex' ? 'inline-flex items-center gap-2' : 'flex items-center gap-2 w-full';

  return (
    <div
      id={id}
      role="radiogroup"
      aria-label={ariaLabel}
      className={containerClass.trim()}
    >
      {options.map((option) => {
        const isSelected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onChange(option.value)}
            className={`${itemDirectionClass} text-start rounded-xl px-3 py-2 text-xs cursor-pointer transition-all select-none ${
              isSelected
                ? 'bg-[#005756]/5 border border-[#005756] text-[#005756] font-semibold shadow-xs ring-1 ring-[#005756]/20'
                : 'bg-white hover:bg-slate-50/80 border border-slate-200/90 text-slate-600 font-medium'
            }`}
          >
            <span
              aria-hidden="true"
              className={`w-4 h-4 shrink-0 inline-flex items-center justify-center rounded-md border transition-colors ${
                isSelected ? 'border-[#005756] bg-white' : 'border-slate-300 bg-white'
              }`}
            >
              <svg width="14" height="14" viewBox="0 0 95 95" className="overflow-visible">
                <path
                  d="M 22 50 L 41 69 L 74 26"
                  fill="none"
                  stroke="#005756"
                  strokeWidth={6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`[stroke-dasharray:400] [transition-property:stroke-dashoffset,opacity] [transition-duration:350ms,200ms] [transition-timing-function:ease-in-out,ease] ${
                    isSelected ? '[stroke-dashoffset:0] opacity-100' : '[stroke-dashoffset:400] opacity-0'
                  }`}
                />
              </svg>
            </span>
            <span className="leading-snug">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
