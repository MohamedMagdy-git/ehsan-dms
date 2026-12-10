'use client';

import React from 'react';
import { Check, FileText, MapPin, Minus, Plus, Upload } from 'lucide-react';
import { IhsanCheckboxMark } from '@/components/ui/ihsan-checkbox';
import { Question } from '@/lib/researcher/intake-engine';

export interface QuestionFieldProps {
  question: Question;
  value: unknown;
  onChange: (val: unknown) => void;
}

const toDigits = (raw: string): string =>
  raw.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/\D/g, '').slice(0, 14);

const toStringArray = (val: unknown): string[] =>
  Array.isArray(val) ? val.filter((x): x is string => typeof x === 'string') : [];

const toUploadMap = (val: unknown): Record<string, string> =>
  val && typeof val === 'object' && !Array.isArray(val) ? (val as Record<string, string>) : {};

const inputBase =
  'w-full h-13 px-4 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus-visible:border-[#005756] focus-visible:ring-2 focus-visible:ring-[#005756]/20 transition-colors';

export function QuestionField({ question, value, onChange }: QuestionFieldProps) {
  const { type, opts = [], docs = [], unit, exclusive, n } = question;
  const strVal = typeof value === 'string' || typeof value === 'number' ? String(value) : '';

  if (type === 'long') {
    return (
      <textarea
        rows={3}
        value={strVal}
        onChange={(e) => onChange(e.target.value)}
        placeholder="اكتب التفاصيل هنا..."
        className="w-full min-h-[104px] p-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus-visible:border-[#005756] focus-visible:ring-2 focus-visible:ring-[#005756]/20 transition-colors resize-y"
      />
    );
  }

  if (type === 'text' || type === 'tel' || type === 'number' || type === 'nid' || type === 'address') {
    const isNum = type === 'number';
    const isNid = type === 'nid';
    const isAddr = type === 'address';
    return (
      <div className="relative">
        {isAddr && <MapPin size={18} aria-hidden="true" className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#005756]" />}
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
          placeholder={isNid ? '14 رقم قومي' : isAddr ? 'الحي، الشارع، علامة مميزة...' : 'أدخل القيمة...'}
          className={`${inputBase} ${isAddr ? 'pr-11' : ''} ${unit ? 'pl-20' : ''} ${type === 'tel' || isNid ? 'text-right tabular-nums' : ''}`}
        />
        {unit && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-1 rounded-md">
            {unit}
          </span>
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
                active ? 'bg-[#F0F7F7] text-[#005756] border-[#005756] ring-1 ring-[#005756]/15' : 'bg-white text-slate-700 border-slate-200/80 hover:border-slate-300'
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
      <div role={isSingle ? 'radiogroup' : 'group'} className={type === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 gap-2' : 'space-y-2'}>
        {opts.map((opt) => {
          const active = isSingle ? value === opt : selected.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              role={isSingle ? 'radio' : undefined}
              aria-checked={isSingle ? active : undefined}
              aria-pressed={!isSingle ? active : undefined}
              onClick={() => handleSelect(opt)}
              className={`w-full min-h-[52px] px-4 py-3 rounded-xl border text-right flex items-center justify-between gap-3 transition-all cursor-pointer active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 ${
                active ? 'bg-[#F0F7F7] border-[#005756] text-[#005756] ring-1 ring-[#005756]/15' : 'bg-white border-slate-200/80 text-slate-700 hover:border-slate-300'
              }`}
            >
              <span className="text-sm font-semibold">{opt}</span>
              {isSingle ? (
                <span
                  aria-hidden="true"
                  className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                    active ? 'bg-[#005756] border-[#005756] text-white' : 'border-slate-300 bg-white'
                  }`}
                >
                  {active && <Check size={12} strokeWidth={2.6} />}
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
    const count = typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(max, value)) : 0;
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
          <input key={idx} type="text" value={names[idx] ?? ''} onChange={(e) => updateName(idx, e.target.value)} placeholder={`الاسم ${idx + 1}`} className="w-full h-12 px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus-visible:border-[#005756] focus-visible:ring-2 focus-visible:ring-[#005756]/20 transition-colors" />
        ))}
      </div>
    );
  }

  if (type === 'priority') {
    return (
      <div role="radiogroup" className="grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((lvl) => {
          const active = value === lvl;
          const critical = lvl === 5;
          const tone = active
            ? critical
              ? 'bg-rose-50 text-rose-700 border-rose-200/80 ring-1 ring-rose-300/60'
              : 'bg-[#F0F7F7] text-[#005756] border-[#005756] ring-1 ring-[#005756]/15'
            : critical
              ? 'bg-white text-rose-700 border-rose-200/70 hover:bg-rose-50/50'
              : 'bg-white text-slate-700 border-slate-200/80 hover:border-slate-300';
          return (
            <button key={lvl} type="button" role="radio" aria-checked={active} onClick={() => onChange(lvl)} className={`min-h-[52px] rounded-xl border text-base font-bold tabular-nums transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 ${tone}`}>
              {lvl}
            </button>
          );
        })}
      </div>
    );
  }

  const uploaded = toUploadMap(value);
  const docList = docs.length > 0 ? docs : ['مستند مرفق'];
  return (
    <div className="space-y-2">
      {docList.map((docLabel) => {
        const fileName = uploaded[docLabel];
        return (
          <label
            key={docLabel}
            className={`min-h-[56px] px-4 py-3 rounded-xl border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
              fileName ? 'bg-[#F0F7F7] border-[#005756] ring-1 ring-[#005756]/15' : 'bg-white border-dashed border-slate-300 hover:border-slate-400'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${fileName ? 'bg-[#005756] text-white' : 'bg-slate-100 text-slate-400'}`}>
                <FileText size={17} />
              </div>
              <div className="min-w-0 text-right">
                <span className="block text-sm font-semibold text-slate-800 truncate">{docLabel}</span>
                <span className="block text-[11px] text-slate-500 truncate">{fileName ? `تم الإرفاق: ${fileName}` : 'اضغط لرفع صورة أو ملف'}</span>
              </div>
            </div>
            <span className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${fileName ? 'bg-white text-[#005756] border border-[#CCE0E0]' : 'bg-slate-100/70 border border-slate-200/60 text-slate-700'}`}>
              {fileName ? <Check size={14} /> : <Upload size={14} />}
              <span>{fileName ? 'تغيير' : 'رفع'}</span>
            </span>
            <input
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onChange({ ...uploaded, [docLabel]: file.name });
              }}
            />
          </label>
        );
      })}
    </div>
  );
}
