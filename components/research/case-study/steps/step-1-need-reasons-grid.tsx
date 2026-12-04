'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Accessibility,
  AlertTriangle,
  HandCoins,
  HeartPulse,
  Plus,
  Scale,
  Tag,
  Users,
  X,
} from 'lucide-react';
import type { IntakeOptionActionResult } from '@/context/slices/use-intake-options-actions';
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
  onQuickAdd: (newLabel: string) => IntakeOptionActionResult<{ label: string }>;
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
      description: configDesc || 'مرض مزمن يحتاج علاجاً أو تدخلاً طبياً',
    };
  }
  if (/فقر|فقير|محدود/u.test(label)) {
    return {
      icon: <HandCoins size={18} />,
      description: configDesc || 'دخل شهري لا يكفي الاحتياجات الأساسية',
    };
  }
  if (/عجز|إعاق|اعاق/u.test(label)) {
    return {
      icon: <Accessibility size={18} />,
      description: configDesc || 'إعاقة أو عجز كلي أو جزئي يعطل عن العمل',
    };
  }
  if (/غارم|دين|ديون/u.test(label)) {
    return {
      icon: <Scale size={18} />,
      description: configDesc || 'ديون معيشية مهددة للمساءلة القانونية',
    };
  }
  if (/ظروف طارئة|كوارث|كارثة|حريق/u.test(label)) {
    return {
      icon: <AlertTriangle size={18} />,
      description: configDesc || 'حريق، انهيار، أو وفاة مفاجئة',
    };
  }
  return {
    icon: <Tag size={18} />,
    description: configDesc || 'سبب احتياج إضافي مسجّل لحالة الأسرة',
  };
}

export function Step1NeedReasonsGrid({
  options,
  selectedValues,
  onToggle,
  onQuickAdd,
}: Step1NeedReasonsGridProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [draftValue, setDraftValue] = useState('');
  const [inlineError, setInlineError] = useState('');
  const addInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isAdding) addInputRef.current?.focus();
  }, [isAdding]);

  const handleConfirmAdd = () => {
    const res = onQuickAdd(draftValue);
    if (!res.ok) {
      setInlineError(res.error || 'تعذر إضافة هذا السبب.');
      return;
    }
    setDraftValue('');
    setInlineError('');
    setIsAdding(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-bold text-slate-700">
          ما هي أسباب احتياج الأسرة للمساعدة؟ <span className="text-rose-600">*</span>
        </label>
        <span className="text-[11px] text-slate-400">اختيار متعدد</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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

      {!isAdding ? (
        <button
          type="button"
          onClick={() => {
            setIsAdding(true);
            setInlineError('');
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-slate-300 bg-white text-slate-600 hover:border-[#005756] hover:text-[#005756] text-xs font-medium transition-colors cursor-pointer"
        >
          <Plus size={13} className="shrink-0" />
          <span>سبب تاني</span>
        </button>
      ) : (
        <div className="p-2.5 bg-slate-50/80 border border-slate-200 rounded-xl space-y-1.5">
          <div className="flex items-center gap-1.5">
            <input
              ref={addInputRef}
              type="text"
              value={draftValue}
              onChange={(e) => {
                setDraftValue(e.target.value);
                if (inlineError) setInlineError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleConfirmAdd();
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  setIsAdding(false);
                }
              }}
              placeholder="اكتب سبب الاحتياج الجديد (مثال: سكن مهدد بالإخلاء)..."
              className="flex-1 h-9 px-3 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-[#005756]"
            />
            <button
              type="button"
              onClick={handleConfirmAdd}
              className="h-9 px-3 bg-[#005756] hover:bg-[var(--brand-primary-hover)] text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              إضافة
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftValue('');
                setInlineError('');
                setIsAdding(false);
              }}
              className="h-9 w-9 inline-flex items-center justify-center bg-white border border-slate-200 text-slate-500 hover:text-slate-700 rounded-lg transition-colors cursor-pointer shrink-0"
              aria-label="إلغاء الإضافة"
            >
              <X size={14} />
            </button>
          </div>
          {inlineError && (
            <p className="text-[11px] font-medium text-rose-600">{inlineError}</p>
          )}
        </div>
      )}
    </div>
  );
}
