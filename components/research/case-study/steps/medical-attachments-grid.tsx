'use client';

import React from 'react';
import type { MemberMedicalAttachments, MemberMedicalBlock } from '@/types';
import { CalmFileUploader } from '@/components/ui/calm-file-uploader';
import { toSingleAttachmentFiles } from './attachment-helpers';

interface MedicalAttachmentsGridProps {
  medical: MemberMedicalBlock;
  onChange: (next: MemberMedicalBlock) => void;
  memberPrefix: string;
}

const MEDICAL_SLOTS: Array<{
  key: keyof MemberMedicalAttachments;
  label: string;
}> = [
  { key: 'recentMedicalReport', label: 'تقرير طبي حديث' },
  { key: 'treatmentPrescription', label: 'روشتة العلاج' },
  { key: 'labTestsAndRays', label: 'تحاليل وأشعة' },
  { key: 'insuranceCard', label: 'كارت التأمين' },
];

export function MedicalAttachmentsGrid({
  medical,
  onChange,
  memberPrefix,
}: MedicalAttachmentsGridProps) {
  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold text-slate-700">المرفقات الطبية للفرد</label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {MEDICAL_SLOTS.map((slot) => (
          <CalmFileUploader
            key={slot.key}
            id={`field-${memberPrefix}-medical-${slot.key}`}
            label={slot.label}
            files={toSingleAttachmentFiles(
              `${memberPrefix}-${slot.key}`,
              medical.attachments[slot.key],
              medical.attachmentMeta?.[slot.key]
            )}
            onUpload={(uploaded) => {
              const first = uploaded[0];
              if (!first) return;
              onChange({
                ...medical,
                attachments: { ...medical.attachments, [slot.key]: first.name },
                attachmentMeta: { ...medical.attachmentMeta, [slot.key]: first },
              });
            }}
            onRemove={() => {
              const nextMeta = { ...(medical.attachmentMeta || {}) };
              delete nextMeta[slot.key];
              onChange({
                ...medical,
                attachments: { ...medical.attachments, [slot.key]: undefined },
                attachmentMeta: nextMeta,
              });
            }}
          />
        ))}
      </div>
    </div>
  );
}
