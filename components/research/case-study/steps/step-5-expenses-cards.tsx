'use client';

import React from 'react';
import { Check, Sparkles } from 'lucide-react';
import type {
  MonthlyExpenseKind,
  SurveySection2Breadwinner,
  SurveySection3Children,
  SurveySection4Relatives,
  SurveySection5HousingFinancials,
} from '@/types';
import {
  EXPENSE_CARD_META,
  computeHouseholdMedicalCosts,
  syncExpensesToSection5,
} from './step-5-expenses-meta';

interface Step5ExpensesCardsProps {
  section5: SurveySection5HousingFinancials;
  section2: SurveySection2Breadwinner;
  section3: SurveySection3Children;
  section4: SurveySection4Relatives;
  onChange: (next: SurveySection5HousingFinancials) => void;
}

export function Step5ExpensesCards({
  section5,
  section2,
  section3,
  section4,
  onChange,
}: Step5ExpensesCardsProps) {
  const items = section5.expenseItems || [];
  const { breadwinnerCost, totalMedical } = computeHouseholdMedicalCosts(
    section2,
    section3,
    section4
  );
  const isRentHousing =
    section5.housingType === 'إيجار قديم' || section5.housingType === 'إيجار جديد';
  const housingRentValue = isRentHousing ? Math.max(0, Number(section5.monthlyRentAmount) || 0) : 0;
  const matchedMedicalTarget = totalMedical > 0 ? totalMedical : breadwinnerCost;

  const toggleExpense = (kind: MonthlyExpenseKind) => {
    const exists = items.some((e) => e.kind === kind);
    if (exists) {
      const nextItems = items.filter((e) => e.kind !== kind);
      onChange(syncExpensesToSection5(section5, nextItems, kind));
      return;
    }
    let defaultAmount = 0;
    if (kind === 'إيجار السكن الشهري' && housingRentValue > 0) defaultAmount = housingRentValue;
    if (kind === 'تكلفة العلاج والأدوية' && matchedMedicalTarget > 0) {
      defaultAmount = matchedMedicalTarget;
    }
    if (kind === 'أقساط وديون معيشية' && (section5.monthlyDebtsAmount || 0) > 0) {
      defaultAmount = section5.monthlyDebtsAmount;
    }
    onChange(syncExpensesToSection5(section5, [...items, { kind, monthlyAmount: defaultAmount }], kind));
  };

  const setExpenseAmount = (kind: MonthlyExpenseKind, amount: number) => {
    const clean = Math.max(0, amount);
    const exists = items.some((e) => e.kind === kind);
    const nextItems = exists
      ? items.map((e) => (e.kind === kind ? { ...e, monthlyAmount: clean } : e))
      : [...items, { kind, monthlyAmount: clean }];
    onChange(syncExpensesToSection5(section5, nextItems, kind));
  };

  return (
    <div id="field-s5-expenses-cards" className="p-4 rounded-xl border border-slate-200 bg-white space-y-3.5">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <h4 className="text-xs font-bold text-slate-800">الالتزامات والمصروفات الشهرية الأساسية</h4>
        <span className="text-[11px] text-slate-400">تُحسب تلقائياً ضمن العجز</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {EXPENSE_CARD_META.map((meta) => {
          const activeEntry = items.find((e) => e.kind === meta.kind);
          const isSelected = Boolean(activeEntry);
          const showRentSync =
            meta.kind === 'إيجار السكن الشهري' &&
            housingRentValue > 0 &&
            (!activeEntry || activeEntry.monthlyAmount !== housingRentValue);
          const showMedicalSync =
            meta.kind === 'تكلفة العلاج والأدوية' &&
            matchedMedicalTarget > 0 &&
            (!activeEntry || activeEntry.monthlyAmount !== matchedMedicalTarget);

          return (
            <div
              key={meta.kind}
              className={`rounded-xl border transition-all duration-200 ${
                isSelected
                  ? 'border-[#005756] bg-[#005756]/[0.03] ring-1 ring-[#005756]/20'
                  : 'bg-white border-slate-200/90 hover:border-slate-300'
              }`}
            >
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggleExpense(meta.kind)}
                className="w-full p-3.5 text-right flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      isSelected ? 'bg-[#005756]/10 text-[#005756]' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {meta.icon}
                  </span>
                  <div className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-800 leading-snug">
                      {meta.kind}
                    </span>
                    <span className="block text-xs text-slate-500 mt-0.5 leading-snug">
                      {meta.description}
                    </span>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    isSelected ? 'bg-[#005756] border-[#005756] text-white' : 'bg-white border-slate-300 text-transparent'
                  }`}
                >
                  <Check size={13} strokeWidth={2.5} />
                </span>
              </button>

              {(isSelected || showRentSync || showMedicalSync) && (
                <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-200/70 space-y-2">
                  {showRentSync && (
                    <button
                      type="button"
                      onClick={() => setExpenseAmount('إيجار السكن الشهري', housingRentValue)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#005756]/10 hover:bg-[#005756]/15 text-[#005756] text-[11px] font-semibold transition-colors cursor-pointer tabular-nums"
                    >
                      <Sparkles size={12} />
                      <span>ربط قيمة الإيجار من السكن ({housingRentValue.toLocaleString('en-US')} ج.م)</span>
                    </button>
                  )}

                  {showMedicalSync && (
                    <button
                      type="button"
                      onClick={() => setExpenseAmount('تكلفة العلاج والأدوية', matchedMedicalTarget)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#005756]/10 hover:bg-[#005756]/15 text-[#005756] text-[11px] font-semibold transition-colors cursor-pointer tabular-nums"
                    >
                      <Sparkles size={12} />
                      <span>مطابقة من الخطوة 2 ({matchedMedicalTarget.toLocaleString('en-US')} ج.م)</span>
                    </button>
                  )}

                  {isSelected && activeEntry && (
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate-700">
                        المبلغ الشهري (ج.م)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={activeEntry.monthlyAmount || ''}
                        onChange={(e) => setExpenseAmount(meta.kind, Number(e.target.value) || 0)}
                        placeholder="0"
                        className="w-full h-9 px-3 text-xs font-bold tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-[#005756]"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
