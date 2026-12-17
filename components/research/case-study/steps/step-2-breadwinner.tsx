'use client';

import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type { SurveySection2Breadwinner } from '@/types';
import type { EditCaseMetaFields, UnifiedSurveyMode } from '../types';
import {
  normalizeEgyptianDigits,
  validateEgyptianPhone,
  type DuplicateCaseMatch,
} from '../utils/study-validation';
import { ConditionalMedicalBlock } from './conditional-medical-block';
import { MemberIdentityDocsBlock } from './member-identity-docs-block';
import { MemberIdentityInputs } from './member-identity-inputs';
import { Step2PayoutMeta } from './step-2-payout-meta';
import { Step2SocialWorkBlock } from './step-2-social-work-block';

export interface Step2BreadwinnerProps {
  section2: SurveySection2Breadwinner;
  onChange: (next: SurveySection2Breadwinner) => void;
  isOrphanNeedSelected: boolean;
  duplicateNationalIdMatch?: DuplicateCaseMatch | null;
  mode?: UnifiedSurveyMode;
  editMeta?: EditCaseMetaFields;
  onUpdateEditMeta?: (updates: Partial<EditCaseMetaFields>) => void;
}

export function Step2Breadwinner({
  section2,
  onChange,
  isOrphanNeedSelected,
  duplicateNationalIdMatch = null,
  mode = 'survey',
  editMeta,
  onUpdateEditMeta,
}: Step2BreadwinnerProps) {
  const phoneCheck = validateEgyptianPhone(section2.phone);
  const showPhoneError = section2.phone.length > 0 && !phoneCheck.isValid;

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h4 className="text-xs font-bold text-slate-800">
            البيانات الشخصية لعائل الأسرة
          </h4>
          <span className="px-2.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold tabular-nums">
            {section2.age === null
              ? 'السن غير محدد'
              : section2.age < 18
                ? 'قاصر (< 18 سنة)'
                : `بالغ (${section2.age} سنة)`}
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
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-bold text-slate-700">
                رقم التليفون <span className="text-rose-600">*</span>
              </label>
              {section2.phone.length > 0 && (
                <span
                  className={`text-[11px] font-semibold tabular-nums ${
                    phoneCheck.isValid ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {section2.phone.length}/11
                </span>
              )}
            </div>
            <input
              id="field-s2-phone"
              type="tel"
              dir="ltr"
              value={section2.phone}
              onChange={(e) =>
                onChange({
                  ...section2,
                  phone: normalizeEgyptianDigits(e.target.value).replace(/\D/g, '').slice(0, 11),
                })
              }
              placeholder="01xxxxxxxxx"
              aria-invalid={showPhoneError}
              className={`w-full h-10 px-3 text-xs font-bold tabular-nums text-right bg-slate-50 border rounded-xl focus:bg-white focus:outline-hidden ${
                showPhoneError
                  ? 'border-rose-300 focus:border-rose-500'
                  : 'border-slate-200 focus:border-[var(--brand-primary)]'
              }`}
            />
            {showPhoneError && phoneCheck.errorMessage && (
              <p className="text-[11px] text-rose-600 leading-snug">
                {phoneCheck.errorMessage}
              </p>
            )}
          </div>

          <MemberIdentityInputs
            memberPrefix="breadwinner"
            nationalIdFieldId="field-s2-national-id"
            nationalId={section2.nationalId}
            birthDate={section2.birthDate}
            age={section2.age}
            gender={section2.gender || ''}
            inputBgClass="bg-slate-50"
            nationalIdPlaceholder="2xxxxxxxxxxxxx"
            onChange={(updates) => onChange({ ...section2, ...updates })}
          />
        </div>

        {duplicateNationalIdMatch && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-50/80 border border-rose-200/90 flex items-start gap-2.5 text-right"
          >
            <AlertTriangle size={16} className="text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5 text-xs">
              <p className="font-bold text-rose-900">
                تنبيه: الرقم القومي مسجل بالفعل في حالة أخرى
              </p>
              <p className="text-rose-800 leading-relaxed">
                مسجل باسم{' '}
                <span className="font-bold">{duplicateNationalIdMatch.caseName}</span>{' '}
                (رقم الملف:{' '}
                <span className="font-bold tabular-nums">{duplicateNationalIdMatch.code}</span>)
                {!duplicateNationalIdMatch.isHeadOfHousehold &&
                duplicateNationalIdMatch.matchedMemberName
                  ? ` — كأحد أفراد الأسرة (${duplicateNationalIdMatch.matchedMemberName})`
                  : ''}
                . يرجى المراجعة لتجنب ازدواجية التسجيل.
              </p>
            </div>
          </div>
        )}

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
          age={section2.age}
          identityDocs={section2.identityDocs}
          onChange={(nextDocs) => onChange({ ...section2, identityDocs: nextDocs })}
          attachmentMeta={section2.attachmentMeta}
          onAttachmentMetaChange={(nextMeta) =>
            onChange({ ...section2, attachmentMeta: nextMeta })
          }
          memberPrefix="breadwinner"
          alwaysAdultCard
        />
      </div>
    </div>
  );
}
