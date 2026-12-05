'use client';

import React, { useMemo, useState } from 'react';
import { HandCoins, ShoppingBasket, Tag } from 'lucide-react';
import type {
  RequestedAidKind,
  SupportPackageOption,
  SurveySection6Evaluation,
} from '@/types';
import { REQUESTED_AID_KIND_OPTIONS, SURVEY_TERM_LABELS } from '@/lib/survey-constants';
import { SelectableCard } from './selectable-card';
import { Step6AidAmountFields } from './step-6-aid-amount-fields';
import { Step6CustomPackageInput } from './step-6-custom-package-input';
import {
  ALL_PRESET_PACKAGE_VALUES,
  FINANCIAL_PACKAGE_VALUE_SET,
  IN_KIND_PACKAGE_VALUE_SET,
  getPresetPackageCards,
} from './step-6-package-options';

interface Step6SupportCardsProps {
  section6: SurveySection6Evaluation;
  onChange: (next: SurveySection6Evaluation) => void;
  netFinancialGap: number;
}

export function Step6SupportCards({
  section6,
  onChange,
  netFinancialGap,
}: Step6SupportCardsProps) {
  const selectedPackages = useMemo(
    () => section6.recommendedSupportPackages || [],
    [section6.recommendedSupportPackages]
  );

  const [sessionCustomPackages, setSessionCustomPackages] = useState<string[]>(() =>
    selectedPackages.filter((pkg) => !ALL_PRESET_PACKAGE_VALUES.has(pkg))
  );

  const customPackages = useMemo(
    () =>
      Array.from(
        new Set([
          ...sessionCustomPackages,
          ...selectedPackages.filter((pkg) => !ALL_PRESET_PACKAGE_VALUES.has(pkg)),
        ])
      ),
    [sessionCustomPackages, selectedPackages]
  );

  const presetCards = useMemo(
    () => getPresetPackageCards(section6.requestedAidKind),
    [section6.requestedAidKind]
  );

  const hasAidKind =
    section6.requestedAidKind === 'مادية' || section6.requestedAidKind === 'عينية';

  const activeSchedule =
    section6.financialAidFrequency ||
    (section6.requestedAidKind === 'عينية'
      ? 'مرة واحدة'
      : section6.requestedAidKind === 'مادية'
        ? 'بشكل دوري'
        : undefined);

  const setAidKind = (kind: RequestedAidKind) => {
    if (kind === section6.requestedAidKind) return;
    const targetPresetSet =
      kind === 'مادية' ? FINANCIAL_PACKAGE_VALUE_SET : IN_KIND_PACKAGE_VALUE_SET;
    const filteredPackages = selectedPackages.filter(
      (pkg) => targetPresetSet.has(pkg) || !ALL_PRESET_PACKAGE_VALUES.has(pkg)
    );
    onChange({
      ...section6,
      requestedAidKind: kind,
      recommendedSupportPackages: filteredPackages,
      financialAidFrequency: kind === 'عينية' ? 'مرة واحدة' : 'بشكل دوري',
    });
  };

  const toggleSupportPackage = (pkg: SupportPackageOption) => {
    const exists = selectedPackages.includes(pkg);
    const next = exists
      ? selectedPackages.filter((item) => item !== pkg)
      : [...selectedPackages, pkg];
    onChange({ ...section6, recommendedSupportPackages: next });
  };

  const handleAddCustomPackage = (label: string) => {
    setSessionCustomPackages((prev) => (prev.includes(label) ? prev : [...prev, label]));
    if (!selectedPackages.includes(label)) {
      onChange({
        ...section6,
        recommendedSupportPackages: [...selectedPackages, label],
      });
    }
  };

  const handleRemoveCustomPackage = (label: string) => {
    setSessionCustomPackages((prev) => prev.filter((item) => item !== label));
    onChange({
      ...section6,
      recommendedSupportPackages: selectedPackages.filter((item) => item !== label),
    });
  };

  return (
    <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <h4 className="text-xs font-bold text-slate-800">ما نوع المساعدة المطلوبة؟</h4>
        <span className="text-xs font-bold text-[var(--brand-primary)] tabular-nums">
          {SURVEY_TERM_LABELS.monthlyDeficitDocsPrefix}{' '}
          {netFinancialGap.toLocaleString('en-US')} ج.م
        </span>
      </div>

      <div id="field-s6-aid-kind" className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {REQUESTED_AID_KIND_OPTIONS.map((kind) => (
          <SelectableCard
            key={kind}
            id={`aid-kind-${kind}`}
            type="radio"
            title={`مساعدة ${kind}`}
            description={
              kind === 'مادية'
                ? 'دعم مالي شهري أو دفعة نقدية موثقة'
                : 'مواد تموينية، أجهزة، ترميم، أو أدوية عينية'
            }
            icon={kind === 'مادية' ? <HandCoins size={18} /> : <ShoppingBasket size={18} />}
            checked={section6.requestedAidKind === kind}
            onChange={() => setAidKind(kind)}
          />
        ))}
      </div>

      {hasAidKind ? (
        <>
          <Step6AidAmountFields
            aidKind={section6.requestedAidKind}
            activeSchedule={activeSchedule}
            proposedFinancialAmount={section6.proposedFinancialAmount}
            estimatedInKindValue={section6.estimatedInKindValue}
            netFinancialGap={netFinancialGap}
            onChange={(updates) => onChange({ ...section6, ...updates })}
          />

          <div id="field-s6-support-packages" className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-bold text-slate-700">
                {section6.requestedAidKind === 'مادية'
                  ? 'حزم الدعم النقدي المقترحة'
                  : 'حزم الدعم العيني المقترحة'}
              </label>
              <span className="text-[11px] text-slate-400">اختيار متعدد</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {presetCards.map((opt, idx) => (
                <SelectableCard
                  key={opt.value}
                  id={`support-package-${section6.requestedAidKind}-${idx}`}
                  title={opt.value}
                  description={opt.description}
                  icon={opt.icon}
                  checked={selectedPackages.includes(opt.value)}
                  onChange={() => toggleSupportPackage(opt.value)}
                />
              ))}

              {customPackages.map((customLabel, idx) => (
                <SelectableCard
                  key={`custom-${customLabel}`}
                  id={`support-package-custom-${idx}`}
                  title={customLabel}
                  description="حزمة دعم مخصصة أضافها الباحث"
                  icon={<Tag size={18} />}
                  checked={selectedPackages.includes(customLabel)}
                  onChange={() => toggleSupportPackage(customLabel)}
                  onRemove={() => handleRemoveCustomPackage(customLabel)}
                  removeLabel={`حذف ${customLabel}`}
                />
              ))}
            </div>

            <Step6CustomPackageInput
              existingValues={[...presetCards.map((c) => c.value), ...customPackages]}
              onAdd={handleAddCustomPackage}
            />
          </div>
        </>
      ) : (
        <div className="p-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-center text-xs text-slate-500">
          اختر نوع المساعدة المطلوبة أعلاه (مادية أو عينية) لإظهار حقول القيمة وحزم الدعم المناسبة.
        </div>
      )}

      <div className="space-y-1 pt-1">
        <label className="block text-xs font-bold text-slate-700">
          صف الاحتياج <span className="text-rose-600">*</span>
        </label>
        <input
          id="field-s6-need-description"
          type="text"
          value={section6.needDescription}
          onChange={(e) => onChange({ ...section6, needDescription: e.target.value })}
          placeholder="وضح طبيعة الاحتياج المطلوب للأسرة..."
          className="w-full h-10 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
        />
      </div>
    </div>
  );
}
