'use client';

import React, { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import type { SurveyPriorityRating } from '@/types';
import { PRIORITY_RATING_OPTIONS } from '@/lib/survey-constants';

interface Step6PriorityScaleProps {
  priorityRating: SurveyPriorityRating | null;
  suggestedPriority: SurveyPriorityRating;
  suggestedScore?: number;
  needReasons?: string[];
  onChange: (rating: SurveyPriorityRating) => void;
}

const SELECTED_SEMANTIC_CLASSES: Record<SurveyPriorityRating, string> = {
  1: 'border-emerald-500 bg-emerald-50/50 text-emerald-950 ring-1 ring-emerald-500/20',
  2: 'border-sky-500 bg-sky-50/50 text-sky-950 ring-1 ring-sky-500/20',
  3: 'border-amber-500 bg-amber-50/50 text-amber-950 ring-1 ring-amber-500/20',
  4: 'border-orange-500 bg-orange-50/50 text-orange-950 ring-1 ring-orange-500/20',
  5: 'border-rose-500 bg-rose-50/50 text-rose-950 ring-1 ring-rose-500/20',
};

export function Step6PriorityScale({
  priorityRating,
  suggestedPriority,
  suggestedScore,
  onChange,
}: Step6PriorityScaleProps) {
  const [appliedViaButton, setAppliedViaButton] = useState(false);
  const isMatchingSuggestion =
    priorityRating !== null && priorityRating === suggestedPriority;

  const handleApplySuggested = () => {
    onChange(suggestedPriority);
    setAppliedViaButton(true);
  };

  const handleSelectRating = (value: SurveyPriorityRating) => {
    onChange(value);
    if (value !== suggestedPriority) {
      setAppliedViaButton(false);
    }
  };

  return (
    <div
      id="field-s6-priority-rating"
      role="radiogroup"
      aria-label="تصنيف أولوية الحالة"
      className="p-4 rounded-xl border border-slate-200 bg-white space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <label className="block text-xs font-bold text-slate-800">
            تصنيف أولوية الحالة (من 1 إلى 5)
          </label>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
            بناءً على قواعد التقييم والعجز الشهري، التصنيف المقترح هو (
            <span className="font-bold text-slate-700 tabular-nums">{suggestedPriority}</span>)
            {typeof suggestedScore === 'number' && (
              <>
                {' '}
                · النقاط:{' '}
                <span className="font-bold text-[#005756] tabular-nums">
                  {suggestedScore} / 100
                </span>
              </>
            )}
          </p>
        </div>

        {!isMatchingSuggestion ? (
          <button
            type="button"
            onClick={handleApplySuggested}
            className="h-8 px-3 rounded-xl inline-flex items-center justify-center gap-1.5 select-none transition-all text-xs font-semibold tabular-nums shrink-0 w-full sm:w-auto bg-[#005756]/10 hover:bg-[#005756]/15 border border-[#005756]/25 text-[#005756] cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>تطبيق المقترح ({suggestedPriority})</span>
          </button>
        ) : (
          <span className="h-8 px-3 rounded-xl inline-flex items-center justify-center gap-1.5 select-none transition-all text-xs font-semibold tabular-nums shrink-0 w-full sm:w-auto bg-emerald-50 border border-emerald-200/80 text-emerald-700 cursor-default">
            <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
            <span>
              {appliedViaButton
                ? `تم اعتماد المقترح (${suggestedPriority})`
                : `مُطابق للمقترح (${suggestedPriority})`}
            </span>
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {PRIORITY_RATING_OPTIONS.map((opt) => {
          const active = priorityRating === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => handleSelectRating(opt.value)}
              className={`min-h-[78px] p-3 rounded-xl border text-right transition-all duration-150 cursor-pointer flex flex-col justify-between focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#005756]/40 ${
                active
                  ? SELECTED_SEMANTIC_CLASSES[opt.value]
                  : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300 hover:bg-slate-50/40'
              }`}
            >
              <span className="text-sm font-semibold tabular-nums leading-snug">
                {opt.label}
              </span>
              <span className="text-xs text-slate-500 line-clamp-2 mt-0.5 leading-snug">
                {opt.description}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
