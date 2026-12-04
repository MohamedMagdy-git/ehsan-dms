'use client';

import React from 'react';
import { Calculator } from 'lucide-react';

interface Step5FinancialSummaryCardProps {
  totalIncome: number;
  totalExpenses: number;
  netFinancialGap: number;
}

export function Step5FinancialSummaryCard({
  totalIncome,
  totalExpenses,
  netFinancialGap,
}: Step5FinancialSummaryCardProps) {
  return (
    <div
      id="field-s5-financial-summary"
      className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3"
    >
      <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2">
        <Calculator size={15} className="text-[#005756] shrink-0" />
        <h4 className="text-xs font-bold text-slate-800">الملخص المالي المحسوب للأسرة</h4>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="p-3 rounded-xl bg-white border border-slate-200/80 space-y-0.5">
          <span className="block text-[11px] text-slate-500">إجمالي الدخل الشهري</span>
          <span className="block text-sm font-bold text-slate-900 tabular-nums">
            {totalIncome.toLocaleString('en-US')} ج.م
          </span>
        </div>

        <div className="p-3 rounded-xl bg-white border border-slate-200/80 space-y-0.5">
          <span className="block text-[11px] text-slate-500">إجمالي الالتزامات والمصروفات</span>
          <span className="block text-sm font-bold text-slate-900 tabular-nums">
            {totalExpenses.toLocaleString('en-US')} ج.م
          </span>
        </div>

        <div
          className={`p-3 rounded-xl border space-y-0.5 ${
            netFinancialGap > 0
              ? 'bg-[#005756]/[0.04] border-[#005756]/30'
              : 'bg-emerald-50/50 border-emerald-200/80'
          }`}
        >
          <span className="block text-[11px] text-slate-600">العجز الشهري المحسوب</span>
          <span
            className={`block text-sm font-bold tabular-nums ${
              netFinancialGap > 0 ? 'text-[#005756]' : 'text-emerald-700'
            }`}
          >
            {netFinancialGap.toLocaleString('en-US')} ج.م / شهرياً
          </span>
        </div>
      </div>
    </div>
  );
}
