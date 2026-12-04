'use client';

import React from 'react';
import {
  calculateAgeFromBirthDate,
  parseEgyptianNationalId,
} from '../utils/egyptian-national-id';

export interface MemberIdentityInputsProps {
  memberPrefix: string;
  nationalId: string;
  birthDate: string;
  age: number;
  maxAge?: number;
  nationalIdPlaceholder?: string;
  nationalIdOptional?: boolean;
  onChange: (updates: {
    nationalId?: string;
    birthDate?: string;
    age?: number;
  }) => void;
}

export function MemberIdentityInputs({
  memberPrefix,
  nationalId,
  birthDate,
  age,
  maxAge = 120,
  nationalIdPlaceholder = '3xxxxxxxxxxxxx',
  nationalIdOptional = false,
  onChange,
}: MemberIdentityInputsProps) {
  const parsedId = parseEgyptianNationalId(nationalId);

  return (
    <>
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label className="block text-xs font-bold text-slate-700">
            الرقم القومي{' '}
            {nationalIdOptional && (
              <span className="text-slate-400 font-normal">(اختياري)</span>
            )}
          </label>
          {nationalId.length > 0 && (
            <span
              className={`text-[11px] font-semibold tabular-nums ${
                parsedId.isValid ? 'text-[var(--brand-primary)]' : 'text-rose-600'
              }`}
            >
              {parsedId.isValid ? 'تم استخراج السن تلقائياً' : `${nationalId.length}/14`}
            </span>
          )}
        </div>
        <input
          id={`field-${memberPrefix}-national-id`}
          type="text"
          inputMode="numeric"
          dir="ltr"
          value={nationalId}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '').slice(0, 14);
            const parsed = parseEgyptianNationalId(digits);
            onChange({
              nationalId: digits,
              birthDate: parsed.isValid && parsed.birthDate ? parsed.birthDate : birthDate,
              age: parsed.isValid && typeof parsed.age === 'number' ? parsed.age : age,
            });
          }}
          placeholder={nationalIdPlaceholder}
          className="w-full h-10 px-3 text-xs font-bold tabular-nums text-right bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-[var(--brand-primary)]"
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700">تاريخ الميلاد</label>
          <input
            id={`field-${memberPrefix}-birth-date`}
            type="date"
            value={birthDate}
            onChange={(e) => {
              const nextDate = e.target.value;
              const computedAge = calculateAgeFromBirthDate(nextDate);
              onChange({
                birthDate: nextDate,
                age: computedAge !== null ? computedAge : age,
              });
            }}
            className="w-full h-10 px-2.5 text-xs font-semibold tabular-nums bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-[var(--brand-primary)]"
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
            onChange={(e) =>
              onChange({ age: Math.max(0, Number(e.target.value) || 0) })
            }
            className="w-full h-10 px-3 text-xs font-bold tabular-nums bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-[var(--brand-primary)]"
          />
        </div>
      </div>
    </>
  );
}
