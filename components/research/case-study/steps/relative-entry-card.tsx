'use client';

import React, { useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { SurveyRelativeEntry } from '@/types';
import {
  MARITAL_STATUS_OPTIONS,
  RELATIVE_EDUCATION_OPTIONS,
  RELATIVE_RELATION_OPTIONS,
  RELATIVE_WORK_OPTIONS,
} from '@/lib/survey-constants';
import { ConditionalMedicalBlock } from './conditional-medical-block';
import { MemberIdentityDocsBlock } from './member-identity-docs-block';
import { MemberIdentityInputs } from './member-identity-inputs';

interface RelativeEntryCardProps {
  rel: SurveyRelativeEntry;
  index: number;
  isNew?: boolean;
  onUpdate: (updater: (prev: SurveyRelativeEntry) => SurveyRelativeEntry) => void;
  onSave: () => void;
  onCancel: () => void;
}

const SOFT_SELECTED =
  'bg-[var(--brand-tint)] border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold';
const SOFT_UNSELECTED =
  'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 font-medium';

export function RelativeEntryCard({
  rel,
  index,
  isNew = false,
  onUpdate,
  onSave,
  onCancel,
}: RelativeEntryCardProps) {
  const [nameError, setNameError] = useState(false);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const hasAge = typeof rel.age === 'number';
  const isMinor = hasAge && (rel.age as number) < 18;
  const memberPrefix = `relative_${index + 1}`;

  const handleSaveClick = () => {
    if (!rel.fullNameQuad.trim()) {
      setNameError(true);
      nameInputRef.current?.focus();
      return;
    }
    setNameError(false);
    onSave();
  };

  return (
    <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="w-6 h-6 rounded-lg bg-[var(--brand-tint)] border border-[var(--brand-primary)]/40 text-[var(--brand-primary)] text-xs font-bold flex items-center justify-center tabular-nums">
            {index + 1}
          </span>
          <span className="text-xs font-bold text-slate-900">
            {isNew
              ? 'إضافة فرد مقيم'
              : `تعديل بيانات: ${rel.fullNameQuad.trim() || `الفرد المقيم رقم ${index + 1}`}`}
          </span>
        </div>

        <span className="text-[11px] font-medium text-slate-500 tabular-nums">
          {!hasAge
            ? 'أدخل السن لتحديد المرفق المطلوب'
            : isMinor
              ? 'قاصر — مطلوب شهادة الميلاد'
              : 'بالغ — مطلوب صورة البطاقة'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700">
            الاسم رباعي <span className="text-rose-600">*</span>
          </label>
          <input
            ref={nameInputRef}
            id={`field-${memberPrefix}-name`}
            type="text"
            value={rel.fullNameQuad}
            onChange={(e) => {
              if (nameError && e.target.value.trim()) setNameError(false);
              onUpdate((prev) => ({ ...prev, fullNameQuad: e.target.value }));
            }}
            placeholder="الاسم رباعي بالكامل..."
            className={`w-full h-10 px-3 text-xs font-semibold bg-white border rounded-xl focus:outline-hidden ${
              nameError
                ? 'border-rose-400 focus:border-rose-500'
                : 'border-slate-200 focus:border-[var(--brand-primary)]'
            }`}
          />
          {nameError && (
            <p className="text-[11px] font-medium text-rose-600">
              يرجى إدخال اسم الفرد المقيم قبل الحفظ
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            صلة القرابة بعائل الأسرة
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {RELATIVE_RELATION_OPTIONS.map((relType) => (
              <button
                key={relType}
                type="button"
                onClick={() =>
                  onUpdate((prev) => ({ ...prev, relationToBreadwinner: relType }))
                }
                className={`min-h-[40px] px-2 py-2 rounded-xl text-[11px] border transition-colors cursor-pointer ${
                  rel.relationToBreadwinner === relType ? SOFT_SELECTED : SOFT_UNSELECTED
                }`}
              >
                {relType}
              </button>
            ))}
          </div>
        </div>

        <MemberIdentityInputs
          memberPrefix={memberPrefix}
          nationalId={rel.nationalId}
          birthDate={rel.birthDate}
          age={rel.age}
          gender={rel.gender || ''}
          maxAge={120}
          nationalIdPlaceholder="2xxxxxxxxxxxxx"
          onChange={(updates) => onUpdate((prev) => ({ ...prev, ...updates }))}
        />
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-bold text-slate-700">الحالة الاجتماعية</label>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {MARITAL_STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => onUpdate((prev) => ({ ...prev, maritalStatus: st }))}
              className={`min-h-[40px] px-2.5 py-2 rounded-xl text-xs border transition-colors cursor-pointer ${
                rel.maritalStatus === st ? SOFT_SELECTED : SOFT_UNSELECTED
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-bold text-slate-700">المرحلة / المستوى التعليمي</label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {RELATIVE_EDUCATION_OPTIONS.map((ed) => (
            <button
              key={ed}
              type="button"
              onClick={() => onUpdate((prev) => ({ ...prev, educationLevel: ed }))}
              className={`min-h-[40px] px-2.5 py-2 rounded-xl text-xs border transition-colors cursor-pointer ${
                rel.educationLevel === ed ? SOFT_SELECTED : SOFT_UNSELECTED
              }`}
            >
              {ed}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-bold text-slate-700">القدرة على العمل</label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {RELATIVE_WORK_OPTIONS.map((wk) => (
            <button
              key={wk}
              type="button"
              onClick={() => onUpdate((prev) => ({ ...prev, workAbility: wk }))}
              className={`min-h-[40px] px-2.5 py-2 rounded-xl text-xs border transition-colors cursor-pointer ${
                rel.workAbility === wk ? SOFT_SELECTED : SOFT_UNSELECTED
              }`}
            >
              {wk}
            </button>
          ))}
        </div>
      </div>

      <ConditionalMedicalBlock
        questionLabel="هل يعاني هذا الفرد من مرض مزمن أو إعاقة؟"
        medical={rel.medical}
        onChange={(nextMed) => onUpdate((prev) => ({ ...prev, medical: nextMed }))}
        memberPrefix={memberPrefix}
      />

      <MemberIdentityDocsBlock
        age={rel.age}
        identityDocs={rel.identityDocs}
        onChange={(nextDocs) => onUpdate((prev) => ({ ...prev, identityDocs: nextDocs }))}
        attachmentMeta={rel.attachmentMeta}
        onAttachmentMetaChange={(nextMeta) =>
          onUpdate((prev) => ({ ...prev, attachmentMeta: nextMeta }))
        }
        memberPrefix={memberPrefix}
      />

      <div className="pt-2 border-t border-slate-200/80 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <X size={14} />
          <span>إلغاء</span>
        </button>
        <button
          type="button"
          onClick={handleSaveClick}
          className="px-5 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Check size={14} />
          <span>حفظ البيانات</span>
        </button>
      </div>
    </div>
  );
}
