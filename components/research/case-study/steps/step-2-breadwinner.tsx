'use client';

import React from 'react';
import type { SurveySection2Breadwinner } from '@/types';
import {
  calculateAgeFromBirthDate,
  parseEgyptianNationalId,
} from '../utils/egyptian-national-id';
import type { EditCaseMetaFields, UnifiedSurveyMode } from '../types';
import { ConditionalMedicalBlock } from './conditional-medical-block';
import { MemberIdentityDocsBlock } from './member-identity-docs-block';
import { Step2PayoutMeta } from './step-2-payout-meta';
import { Step2SocialWorkBlock } from './step-2-social-work-block';

export interface Step2BreadwinnerProps {
  section2: SurveySection2Breadwinner;
  onChange: (next: SurveySection2Breadwinner) => void;
  isOrphanNeedSelected: boolean;
  mode?: UnifiedSurveyMode;
  editMeta?: EditCaseMetaFields;
  onUpdateEditMeta?: (updates: Partial<EditCaseMetaFields>) => void;
}

export function Step2Breadwinner({
  section2,
  onChange,
  isOrphanNeedSelected,
  mode = 'survey',
  editMeta,
  onUpdateEditMeta,
}: Step2BreadwinnerProps) {
  const parsedId = parseEgyptianNationalId(section2.nationalId);

  const handleNationalIdChange = (rawVal: string) => {
    const digits = rawVal.replace(/\D/g, '').slice(0, 14);
    const parsed = parseEgyptianNationalId(digits);
    if (parsed.isValid && parsed.birthDate && typeof parsed.age === 'number') {
      onChange({
        ...section2,
        nationalId: digits,
        birthDate: parsed.birthDate,
        age: parsed.age,
      });
    } else {
      onChange({ ...section2, nationalId: digits });
    }
  };

  const handleBirthDateChange = (nextDate: string) => {
    const computedAge = calculateAgeFromBirthDate(nextDate);
    onChange({
      ...section2,
      birthDate: nextDate,
      age: computedAge !== null ? computedAge : section2.age,
    });
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h4 className="text-xs font-bold text-slate-800">
            البيانات الشخصية لعائل الأسرة
          </h4>
          <span className="px-2.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold tabular-nums">
            {section2.age < 18 ? 'قاصر (< 18 سنة)' : `بالغ (${section2.age || 0} سنة)`}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">
              اسم عائل الأسرة <span className="text-rose-600">*</span>
            </label>
            <input
              id="field-s2-full-name"
              type="text"
              value={section2.fullName}
              onChange={(e) => onChange({ ...section2, fullName: e.target.value })}
              placeholder="الاسم الرباعي لعائل الأسرة..."
              className="w-full h-10 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">
              رقم التليفون <span className="text-rose-600">*</span>
            </label>
            <input
              id="field-s2-phone"
              type="tel"
              dir="ltr"
              value={section2.phone}
              onChange={(e) =>
                onChange({
                  ...section2,
                  phone: e.target.value.replace(/\D/g, '').slice(0, 11),
                })
              }
              placeholder="01xxxxxxxxx"
              className="w-full h-10 px-3 text-xs font-bold tabular-nums text-right bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700">
                الرقم القومي (14 رقماً)
              </label>
              {section2.nationalId.length > 0 && (
                <span
                  className={`text-[11px] font-semibold tabular-nums ${
                    parsedId.isValid ? 'text-[var(--brand-primary)]' : 'text-rose-600'
                  }`}
                >
                  {parsedId.isValid
                    ? 'تم استخراج السن تلقائياً'
                    : `${section2.nationalId.length}/14`}
                </span>
              )}
            </div>
            <input
              id="field-s2-national-id"
              type="text"
              inputMode="numeric"
              dir="ltr"
              value={section2.nationalId}
              onChange={(e) => handleNationalIdChange(e.target.value)}
              placeholder="2xxxxxxxxxxxxx"
              className="w-full h-10 px-3 text-xs font-bold tabular-nums text-right bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
            />
            {section2.nationalId.length > 0 && !parsedId.isValid && parsedId.errorMessage && (
              <p className="text-[11px] text-rose-600">{parsedId.errorMessage}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">تاريخ الميلاد</label>
              <input
                type="date"
                value={section2.birthDate}
                onChange={(e) => handleBirthDateChange(e.target.value)}
                className="w-full h-10 px-2.5 text-xs font-semibold tabular-nums bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">السن (سنة)</label>
              <input
                type="number"
                min={0}
                max={120}
                value={section2.age ?? ''}
                onChange={(e) =>
                  onChange({ ...section2, age: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full h-10 px-3 text-xs font-bold tabular-nums bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
              />
            </div>
          </div>
        </div>

        {mode === 'edit' && editMeta && onUpdateEditMeta && (
          <Step2PayoutMeta
            phone={section2.phone}
            editMeta={editMeta}
            onUpdateEditMeta={onUpdateEditMeta}
          />
        )}

        <Step2SocialWorkBlock
          section2={section2}
          onChange={onChange}
          isOrphanNeedSelected={isOrphanNeedSelected}
        />
      </div>

      <ConditionalMedicalBlock
        questionLabel="هل يعاني عائل الأسرة من مرض مزمن أو إعاقة؟"
        medical={section2.medical}
        onChange={(nextMedical) => onChange({ ...section2, medical: nextMedical })}
        memberPrefix="breadwinner"
      />

      <div className="p-4 rounded-xl border border-slate-200 bg-white">
        <MemberIdentityDocsBlock
          age={section2.age || 30}
          identityDocs={section2.identityDocs}
          onChange={(nextDocs) => onChange({ ...section2, identityDocs: nextDocs })}
          memberPrefix="breadwinner"
          alwaysAdultCard
        />
      </div>
    </div>
  );
}
