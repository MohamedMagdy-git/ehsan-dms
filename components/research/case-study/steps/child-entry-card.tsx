'use client';

import React, { useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { SurveyChildEntry } from '@/types';
import { CHILD_EDUCATION_OPTIONS, CHILD_WORK_OPTIONS } from '@/lib/survey-constants';
import { ConditionalMedicalBlock } from './conditional-medical-block';
import { MemberIdentityDocsBlock } from './member-identity-docs-block';
import { MemberIdentityInputs } from './member-identity-inputs';

interface ChildEntryCardProps {
  child: SurveyChildEntry;
  index: number;
  isNew?: boolean;
  onUpdate: (updater: (prev: SurveyChildEntry) => SurveyChildEntry) => void;
  onSave: () => void;
  onCancel: () => void;
}

const SOFT_SELECTED =
  'bg-[var(--brand-tint)] border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold';
const SOFT_UNSELECTED =
  'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 font-medium';

export function ChildEntryCard({
  child,
  index,
  isNew = false,
  onUpdate,
  onSave,
  onCancel,
}: ChildEntryCardProps) {
  const [nameError, setNameError] = useState(false);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const hasAge = typeof child.age === 'number';
  const isMinor = hasAge && (child.age as number) < 18;
  const memberPrefix = `child_${index + 1}`;

  const handleSaveClick = () => {
    if (!child.name.trim()) {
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
              ? 'إضافة ابن جديد'
              : `تعديل بيانات: ${child.name.trim() || `الابن رقم ${index + 1}`}`}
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
            اسم الابن / الابنة <span className="text-rose-600">*</span>
          </label>
          <input
            ref={nameInputRef}
            id={`field-${memberPrefix}-name`}
            type="text"
            value={child.name}
            onChange={(e) => {
              if (nameError && e.target.value.trim()) setNameError(false);
              onUpdate((prev) => ({ ...prev, name: e.target.value }));
            }}
            placeholder="اسم الابن أو الابنة..."
            className={`w-full h-10 px-3 text-xs font-semibold bg-white border rounded-xl focus:outline-hidden ${
              nameError
                ? 'border-rose-400 focus:border-rose-500'
                : 'border-slate-200 focus:border-[var(--brand-primary)]'
            }`}
          />
          {nameError && (
            <p className="text-[11px] font-medium text-rose-600">
              يرجى إدخال اسم الابن قبل الحفظ
            </p>
          )}
        </div>

        <MemberIdentityInputs
          memberPrefix={memberPrefix}
          nationalId={child.nationalId}
          birthDate={child.birthDate}
          age={child.age}
          gender={child.gender || ''}
          maxAge={100}
          nationalIdPlaceholder="3xxxxxxxxxxxxx"
          nationalIdOptional
          onChange={(updates) => onUpdate((prev) => ({ ...prev, ...updates }))}
        />

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">حالة العمل</label>
          <div className="grid grid-cols-3 gap-1.5">
            {CHILD_WORK_OPTIONS.map((wk) => (
              <button
                key={wk}
                type="button"
                onClick={() => onUpdate((prev) => ({ ...prev, workStatus: wk }))}
                className={`min-h-[40px] px-2.5 py-2 rounded-xl text-xs border transition-colors cursor-pointer ${
                  child.workStatus === wk ? SOFT_SELECTED : SOFT_UNSELECTED
                }`}
              >
                {wk}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-bold text-slate-700">المرحلة التعليمية</label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CHILD_EDUCATION_OPTIONS.map((ed) => (
            <button
              key={ed}
              type="button"
              onClick={() => onUpdate((prev) => ({ ...prev, educationStatus: ed }))}
              className={`min-h-[42px] px-3 py-2 rounded-xl text-xs border transition-colors cursor-pointer ${
                child.educationStatus === ed ? SOFT_SELECTED : SOFT_UNSELECTED
              }`}
            >
              {ed}
            </button>
          ))}
        </div>
      </div>

      <ConditionalMedicalBlock
        questionLabel="هل يعاني هذا الابن من مرض مزمن أو إعاقة؟"
        medical={child.medical}
        onChange={(nextMed) => onUpdate((prev) => ({ ...prev, medical: nextMed }))}
        memberPrefix={memberPrefix}
      />

      <MemberIdentityDocsBlock
        age={child.age}
        identityDocs={child.identityDocs}
        onChange={(nextDocs) => onUpdate((prev) => ({ ...prev, identityDocs: nextDocs }))}
        attachmentMeta={child.attachmentMeta}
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
