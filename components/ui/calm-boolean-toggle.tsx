'use client';

import React from 'react';

export interface CalmBooleanToggleProps {
  id?: string;
  value: boolean | null | undefined;
  onChange: (value: boolean) => void;
  yesLabel?: string;
  noLabel?: string;
}

export function CalmBooleanToggle({
  id,
  value,
  onChange,
  yesLabel = 'نعم',
  noLabel = 'لا',
}: CalmBooleanToggleProps) {
  const isYes = value === true;
  const isNo = value === false;
  const isSelected = isYes || isNo;

  return (
    <div
      id={id}
      role="radiogroup"
      aria-label={`${yesLabel} أو ${noLabel}`}
      className="relative inline-grid grid-cols-2 items-center p-1 bg-slate-100/90 rounded-xl border border-slate-200/70 shrink-0 select-none"
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-1 bottom-1 start-1 w-[calc(50%-4px)] bg-white rounded-lg shadow-sm border border-slate-200/50 transition-all duration-200 ease-out ${
          !isSelected
            ? 'opacity-0'
            : isYes
              ? 'opacity-100 translate-x-0'
              : 'opacity-100 ltr:translate-x-full rtl:-translate-x-full'
        }`}
      />

      <button
        type="button"
        role="radio"
        aria-checked={isYes}
        onClick={() => onChange(true)}
        className={`relative z-10 h-9 px-4 text-sm flex items-center justify-center transition-colors cursor-pointer whitespace-nowrap ${
          isYes ? 'text-[#005756] font-semibold' : 'text-slate-500 hover:text-slate-700 font-medium'
        }`}
      >
        <span>{yesLabel}</span>
      </button>

      <button
        type="button"
        role="radio"
        aria-checked={isNo}
        onClick={() => onChange(false)}
        className={`relative z-10 h-9 px-4 text-sm flex items-center justify-center transition-colors cursor-pointer whitespace-nowrap ${
          isNo ? 'text-[#005756] font-semibold' : 'text-slate-500 hover:text-slate-700 font-medium'
        }`}
      >
        <span>{noLabel}</span>
      </button>
    </div>
  );
}
