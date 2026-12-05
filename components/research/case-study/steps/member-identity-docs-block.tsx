'use client';

import React from 'react';
import type { IdentityAttachments } from '@/types';
import { CalmFileUploader } from '@/components/ui/calm-file-uploader';
import { toSingleAttachmentFiles } from './attachment-helpers';

export interface MemberIdentityDocsBlockProps {
  age: number | null;
  identityDocs: IdentityAttachments;
  onChange: (next: IdentityAttachments) => void;
  memberPrefix?: string;
  alwaysAdultCard?: boolean;
}

export function MemberIdentityDocsBlock({
  age,
  identityDocs,
  onChange,
  memberPrefix = 'member',
  alwaysAdultCard = false,
}: MemberIdentityDocsBlockProps) {
  const isAgeUnset = !alwaysAdultCard && (age === null || age === undefined);
  const isMinor = !alwaysAdultCard && typeof age === 'number' && age < 18;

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
            identityDocs.birthCertificate
          )}
          onUpload={(uploaded) => {
            const first = uploaded[0];
            if (!first) return;
            onChange({ ...identityDocs, birthCertificate: first.name });
          }}
          onRemove={() =>
            onChange({ ...identityDocs, birthCertificate: undefined })
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <CalmFileUploader
            id={`field-${memberPrefix}-id-front`}
            label="صورة البطاقة — وش"
            files={toSingleAttachmentFiles(
              `${memberPrefix}-id-front`,
              identityDocs.nationalIdFront
            )}
            onUpload={(uploaded) => {
              const first = uploaded[0];
              if (!first) return;
              onChange({ ...identityDocs, nationalIdFront: first.name });
            }}
            onRemove={() =>
              onChange({ ...identityDocs, nationalIdFront: undefined })
            }
          />
          <CalmFileUploader
            id={`field-${memberPrefix}-id-back`}
            label="صورة البطاقة — ضهر"
            files={toSingleAttachmentFiles(
              `${memberPrefix}-id-back`,
              identityDocs.nationalIdBack
            )}
            onUpload={(uploaded) => {
              const first = uploaded[0];
              if (!first) return;
              onChange({ ...identityDocs, nationalIdBack: first.name });
            }}
            onRemove={() =>
              onChange({ ...identityDocs, nationalIdBack: undefined })
            }
          />
        </div>
      )}
    </div>
  );
}
