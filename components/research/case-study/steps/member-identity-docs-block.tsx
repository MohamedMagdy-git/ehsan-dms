'use client';

import React from 'react';
import type { IdentityAttachments, SurveyAttachmentItem } from '@/types';
import { CalmFileUploader } from '@/components/ui/calm-file-uploader';
import { toSingleAttachmentFiles } from './attachment-helpers';

export interface MemberIdentityDocsBlockProps {
  age: number | null;
  identityDocs: IdentityAttachments;
  onChange: (next: IdentityAttachments) => void;
  attachmentMeta?: Record<string, SurveyAttachmentItem>;
  onAttachmentMetaChange?: (next: Record<string, SurveyAttachmentItem>) => void;
  memberPrefix?: string;
  alwaysAdultCard?: boolean;
}

export function MemberIdentityDocsBlock({
  age,
  identityDocs,
  onChange,
  attachmentMeta,
  onAttachmentMetaChange,
  memberPrefix = 'member',
  alwaysAdultCard = false,
}: MemberIdentityDocsBlockProps) {
  const isAgeUnset = !alwaysAdultCard && (age === null || age === undefined);
  const isMinor = !alwaysAdultCard && typeof age === 'number' && age < 18;

  const setSlot = (key: keyof IdentityAttachments, item?: SurveyAttachmentItem) => {
    onChange({ ...identityDocs, [key]: item?.name });
    if (onAttachmentMetaChange) {
      const nextMeta = { ...(attachmentMeta || {}) };
      if (item) nextMeta[key] = item;
      else delete nextMeta[key];
      onAttachmentMetaChange(nextMeta);
    }
  };

  return (
    <div id={`field-${memberPrefix}-identity-docs`} className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-700">مرفقات إثبات الهوية</span>
        <span className="text-[11px] font-medium text-slate-500 tabular-nums">
          {isAgeUnset
            ? 'أدخل السن أو الرقم القومي لتحديد المرفق المطلوب'
            : isMinor
              ? 'قاصر (< 18 سنة) — مطلوب شهادة الميلاد'
              : 'بالغ (18+ سنة) — مطلوب صورة البطاقة'}
        </span>
      </div>

      {isAgeUnset ? (
        <div className="p-3 rounded-xl border border-dashed border-slate-200 bg-white text-[11px] text-slate-500 text-center">
          يرجى إدخال السن أو الرقم القومي لإظهار حقل رفع شهادة الميلاد (للقاصر) أو البطاقة (للبالغ).
        </div>
      ) : isMinor ? (
        <CalmFileUploader
          id={`field-${memberPrefix}-birth-cert`}
          label="شهادة الميلاد"
          files={toSingleAttachmentFiles(
            `${memberPrefix}-birth-cert`,
            identityDocs.birthCertificate,
            attachmentMeta?.birthCertificate
          )}
          onUpload={(uploaded) => {
            if (uploaded[0]) setSlot('birthCertificate', uploaded[0]);
          }}
          onRemove={() => setSlot('birthCertificate', undefined)}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <CalmFileUploader
            id={`field-${memberPrefix}-id-front`}
            label="صورة البطاقة — وش"
            files={toSingleAttachmentFiles(
              `${memberPrefix}-id-front`,
              identityDocs.nationalIdFront,
              attachmentMeta?.nationalIdFront
            )}
            onUpload={(uploaded) => {
              if (uploaded[0]) setSlot('nationalIdFront', uploaded[0]);
            }}
            onRemove={() => setSlot('nationalIdFront', undefined)}
          />
          <CalmFileUploader
            id={`field-${memberPrefix}-id-back`}
            label="صورة البطاقة — ضهر"
            files={toSingleAttachmentFiles(
              `${memberPrefix}-id-back`,
              identityDocs.nationalIdBack,
              attachmentMeta?.nationalIdBack
            )}
            onUpload={(uploaded) => {
              if (uploaded[0]) setSlot('nationalIdBack', uploaded[0]);
            }}
            onRemove={() => setSlot('nationalIdBack', undefined)}
          />
        </div>
      )}
    </div>
  );
}
