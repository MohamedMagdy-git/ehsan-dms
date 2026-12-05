'use client';

import React from 'react';
import type { SurveyAssetCategory, SurveySection5HousingFinancials } from '@/types';
import { ASSET_CATEGORY_OPTIONS } from '@/lib/survey-constants';

interface Step5DebtsAssetsBlockProps {
  section5: SurveySection5HousingFinancials;
  onChange: (next: SurveySection5HousingFinancials) => void;
}

const SOFT_SELECTED =
  'bg-[var(--brand-tint)] border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold';
const SOFT_UNSELECTED =
  'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium';

export function Step5DebtsAssetsBlock({
  section5,
  onChange,
}: Step5DebtsAssetsBlockProps) {
  const toggleAsset = (asset: SurveyAssetCategory) => {
    if (asset === 'لا يوجد') {
      const hasNone = section5.ownedAssets.includes('لا يوجد');
      onChange({
        ...section5,
        ownedAssets: hasNone ? [] : ['لا يوجد'],
        assetsDescription: '',
      });
      return;
    }

    const withoutNone = section5.ownedAssets.filter((a) => a !== 'لا يوجد');
    const exists = withoutNone.includes(asset);
    const nextAssets = exists
      ? withoutNone.filter((a) => a !== asset)
      : [...withoutNone, asset];

    onChange({
      ...section5,
      ownedAssets: nextAssets,
      assetsDescription: nextAssets.length > 0 ? section5.assetsDescription : '',
    });
  };

  const hasNonNoneAssets =
    section5.ownedAssets.length > 0 && !section5.ownedAssets.includes('لا يوجد');

  return (
    <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3.5">
      <h4 className="text-xs font-bold text-slate-800 border-b border-slate-100 pb-2">
        الأقساط والديون والأملاك
      </h4>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700">
            الأقساط والديون الشهرية (ج.م)
          </label>
          <input
            type="number"
            min={0}
            value={section5.monthlyDebtsAmount || ''}
            onChange={(e) => {
              const nextDebt = Math.max(0, Number(e.target.value) || 0);
              onChange({
                ...section5,
                monthlyDebtsAmount: nextDebt,
                expenseItems: section5.expenseItems?.map((item) =>
                  item.kind === 'أقساط وديون معيشية' ? { ...item, monthlyAmount: nextDebt } : item
                ),
              });
            }}
            placeholder="0"
            className="w-full h-10 px-3 text-xs font-bold tabular-nums bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700">
            صف الأقساط والديون
          </label>
          <input
            id="field-s5-debts-description"
            type="text"
            value={section5.debtsDescription}
            onChange={(e) =>
              onChange({ ...section5, debtsDescription: e.target.value })
            }
            placeholder="تفاصيل الديون المتراكمة أو متأخرات الإيجار..."
            className="w-full h-10 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
          />
        </div>
      </div>

      <div id="field-s5-owned-assets" className="space-y-2 pt-1">
        <label className="block text-xs font-bold text-slate-700">
          هل تمتلك الأسرة أياً من التالي؟
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5">
          {ASSET_CATEGORY_OPTIONS.map((asset) => {
            const selected = section5.ownedAssets.includes(asset);
            return (
              <button
                key={asset}
                type="button"
                onClick={() => toggleAsset(asset)}
                className={`px-2.5 py-2 rounded-lg text-xs border transition-colors cursor-pointer ${
                  selected ? SOFT_SELECTED : SOFT_UNSELECTED
                }`}
              >
                {asset}
              </button>
            );
          })}
        </div>
      </div>

      {hasNonNoneAssets && (
        <div className="space-y-1 pt-1">
          <label className="block text-xs font-bold text-slate-700">
            صف أملاك الأسرة <span className="text-rose-600">*</span>
          </label>
          <input
            id="field-s5-assets-description"
            type="text"
            value={section5.assetsDescription}
            onChange={(e) =>
              onChange({ ...section5, assetsDescription: e.target.value })
            }
            placeholder="وضح حالة ومساحة أو عائد هذه الأملاك..."
            className="w-full h-10 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
          />
        </div>
      )}
    </div>
  );
}
