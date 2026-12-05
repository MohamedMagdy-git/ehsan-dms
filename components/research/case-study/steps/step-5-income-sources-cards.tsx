'use client';

import React from 'react';
import { Briefcase, PlusCircle } from 'lucide-react';
import type { SurveySection5HousingFinancials } from '@/types';

interface Step5IncomeSourcesCardsProps {
  section5: SurveySection5HousingFinancials;
  onChange: (next: SurveySection5HousingFinancials) => void;
}

function combineIncomeDescriptions(basicDesc: string, extraDesc: string): string {
  return [basicDesc.trim(), extraDesc.trim()].filter(Boolean).join(' + ');
}

export function Step5IncomeSourcesCards({
  section5,
  onChange,
}: Step5IncomeSourcesCardsProps) {
  const basicAmount = Math.max(0, Number(section5.basicMonthlyIncome) || 0);
  const additionalAmount = Math.max(0, Number(section5.additionalMonthlyIncome) || 0);
  const totalIncome = basicAmount + additionalAmount;

  const basicDesc = section5.basicIncomeDescription ?? '';
  const additionalDesc = section5.additionalIncomeDescription ?? '';

  const updateIncome = (patch: Partial<SurveySection5HousingFinancials>) => {
    const nextBasicDesc =
      patch.basicIncomeDescription !== undefined ? patch.basicIncomeDescription : basicDesc;
    const nextAdditionalDesc =
      patch.additionalIncomeDescription !== undefined
        ? patch.additionalIncomeDescription
        : additionalDesc;

    onChange({
      ...section5,
      ...patch,
      incomeSourcesDescription: combineIncomeDescriptions(nextBasicDesc, nextAdditionalDesc),
    });
  };

  return (
    <div id="field-s5-income-sources" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-bold text-slate-700">
          مصادر الدخل الشهري للأسرة <span className="text-slate-400 font-normal">(بندان أساسيان)</span>
        </label>
        <span className="text-xs font-bold text-[#005756] tabular-nums">
          إجمالي الدخل الشهري: {totalIncome.toLocaleString('en-US')} ج.م
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* 1. دخل أساسي */}
        <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#005756]/10 text-[#005756] flex items-center justify-center shrink-0">
              <Briefcase size={16} />
            </span>
            <div>
              <span className="block text-xs font-bold text-slate-800">دخل أساسي</span>
              <span className="block text-[11px] text-slate-500">
                معاش منتظم، راتب شهري، أو تأمينات
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="field-s5-basic-income-amount"
              className="block text-[11px] font-semibold text-slate-700"
            >
              القيمة الشهرية (ج.م)
            </label>
            <input
              id="field-s5-basic-income-amount"
              type="number"
              min={0}
              value={basicAmount || ''}
              onChange={(e) =>
                updateIncome({ basicMonthlyIncome: Math.max(0, Number(e.target.value) || 0) })
              }
              placeholder="0"
              className="w-full h-9 px-3 text-xs font-bold tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-[#005756]"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="field-s5-basic-income-desc"
              className="block text-[11px] font-semibold text-slate-700"
            >
              وصف / مصدر الدخل الأساسي
            </label>
            <input
              id="field-s5-basic-income-desc"
              type="text"
              value={basicDesc}
              onChange={(e) => updateIncome({ basicIncomeDescription: e.target.value })}
              placeholder="مثال: معاش تكافل وكرامة، راتب شهري، معاش تأميني..."
              className="w-full h-9 px-3 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-[#005756]"
            />
          </div>
        </div>

        {/* 2. مصادر أخرى */}
        <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-slate-200/70 text-slate-700 flex items-center justify-center shrink-0">
              <PlusCircle size={16} />
            </span>
            <div>
              <span className="block text-xs font-bold text-slate-800">مصادر أخرى</span>
              <span className="block text-[11px] text-slate-500">
                يومية غير منتظمة، مساعدات أهل الخير، أو دخل متقطع
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="field-s5-additional-income-amount"
              className="block text-[11px] font-semibold text-slate-700"
            >
              القيمة الشهرية التقديرية (ج.م)
            </label>
            <input
              id="field-s5-additional-income-amount"
              type="number"
              min={0}
              value={additionalAmount || ''}
              onChange={(e) =>
                updateIncome({
                  additionalMonthlyIncome: Math.max(0, Number(e.target.value) || 0),
                })
              }
              placeholder="0"
              className="w-full h-9 px-3 text-xs font-bold tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-[#005756]"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="field-s5-additional-income-desc"
              className="block text-[11px] font-semibold text-slate-700"
            >
              وصف المصادر الأخرى
            </label>
            <input
              id="field-s5-additional-income-desc"
              type="text"
              value={additionalDesc}
              onChange={(e) => updateIncome({ additionalIncomeDescription: e.target.value })}
              placeholder="مثال: يوميات متقطعة، مساعدات جيران أو جمعيات..."
              className="w-full h-9 px-3 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-[#005756]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
