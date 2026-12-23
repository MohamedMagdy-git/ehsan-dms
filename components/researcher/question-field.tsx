'use client';

import React from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import { IhsanCheckboxMark } from '@/components/ui/ihsan-checkbox';
import { Question } from '@/lib/researcher/intake-engine';
import type { ResearcherGpsPoint } from '@/lib/researcher/case-mappers';
import { getOptionMeta, RESEARCHER_PRIORITY_OPTIONS } from '@/lib/researcher/question-option-meta';
import type { PriorityLevel } from '@/types/field-case';
import { AddressGpsField } from './address-gps-field';
import { DocumentUploadField } from './document-upload-field';
import { VoiceDictationCard } from './voice-dictation-card';

export interface QuestionFieldProps {
  question: Question;
  value: unknown;
  onChange: (val: unknown) => void;
  gpsLocation?: ResearcherGpsPoint;
  onGpsChange?: (gps: ResearcherGpsPoint | undefined) => void;
  suggestedPriority?: PriorityLevel;
  financialGap?: number;
}

const toDigits = (raw: string): string =>
  raw.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/\D/g, '').slice(0, 14);

const toStringArray = (val: unknown): string[] =>
  Array.isArray(val) ? val.filter((x): x is string => typeof x === 'string') : [];

const inputBase =
  'w-full h-13 px-4 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus-visible:border-[#005756] focus-visible:ring-2 focus-visible:ring-[#005756]/20 transition-colors';

export function QuestionField({
  question,
  value,
  onChange,
  gpsLocation,
  onGpsChange,
  suggestedPriority = 3,
  financialGap = 0,
}: QuestionFieldProps) {
  const { type, opts = [], docs = [], unit, exclusive, n } = question;
  const strVal = typeof value === 'string' || typeof value === 'number' ? String(value) : '';

  if (type === 'long') {
    return (
      <div className="space-y-3">
        <textarea
          rows={4}
          value={strVal}
          onChange={(e) => onChange(e.target.value)}
          placeholder={question.placeholder || 'اكتب التفاصيل هنا...'}
          className="w-full min-h-[116px] p-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus-visible:border-[#005756] focus-visible:ring-2 focus-visible:ring-[#005756]/20 transition-colors resize-y"
        />
        <VoiceDictationCard value={strVal} onChange={(next) => onChange(next)} />
      </div>
    );
  }

  if (type === 'address') {
    return (
      <AddressGpsField value={strVal} onChange={(next) => onChange(next)} gpsLocation={gpsLocation} onGpsChange={onGpsChange} />
    );
  }

  if (type === 'text' || type === 'tel' || type === 'number' || type === 'nid') {
    const isNum = type === 'number';
    const isNid = type === 'nid';
    const isOpenText = type === 'text';

    return (
      <div className="space-y-3">
        <div className="relative">
          <input
            type={isNum ? 'number' : type === 'tel' ? 'tel' : 'text'}
            inputMode={isNid ? 'numeric' : isNum ? 'decimal' : type === 'tel' ? 'tel' : 'text'}
            maxLength={isNid ? 14 : undefined}
            dir={type === 'tel' || isNid ? 'ltr' : 'rtl'}
            value={strVal}
            onChange={(e) => {
              if (isNid) onChange(toDigits(e.target.value));
              else if (isNum) onChange(e.target.value === '' ? '' : Number(e.target.value));
              else onChange(e.target.value);
            }}
            placeholder={
              isNid ? '14 رقم قومي' : type === 'tel' ? '01xxxxxxxxx' : 'أدخل البيانات هنا...'
            }
            className={`${inputBase} ${unit ? 'pl-20' : ''} ${type === 'tel' || isNid ? 'text-right tabular-nums' : ''}`}
          />
          {unit && (
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-1 rounded-md">
              {unit}
            </span>
          )}
        </div>

        {isOpenText && (
          <VoiceDictationCard value={strVal} onChange={(next) => onChange(next)} />
        )}
      </div>
    );
  }

  if (type === 'yesno') {
    return (
      <div role="radiogroup" className="grid grid-cols-2 gap-2.5">
        {[{ label: 'نعم', val: true }, { label: 'لا', val: false }].map((item) => {
          const active = value === item.val;
          return (
            <button
              key={item.label}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(item.val)}
              className={`min-h-[52px] rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 ${
                active
                  ? 'bg-[#005756]/[0.06] text-[#005756] border-[#005756] ring-1 ring-[#005756]/15'
                  : 'bg-white text-slate-700 border-slate-200/80 hover:border-slate-300'
              }`}
            >
              {active && <Check size={16} aria-hidden="true" />}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (type === 'single' || type === 'multi' || type === 'grid') {
    const isSingle = type === 'single';
    const selected = toStringArray(value);
    const handleSelect = (opt: string) => {
      if (isSingle) return onChange(opt);
      const exists = selected.includes(opt);
      if (exclusive && opt === exclusive) return onChange(exists ? [] : [opt]);
      const base = exclusive ? selected.filter((x) => x !== exclusive) : selected;
      onChange(exists ? base.filter((x) => x !== opt) : [...base, opt]);
    };

    return (
      <div
        role={isSingle ? 'radiogroup' : 'group'}
        className={type === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 gap-2' : 'space-y-2'}
      >
        {opts.map((opt) => {
          const active = isSingle ? value === opt : selected.includes(opt);
          const meta = !isSingle ? getOptionMeta(opt, opts.length) : undefined;
          const OptionIcon = meta?.icon;

          return (
            <button
              key={opt}
              type="button"
              role={isSingle ? 'radio' : undefined}
              aria-checked={isSingle ? active : undefined}
              aria-pressed={!isSingle ? active : undefined}
              onClick={() => handleSelect(opt)}
              className={`w-full min-h-[54px] px-3.5 py-3 rounded-xl border text-right flex items-center justify-between gap-3 transition-all cursor-pointer active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 ${
                active
                  ? 'bg-[#005756]/[0.06] border-[#005756] text-[#005756] ring-1 ring-[#005756]/15'
                  : 'bg-white border-slate-200/80 text-slate-800 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {OptionIcon && (
                  <span
                    aria-hidden="true"
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-200 motion-reduce:transition-none ${
                      active
                        ? 'bg-[#005756]/10 text-[#005756]'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <OptionIcon size={17} />
                  </span>
                )}
                <div className="min-w-0">
                  <span className="block text-sm font-semibold leading-snug">{opt}</span>
                  {meta?.description && (
                    <span className="block text-[11px] font-normal text-slate-500 mt-0.5 leading-snug">
                      {meta.description}
                    </span>
                  )}
                </div>
              </div>

              {isSingle ? (
                <span
                  aria-hidden="true"
                  className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                    active ? 'bg-[#005756] border-[#005756] text-white' : 'border-slate-300 bg-white'
                  }`}
                >
                  {active && <Check size={12} strokeWidth={2.7} />}
                </span>
              ) : (
                <IhsanCheckboxMark checked={active} size="md" />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  if (type === 'stepper') {
    const max = Math.min(12, n ?? 12);
    const count =
      typeof value === 'number' && Number.isFinite(value)
        ? Math.max(0, Math.min(max, value))
        : 0;
    return (
      <div className="flex items-center justify-between gap-3 p-2 rounded-xl bg-white border border-slate-200/80">
        <button
          type="button"
          onClick={() => onChange(Math.min(max, count + 1))}
          disabled={count >= max}
          aria-label="زيادة العدد"
          className="min-h-[50px] min-w-[56px] rounded-xl bg-[#005756] hover:bg-[#004746] disabled:bg-slate-200 disabled:text-slate-400 text-white flex items-center justify-center transition-all cursor-pointer active:scale-95"
        >
          <Plus size={20} />
        </button>
        <div className="text-center">
          <span className="tabular-nums text-2xl font-bold text-slate-900">{count}</span>
          {unit && <span className="block text-[11px] font-medium text-slate-500">{unit}</span>}
        </div>
        <button
          type="button"
          onClick={() => onChange(Math.max(0, count - 1))}
          disabled={count <= 0}
          aria-label="تقليل العدد"
          className="min-h-[50px] min-w-[56px] rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-45 text-slate-700 flex items-center justify-center transition-all cursor-pointer active:scale-95"
        >
          <Minus size={20} />
        </button>
      </div>
    );
  }

  if (type === 'names') {
    const count = Math.max(1, n ?? 1);
    const names = toStringArray(value);
    const updateName = (idx: number, val: string) => {
      const next = Array.from({ length: count }, (_, i) => names[i] ?? '');
      next[idx] = val;
      onChange(next);
    };
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {Array.from({ length: count }, (_, idx) => (
          <input
            key={idx}
            type="text"
            value={names[idx] ?? ''}
            onChange={(e) => updateName(idx, e.target.value)}
            placeholder={`الاسم ${idx + 1}`}
            className="w-full h-12 px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus-visible:border-[#005756] focus-visible:ring-2 focus-visible:ring-[#005756]/20 transition-colors"
          />
        ))}
      </div>
    );
  }

  if (type === 'priority') {
    const suggestedMeta = RESEARCHER_PRIORITY_OPTIONS.find((item) => item.level === suggestedPriority);
    const isApplied = value === suggestedPriority;
    const safeGap = Math.max(0, Math.round(financialGap));

    return (
      <div className="space-y-3">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5 flex items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="text-xs text-slate-500">
              العجز الشهري المحسوب:{' '}
              <span className="font-bold text-slate-900 tabular-nums">{safeGap.toLocaleString('en-US')} ج.م</span>
            </p>
            <p className="text-xs text-slate-500">
              الأولوية المقترحة:{' '}
              <span className="font-bold text-[#005756]">{suggestedMeta?.label ?? suggestedPriority}</span>
            </p>
          </div>
          <button
            type="button"
            disabled={isApplied}
            onClick={() => onChange(suggestedPriority)}
            className={`h-9 px-3.5 rounded-xl text-xs font-bold shrink-0 transition-colors whitespace-nowrap ${
              isApplied
                ? 'bg-[#005756]/[0.08] text-[#005756] cursor-default'
                : 'bg-[#005756] hover:bg-[#004746] text-white cursor-pointer'
            }`}
          >
            {isApplied ? 'مطابق للمقترح' : 'تطبيق المقترح'}
          </button>
        </div>

        <div role="radiogroup" className="space-y-2">
          {RESEARCHER_PRIORITY_OPTIONS.map((opt) => {
            const active = value === opt.level;
            return (
              <button
                key={opt.level}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChange(opt.level)}
                className={`w-full min-h-[58px] px-4 py-3 rounded-xl border text-right flex items-center justify-between gap-3 transition-all cursor-pointer active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 ${
                  active
                    ? 'bg-[#005756]/[0.06] border-[#005756] text-[#005756] ring-1 ring-[#005756]/15'
                    : 'bg-white border-slate-200/80 text-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="min-w-0">
                  <span className="block text-sm font-bold leading-snug">{opt.label}</span>
                  <span className="block text-xs font-normal text-slate-500 mt-0.5 leading-relaxed">
                    {opt.description}
                  </span>
                </div>
                <span
                  aria-hidden="true"
                  className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                    active ? 'bg-[#005756] border-[#005756] text-white' : 'border-slate-300 bg-white'
                  }`}
                >
                  {active && <Check size={12} strokeWidth={2.6} />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return <DocumentUploadField docs={docs} value={value} onChange={onChange} />;
}
