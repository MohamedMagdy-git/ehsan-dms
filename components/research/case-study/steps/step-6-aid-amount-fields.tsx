'use client';

import React from 'react';
import type { PayoutScheduleType, RequestedAidKind, SurveySection6Evaluation } from '@/types';
import { PAYOUT_SCHEDULE_OPTIONS, SURVEY_TERM_LABELS } from '@/lib/survey-constants';

interface Step6AidAmountFieldsProps {
  aidKind: RequestedAidKind | '';
  activeSchedule?: PayoutScheduleType;
  proposedFinancialAmount?: number;
  estimatedInKindValue?: number;
  netFinancialGap: number;
  onChange: (updates: Partial<SurveySection6Evaluation>) => void;
}

const SOFT_SELECTED =
  'bg-[var(--brand-tint)] border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold';
const SOFT_UNSELECTED =
  'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium';

export function Step6AidAmountFields({
  aidKind,
  activeSchedule,
  proposedFinancialAmount,
  estimatedInKindValue,
  netFinancialGap,
  onChange,
}: Step6AidAmountFieldsProps) {
  const financialAmountLabel =
    activeSchedule === 'بشكل دوري'
      ? 'المبلغ الشهري المقترح (ج.م)'
      : 'المبلغ المقترح دفعة واحدة (ج.م)';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
      <div className="space-y-1">
        <label className="block text-xs font-bold text-slate-700">
          {SURVEY_TERM_LABELS.payoutSchedule}
        </label>
        <div className="grid grid-cols-2 gap-2">
          {PAYOUT_SCHEDULE_OPTIONS.map((freq) => {
            const label =
              aidKind === 'عينية' && freq === 'مرة واحدة' ? 'مرة واحدة / موسمي' : freq;
            return (
              <button
                key={freq}
                type="button"
                onClick={() => onChange({ financialAidFrequency: freq })}
                className={`py-2 px-3 rounded-lg text-xs border transition-colors cursor-pointer ${
                  activeSchedule === freq ? SOFT_SELECTED : SOFT_UNSELECTED
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {aidKind === 'مادية' ? (
        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700">
            {financialAmountLabel} <span className="text-rose-600">*</span>
          </label>
          <input
            id="field-s6-proposed-financial-amount"
            type="number"
            min={0}
            value={proposedFinancialAmount || ''}
            onChange={(e) =>
              onChange({ proposedFinancialAmount: Math.max(0, Number(e.target.value) || 0) })
            }
            placeholder={String(netFinancialGap || 1500)}
            className="w-full h-10 px-3 text-xs font-bold tabular-nums bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
          />
        </div>
      ) : (
        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700">
            القيمة التقديرية العينية (اختياري - ج.م)
          </label>
          <input
            id="field-s6-estimated-in-kind-value"
            type="number"
            min={0}
            value={estimatedInKindValue || ''}
            onChange={(e) =>
              onChange({ estimatedInKindValue: Math.max(0, Number(e.target.value) || 0) })
            }
            placeholder="مثال: 2000"
            className="w-full h-10 px-3 text-xs font-bold tabular-nums bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
          />
        </div>
      )}
    </div>
  );
}
