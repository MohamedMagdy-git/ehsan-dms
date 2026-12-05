'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';
import type { MemberGender } from '@/types';
import {
  useNationalIdLookup,
  type IdentityFieldUpdates,
} from '../hooks/use-national-id-lookup';

export interface MemberIdentityInputsProps {
  memberPrefix: string;
  nationalId: string;
  birthDate: string;
  age: number | null;
  gender?: MemberGender | '';
  maxAge?: number;
  nationalIdPlaceholder?: string;
  nationalIdOptional?: boolean;
  nationalIdFieldId?: string;
  inputBgClass?: string;
  onChange: (updates: IdentityFieldUpdates) => void;
}

const GENDER_OPTIONS: MemberGender[] = ['ذكر', 'أنثى'];

export function MemberIdentityInputs({
  memberPrefix,
  nationalId,
  birthDate,
  age,
  gender = '',
  maxAge = 120,
  nationalIdPlaceholder = '3xxxxxxxxxxxxx',
  nationalIdOptional = false,
  nationalIdFieldId,
  inputBgClass = 'bg-white',
  onChange,
}: MemberIdentityInputsProps) {
  const {
    parsedId,
    normalizedBirthDate,
    isExtracting,
    showSuccessBadge,
    handleNationalIdChange,
    handleBirthDateChange,
    handleAgeChange,
    handleGenderChange,
  } = useNationalIdLookup({
    nationalId,
    birthDate,
    age,
    gender,
    onChange,
  });

  const inputBase = `w-full h-10 px-3 text-xs font-bold tabular-nums ${inputBgClass} border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]`;

  return (
    <>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <label className="block text-xs font-bold text-slate-700">
            الرقم القومي{' '}
            {nationalIdOptional ? (
              <span className="text-slate-400 font-normal">(اختياري)</span>
            ) : (
              <span className="text-slate-400 font-normal">(14 رقماً)</span>
            )}
          </label>
          {nationalId.length > 0 && (
            <span
              className={`text-[11px] font-semibold tabular-nums ${
                isExtracting
                  ? 'text-slate-500'
                  : parsedId.isValid
                    ? 'text-emerald-700'
                    : 'text-rose-600'
              }`}
            >
              {isExtracting ? 'جاري الفحص...' : `${nationalId.length}/14`}
            </span>
          )}
        </div>

        <input
          id={nationalIdFieldId || `field-${memberPrefix}-national-id`}
          type="text"
          inputMode="numeric"
          dir="ltr"
          value={nationalId}
          onChange={(e) => handleNationalIdChange(e.target.value)}
          placeholder={nationalIdPlaceholder}
          className={`${inputBase} text-right`}
        />

        {isExtracting && (
          <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 font-medium animate-pulse pt-0.5">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400 shrink-0" />
            <span>جاري قراءة البيانات واشتقاق العمر...</span>
          </p>
        )}

        {!isExtracting && showSuccessBadge && (
          <p className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-md font-medium transition-opacity duration-200 opacity-100 mt-0.5">
            <span>✓ تم استخراج السن وتاريخ الميلاد والنوع تلقائياً</span>
          </p>
        )}

        {!isExtracting &&
          nationalId.length > 0 &&
          !parsedId.isValid &&
          parsedId.errorMessage && (
            <p className="text-[11px] text-rose-600">{parsedId.errorMessage}</p>
          )}
      </div>

      <div
        className={`grid grid-cols-2 gap-2.5 transition-opacity duration-200 ${
          isExtracting ? 'opacity-50 pointer-events-none' : 'opacity-100'
        }`}
      >
        <div className="col-span-2 space-y-1">
          <label className="block text-xs font-bold text-slate-700">تاريخ الميلاد</label>
          <input
            id={`field-${memberPrefix}-birth-date`}
            type="date"
            value={normalizedBirthDate}
            onChange={(e) => handleBirthDateChange(e.target.value)}
            className={`w-full h-10 px-2.5 text-xs font-semibold tabular-nums ${inputBgClass} border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]`}
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700">السن (سنة)</label>
          <input
            id={`field-${memberPrefix}-age`}
            type="number"
            min={0}
            max={maxAge}
            value={age ?? ''}
            placeholder="--"
            onChange={(e) => handleAgeChange(e.target.value)}
            className={inputBase}
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700">النوع</label>
          <div
            id={`field-${memberPrefix}-gender`}
            role="radiogroup"
            aria-label="النوع"
            className="grid grid-cols-2 gap-1 h-10 p-1 rounded-xl border border-slate-200 bg-slate-50/90"
          >
            {GENDER_OPTIONS.map((option) => {
              const selected = gender === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleGenderChange(option)}
                  className={`rounded-lg text-xs transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[var(--brand-tint)] border border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold'
                      : 'text-slate-600 hover:bg-white font-medium'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
