'use client';

import React from 'react';
import type { SurveySection2Breadwinner } from '@/types';
import {
  BREADWINNER_EDUCATION_OPTIONS,
  BREADWINNER_WORK_OPTIONS,
  MARITAL_STATUS_OPTIONS,
} from '@/lib/survey-constants';
import { CalmFileUploader } from '@/components/ui/calm-file-uploader';
import { CalmSingleSelect } from '@/components/ui/calm-single-select';
import { toSingleAttachmentFiles } from './attachment-helpers';
import { VoiceDictationField } from './voice-dictation-field';

interface Step2SocialWorkBlockProps {
  section2: SurveySection2Breadwinner;
  onChange: (next: SurveySection2Breadwinner) => void;
  isOrphanNeedSelected: boolean;
}

const MARITAL_SELECT_OPTIONS = MARITAL_STATUS_OPTIONS.map((value) => ({
  value,
  label: value,
}));

const EDUCATION_SELECT_OPTIONS = BREADWINNER_EDUCATION_OPTIONS.map((value) => ({
  value,
  label: value,
}));

const WORK_SELECT_OPTIONS = BREADWINNER_WORK_OPTIONS.map((value) => ({
  value,
  label: value,
}));

export function Step2SocialWorkBlock({
  section2,
  onChange,
  isOrphanNeedSelected,
}: Step2SocialWorkBlockProps) {
  const isWidowedOrDivorced =
    section2.maritalStatus === 'أرمل/ة' ||
    section2.maritalStatus === 'مطلق/ة' ||
    section2.maritalStatus === 'منفصل/ة';

  return (
    <>
      <div id="field-s2-marital-status" className="space-y-1.5 pt-1">
        <label className="block text-xs font-bold text-slate-700">الحالة الاجتماعية</label>
        <CalmSingleSelect
          ariaLabel="الحالة الاجتماعية"
          options={MARITAL_SELECT_OPTIONS}
          value={section2.maritalStatus || null}
          onChange={(maritalStatus) => onChange({ ...section2, maritalStatus })}
          layout="grid"
          columns="grid-cols-2 sm:grid-cols-5 gap-2"
        />
      </div>

      {(isWidowedOrDivorced || isOrphanNeedSelected) && (
        <div className="pt-2 border-t border-slate-100">
          <CalmFileUploader
            id="field-s2-death-divorce-cert"
            label="شهادة الوفاة / قسيمة الطلاق"
            files={toSingleAttachmentFiles(
              's2-death-divorce',
              section2.deathOrDivorceCertificateFile,
              section2.attachmentMeta?.deathOrDivorce
            )}
            onUpload={(uploaded) => {
              const first = uploaded[0];
              if (!first) return;
              onChange({
                ...section2,
                deathOrDivorceCertificateFile: first.name,
                attachmentMeta: {
                  ...(section2.attachmentMeta || {}),
                  deathOrDivorce: first,
                },
              });
            }}
            onRemove={() => {
              const nextMeta = { ...(section2.attachmentMeta || {}) };
              delete nextMeta.deathOrDivorce;
              onChange({
                ...section2,
                deathOrDivorceCertificateFile: undefined,
                attachmentMeta: nextMeta,
              });
            }}
          />
        </div>
      )}

      <div id="field-s2-education-level" className="space-y-1.5 pt-1">
        <label className="block text-xs font-bold text-slate-700">المستوى التعليمي</label>
        <CalmSingleSelect
          ariaLabel="المستوى التعليمي"
          options={EDUCATION_SELECT_OPTIONS}
          value={section2.educationLevel || null}
          onChange={(educationLevel) => onChange({ ...section2, educationLevel })}
          layout="flex"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
        <div id="field-s2-work-ability" className="space-y-1.5 md:col-span-2">
          <label className="block text-xs font-bold text-slate-700">القدرة على العمل</label>
          <CalmSingleSelect
            ariaLabel="القدرة على العمل"
            options={WORK_SELECT_OPTIONS}
            value={section2.workAbility || null}
            onChange={(workAbility) => onChange({ ...section2, workAbility })}
            layout="grid"
            columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2"
          />
        </div>

        <div className="md:col-span-2">
          <VoiceDictationField
            fieldKey="step2_currentJob"
            label="المهنة / العمل الحالي (إن وجد)"
            value={section2.currentJob || ''}
            onChange={(val) => onChange({ ...section2, currentJob: val })}
            placeholder="مثال: عامل يومية، بائع، ربة منزل..."
          />
        </div>
      </div>
    </>
  );
}
