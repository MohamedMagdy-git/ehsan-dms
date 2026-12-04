'use client';

import React from 'react';
import type { MemberMedicalBlock } from '@/types';
import { HEALTH_COVERAGE_OPTIONS } from '@/lib/survey-constants';
import { CalmBooleanToggle } from '@/components/ui/calm-boolean-toggle';
import { MedicalAttachmentsGrid } from './medical-attachments-grid';
import { Step2ChronicDiseasesGrid } from './step-2-chronic-diseases-grid';

export interface ConditionalMedicalBlockProps {
  questionLabel: string;
  medical: MemberMedicalBlock;
  onChange: (next: MemberMedicalBlock) => void;
  memberPrefix?: string;
}

const SOFT_SELECTED =
  'bg-[var(--brand-tint)] border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold';
const SOFT_UNSELECTED =
  'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium';

export function ConditionalMedicalBlock({
  questionLabel,
  medical,
  onChange,
  memberPrefix = 'member',
}: ConditionalMedicalBlockProps) {
  const diseasesFieldId =
    memberPrefix === 'breadwinner'
      ? 'field-s2-chronic-diseases'
      : `field-${memberPrefix}-medical-diseases`;

  return (
    <div id={`field-${memberPrefix}-medical-block`} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-800">{questionLabel}</span>
        <CalmBooleanToggle
          id={`field-${memberPrefix}-has-illness`}
          value={medical.hasIllness}
          onChange={(hasIllness) =>
            onChange(
              hasIllness
                ? { ...medical, hasIllness: true }
                : {
                    ...medical,
                    hasIllness: false,
                    diseases: [],
                    conditionDescription: '',
                    monthlyTreatmentCost: 0,
                  }
            )
          }
        />
      </div>

      {medical.hasIllness && (
        <div className="pt-2 border-t border-slate-200/80 space-y-3.5">
          <Step2ChronicDiseasesGrid
            fieldId={diseasesFieldId}
            selectedDiseases={medical.diseases}
            monthlyTreatmentCost={medical.monthlyTreatmentCost}
            onChangeDiseases={(nextDiseases) =>
              onChange({ ...medical, diseases: nextDiseases })
            }
            onChangeTreatmentCost={(nextCost) =>
              onChange({ ...medical, monthlyTreatmentCost: nextCost })
            }
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">
                وصف الحالة المرضية
              </label>
              <input
                id={`field-${memberPrefix}-medical-description`}
                type="text"
                value={medical.conditionDescription}
                onChange={(e) =>
                  onChange({ ...medical, conditionDescription: e.target.value })
                }
                placeholder="اكتب تشخيص الحالة المرضية والأدوية المطلوبة..."
                className="w-full h-10 px-3 text-xs font-medium bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-[var(--brand-primary)]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">
                تاريخ آخر تقرير طبي
              </label>
              <input
                id={`field-${memberPrefix}-medical-report-date`}
                type="date"
                value={medical.latestReportDate}
                onChange={(e) =>
                  onChange({ ...medical, latestReportDate: e.target.value })
                }
                className="w-full h-10 px-3 text-xs font-semibold tabular-nums bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-[var(--brand-primary)]"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                نوع التغطية الصحية
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {HEALTH_COVERAGE_OPTIONS.map((cov) => (
                  <button
                    key={cov}
                    type="button"
                    onClick={() => onChange({ ...medical, healthCoverage: cov })}
                    className={`px-2.5 py-2 rounded-lg text-xs border transition-colors cursor-pointer ${
                      medical.healthCoverage === cov ? SOFT_SELECTED : SOFT_UNSELECTED
                    }`}
                  >
                    {cov}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div id={`field-${memberPrefix}-medical-attachments`}>
            <MedicalAttachmentsGrid
              medical={medical}
              onChange={onChange}
              memberPrefix={memberPrefix}
            />
          </div>
        </div>
      )}
    </div>
  );
}
