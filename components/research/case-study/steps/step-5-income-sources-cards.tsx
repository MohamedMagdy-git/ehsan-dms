'use client';

import React from 'react';
import {
  Briefcase,
  Check,
  Hammer,
  HeartHandshake,
  Landmark,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react';
import type {
  IncomeSourceKind,
  SurveyIncomeSourceEntry,
  SurveySection5HousingFinancials,
} from '@/types';

interface Step5IncomeSourcesCardsProps {
  section5: SurveySection5HousingFinancials;
  onChange: (next: SurveySection5HousingFinancials) => void;
}

const INCOME_SOURCE_META: Array<{
  kind: IncomeSourceKind;
  description: string;
  isPrimary: boolean;
  icon: React.ReactNode;
}> = [
  {
    kind: 'معاش تكافل وكرامة',
    description: 'دعم حكومي شهري موثق',
    isPrimary: true,
    icon: <Landmark size={17} />,
  },
  {
    kind: 'يومية / عمالة غير منتظمة',
    description: 'أجر متقطع غير ثابت',
    isPrimary: false,
    icon: <Hammer size={17} />,
  },
  {
    kind: 'راتب شهري منتظم',
    description: 'عمل خاص أو قطاع عام',
    isPrimary: true,
    icon: <Briefcase size={17} />,
  },
  {
    kind: 'معاش تأميني / تقاعد',
    description: 'تأمينات اجتماعية',
    isPrimary: true,
    icon: <ShieldCheck size={17} />,
  },
  {
    kind: 'مساعدات وتبرعات منتظمة',
    description: 'أهل الخير أو جمعيات',
    isPrimary: false,
    icon: <HeartHandshake size={17} />,
  },
  {
    kind: 'مصدر دخل آخر',
    description: 'مصدر دخل إضافي غير مدرج',
    isPrimary: false,
    icon: <PlusCircle size={17} />,
  },
];

const PRIMARY_KINDS = new Set<IncomeSourceKind>(
  INCOME_SOURCE_META.filter((m) => m.isPrimary).map((m) => m.kind)
);

function syncIncomeTotals(
  section5: SurveySection5HousingFinancials,
  nextItems: SurveyIncomeSourceEntry[]
): SurveySection5HousingFinancials {
  const basicMonthlyIncome = nextItems
    .filter((item) => PRIMARY_KINDS.has(item.kind))
    .reduce((sum, item) => sum + (Number(item.monthlyAmount) || 0), 0);
  const additionalMonthlyIncome = nextItems
    .filter((item) => !PRIMARY_KINDS.has(item.kind))
    .reduce((sum, item) => sum + (Number(item.monthlyAmount) || 0), 0);

  return {
    ...section5,
    incomeSourceItems: nextItems,
    basicMonthlyIncome,
    additionalMonthlyIncome,
  };
}

export function Step5IncomeSourcesCards({
  section5,
  onChange,
}: Step5IncomeSourcesCardsProps) {
  const items = section5.incomeSourceItems || [];
  const totalSelectedIncome = items.reduce(
    (sum, item) => sum + Math.max(0, Number(item.monthlyAmount) || 0),
    0
  );
  const legacyIncome =
    (Number(section5.basicMonthlyIncome) || 0) +
    (Number(section5.additionalMonthlyIncome) || 0);

  const toggleSource = (kind: IncomeSourceKind) => {
    const exists = items.some((item) => item.kind === kind);
    const nextItems = exists
      ? items.filter((item) => item.kind !== kind)
      : [...items, { kind, monthlyAmount: 0 }];
    onChange(syncIncomeTotals(section5, nextItems));
  };

  const updateAmount = (kind: IncomeSourceKind, amount: number) => {
    const nextItems = items.map((item) =>
      item.kind === kind ? { ...item, monthlyAmount: Math.max(0, amount) } : item
    );
    onChange(syncIncomeTotals(section5, nextItems));
  };

  const updateCustomLabel = (customLabel: string) => {
    const nextItems = items.map((item) =>
      item.kind === 'مصدر دخل آخر' ? { ...item, customLabel } : item
    );
    onChange({ ...section5, incomeSourceItems: nextItems });
  };

  return (
    <div id="field-s5-income-cards" className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-bold text-slate-700">
          مصادر الدخل الشهري للأسرة <span className="text-slate-400 font-normal">(اختر وأدخل القيمة)</span>
        </label>
        <span className="text-xs font-bold text-[#005756] tabular-nums">
          إجمالي الدخل: {(items.length > 0 ? totalSelectedIncome : legacyIncome).toLocaleString('en-US')} ج.م
        </span>
      </div>

      {!section5.incomeSourceItems && legacyIncome > 0 && (
        <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-1.5 tabular-nums">
          الدخل المسجل مسبقاً ({legacyIncome.toLocaleString('en-US')} ج.م) — اختر المصادر أدناه لتفصيله وتحديثه.
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {INCOME_SOURCE_META.map((meta) => {
          const activeEntry = items.find((item) => item.kind === meta.kind);
          const isSelected = Boolean(activeEntry);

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
                onClick={() => toggleSource(meta.kind)}
                className="w-full p-3.5 text-right flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#005756]/10 text-[#005756]'
                        : 'bg-slate-100 text-slate-600'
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
                    isSelected
                      ? 'bg-[#005756] border-[#005756] text-white'
                      : 'bg-white border-slate-300 text-transparent'
                  }`}
                >
                  <Check size={13} strokeWidth={2.5} />
                </span>
              </button>

              {isSelected && activeEntry && (
                <div className="px-3.5 pb-3.5 pt-2 border-t border-[#005756]/15 space-y-2">
                  {meta.kind === 'مصدر دخل آخر' && (
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate-700">
                        مسمى مصدر الدخل
                      </label>
                      <input
                        type="text"
                        value={activeEntry.customLabel || ''}
                        onChange={(e) => updateCustomLabel(e.target.value)}
                        placeholder="مثال: إيجار محل صغير أو حرفة منزلية..."
                        className="w-full h-9 px-3 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-[#005756]"
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      المبلغ الشهري (ج.م) <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={activeEntry.monthlyAmount || ''}
                      onChange={(e) => updateAmount(meta.kind, Number(e.target.value) || 0)}
                      placeholder="0"
                      className="w-full h-9 px-3 text-xs font-bold tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-[#005756]"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
