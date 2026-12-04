'use client';

import React from 'react';
import { AlertTriangle, Droplets, Flame, Home, Zap } from 'lucide-react';
import type { HousingUtilityOption } from '@/types';
import { HOUSING_UTILITY_OPTIONS } from '@/lib/survey-constants';
import { SelectableCard } from './selectable-card';

interface Step5HousingUtilitiesProps {
  selectedUtilities: HousingUtilityOption[];
  onChange: (next: HousingUtilityOption[]) => void;
}

function getUtilityIcon(utility: HousingUtilityOption): React.ReactNode {
  switch (utility) {
    case 'مياه مستقلة':
      return <Droplets size={18} />;
    case 'كهرباء قانونية':
      return <Zap size={18} />;
    case 'غاز طبيعي':
      return <Flame size={18} />;
    case 'صرف صحي آمن':
      return <Home size={18} />;
    case 'مرافق مشتركة / من الجيران':
      return <AlertTriangle size={18} />;
  }
}

export function Step5HousingUtilities({
  selectedUtilities,
  onChange,
}: Step5HousingUtilitiesProps) {
  const toggleUtility = (utility: HousingUtilityOption) => {
    const exists = selectedUtilities.includes(utility);
    const next = exists
      ? selectedUtilities.filter((item) => item !== utility)
      : [...selectedUtilities, utility];
    onChange(next);
  };

  return (
    <div id="field-s5-housing-utilities" className="md:col-span-2 space-y-2.5 pt-1">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-bold text-slate-700">
          مرافق وتجهيزات السكن
        </label>
        <span className="text-[11px] text-slate-400">اختيار متعدد</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {HOUSING_UTILITY_OPTIONS.map((opt, idx) => (
          <SelectableCard
            key={opt.value}
            id={`housing-utility-${idx}`}
            title={opt.value}
            description={opt.description}
            icon={getUtilityIcon(opt.value)}
            checked={selectedUtilities.includes(opt.value)}
            onChange={() => toggleUtility(opt.value)}
          />
        ))}
      </div>
    </div>
  );
}
