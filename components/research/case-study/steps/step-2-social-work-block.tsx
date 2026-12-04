'use client';

import React from 'react';
import type { SurveySection2Breadwinner } from '@/types';
import {
  BREADWINNER_EDUCATION_OPTIONS,
  BREADWINNER_WORK_OPTIONS,
  MARITAL_STATUS_OPTIONS,
} from '@/lib/survey-constants';
import { CalmFileUploader } from '@/components/ui/calm-file-uploader';
import { toSingleAttachmentFiles } from './attachment-helpers';
import { VoiceDictationField } from './voice-dictation-field';

interface Step2SocialWorkBlockProps {
  section2: SurveySection2Breadwinner;
  onChange: (next: SurveySection2Breadwinner) => void;
  isOrphanNeedSelected: boolean;
}

const SOFT_SELECTED =
  'bg-[var(--brand-tint)] border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold';
const SOFT_UNSELECTED =
  'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium';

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
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {MARITAL_STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => onChange({ ...section2, maritalStatus: st })}
              className={`px-3 py-2 rounded-lg text-xs border transition-colors cursor-pointer ${
                section2.maritalStatus === st ? SOFT_SELECTED : SOFT_UNSELECTED
              }`}
            >
              {st}
            </button>
          ))}
        </div>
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
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5">
          {BREADWINNER_EDUCATION_OPTIONS.map((ed) => (
            <button
              key={ed}
              type="button"
              onClick={() => onChange({ ...section2, educationLevel: ed })}
              className={`px-2 py-2 rounded-lg text-[11px] border transition-colors cursor-pointer ${
                section2.educationLevel === ed ? SOFT_SELECTED : SOFT_UNSELECTED
              }`}
            >
              {ed}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
        <div id="field-s2-work-ability" className="space-y-1.5 md:col-span-2">
          <label className="block text-xs font-bold text-slate-700">القدرة على العمل</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {BREADWINNER_WORK_OPTIONS.map((wk) => (
              <button
                key={wk}
                type="button"
                onClick={() => onChange({ ...section2, workAbility: wk })}
                className={`px-2.5 py-2 rounded-lg text-xs border transition-colors cursor-pointer ${
                  section2.workAbility === wk ? SOFT_SELECTED : SOFT_UNSELECTED
                }`}
              >
                {wk}
              </button>
            ))}
          </div>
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
