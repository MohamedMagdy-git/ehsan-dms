'use client';

import React from 'react';
import { RotateCcw, Scale, CheckCircle2 } from 'lucide-react';
import { CalmRangeSlider } from '@/components/ui/calm-range-slider';

export interface WeightCriterion {
  id: string;
  label: string;
  helper: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

interface ScoringWeightsSectionProps {
  criteria: WeightCriterion[];
  totalWeight: number;
  onResetDefaults: () => void;
  onAutoBalance: () => void;
}

function clampWeight(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val)));
}

export function ScoringWeightsSection({
  criteria,
  totalWeight,
  onResetDefaults,
  onAutoBalance,
}: ScoringWeightsSectionProps) {
  const isBalanced = totalWeight === 100;
  const delta = 100 - totalWeight;
  const progressPercent = Math.min(100, Math.max(0, totalWeight));

  return (
    <div className="p-5 sm:p-6 bg-white rounded-xl border border-slate-200/80 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="font-bold text-slate-800 text-base">
            معايير استحقاق الدعم المالي
          </h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            توزيع نسب الاهتمام بين ظروف الأسرة لتحديد مين أولى بالدعم.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-700"
        >
          <RotateCcw size={13} className="text-slate-400 shrink-0" />
          <span>استعادة الافتراضي</span>
        </button>
      </div>

      {/* Smart Weight Balance Bar */}
      <div
        className={`p-3.5 rounded-xl border transition-colors space-y-2.5 ${
          isBalanced
            ? 'bg-slate-50/70 border-slate-200/80'
            : 'bg-amber-50/60 border-amber-200/80'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            {isBalanced ? (
              <CheckCircle2
                size={15}
                className="text-[var(--brand-primary)] shrink-0"
              />
            ) : (
              <Scale size={15} className="text-amber-700 shrink-0" />
            )}
            <span
              className={`text-xs font-semibold ${
                isBalanced ? 'text-slate-800' : 'text-amber-900'
              }`}
            >
              {isBalanced
                ? 'توزيع النسب مظبوط ومكتمل'
                : delta > 0
                  ? `باقي ${delta}% عشان يكمل المجموع 100%`
                  : `المجموع زاد بـ ${Math.abs(delta)}% عن 100%`}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {!isBalanced && (
              <button
                type="button"
                onClick={onAutoBalance}
                className="inline-flex items-center gap-1.5 h-7 px-2.5 bg-white hover:bg-amber-50 text-amber-800 border border-amber-300/80 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-600"
              >
                <Scale size={12} className="shrink-0" />
                <span>توزيع النسبة تلقائياً لـ 100%</span>
              </button>
            )}
            <span
              className={`text-xs font-bold tabular-nums ${
                isBalanced ? 'text-[var(--brand-primary)]' : 'text-amber-700'
              }`}
            >
              {totalWeight}% / 100%
            </span>
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-slate-200/80 overflow-hidden">
          <div
            style={{ width: `${progressPercent}%` }}
            className={`h-full rounded-full transition-all duration-200 ${
              isBalanced ? 'bg-[var(--brand-primary)]' : 'bg-amber-500'
            }`}
          />
        </div>
      </div>

      {/* Criteria 2-Column Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 pt-1">
        {criteria.map((criterion) => (
          <div
            key={criterion.id}
            className="space-y-2 pb-4 md:pb-0 border-b border-slate-100 md:border-b-0 last:border-b-0 last:pb-0"
          >
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor={criterion.id}
                className="text-xs font-bold text-slate-800"
              >
                {criterion.label}
              </label>

              <div className="w-20 h-8 flex items-center bg-white border border-slate-200 rounded-lg px-2 focus-within:border-[var(--brand-primary)] focus-within:ring-1 focus-within:ring-teal-700/20 transition-colors shrink-0">
                <input
                  id={criterion.id}
                  type="number"
                  min={criterion.min}
                  max={criterion.max}
                  step={1}
                  value={criterion.value}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    if (!Number.isNaN(parsed)) {
                      criterion.onChange(
                        clampWeight(parsed, criterion.min, criterion.max)
                      );
                    }
                  }}
                  className="w-full text-center text-xs font-bold tabular-nums text-slate-900 bg-transparent focus:outline-hidden"
                />
                <span className="text-[11px] font-medium text-slate-400 select-none">
                  %
                </span>
              </div>
            </div>

            <CalmRangeSlider
              value={criterion.value}
              min={criterion.min}
              max={criterion.max}
              step={1}
              ariaLabel={criterion.label}
              formatValue={(val) => `${val}%`}
              onChange={criterion.onChange}
            />

            <p className="text-xs text-slate-500 leading-relaxed">
              {criterion.helper}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
