'use client';

import React from 'react';
import { HandCoins, HeartPulse, Tag, Users } from 'lucide-react';
import { SelectableCard } from './selectable-card';

export interface NeedReasonCardOption {
  id: string;
  label: string;
  description?: string;
}

interface Step1NeedReasonsGridProps {
  options: NeedReasonCardOption[];
  selectedValues: string[];
  onToggle: (label: string) => void;
}

function resolveNeedReasonMeta(label: string, configDesc?: string) {
  if (/أيتام|يتيم/u.test(label)) {
    return {
      icon: <Users size={18} />,
      description: configDesc || 'أسرة فقدت العائل وبها أطفال قُصّر',
    };
  }
  if (/أمراض|مرض/u.test(label)) {
    return {
      icon: <HeartPulse size={18} />,
      description: configDesc || 'مرض مزمن أو إعاقة تحتاج علاجاً أو دعماً صحياً',
    };
  }
  if (/فقر|فقير|محدود/u.test(label)) {
    return {
      icon: <HandCoins size={18} />,
      description: configDesc || 'دخل شهري لا يكفي الاحتياجات الأساسية أو التزامات معيشية',
    };
  }
  return {
    icon: <Tag size={18} />,
    description: configDesc || 'سبب احتياج مسجّل لحالة الأسرة',
  };
}

export function Step1NeedReasonsGrid({
  options,
  selectedValues,
  onToggle,
}: Step1NeedReasonsGridProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-bold text-slate-700">
          ما هي أسباب احتياج الأسرة للمساعدة؟ <span className="text-rose-600">*</span>
        </label>
        <span className="text-[11px] text-slate-400">اختيار متعدد</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {options.map((opt) => {
          const meta = resolveNeedReasonMeta(opt.label, opt.description);
          const isSelected = selectedValues.includes(opt.label);
          return (
            <SelectableCard
              key={opt.id}
              id={`need-reason-${opt.id}`}
              title={opt.label}
              description={meta.description}
              icon={meta.icon}
              checked={isSelected}
              onChange={() => onToggle(opt.label)}
            />
          );
        })}
      </div>
    </div>
  );
}
