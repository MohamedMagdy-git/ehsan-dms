'use client';

import React from 'react';
import type { SurveySection2Breadwinner } from '@/types';
import type { EditCaseMetaFields, UnifiedSurveyMode } from '../types';
import { ConditionalMedicalBlock } from './conditional-medical-block';
import { MemberIdentityDocsBlock } from './member-identity-docs-block';
import { MemberIdentityInputs } from './member-identity-inputs';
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
          memberPrefix="breadwinner"
          alwaysAdultCard
        />
      </div>
    </div>
  );
}
