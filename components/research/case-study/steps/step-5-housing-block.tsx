'use client';

import React from 'react';
import { MapPin, Trash2 } from 'lucide-react';
import type { SurveySection5HousingFinancials } from '@/types';
import { HOUSING_TYPE_OPTIONS } from '@/lib/survey-constants';
import { CalmFileUploader } from '@/components/ui/calm-file-uploader';
import { Step5HousingUtilities } from './step-5-housing-utilities';
import { VoiceDictationField } from './voice-dictation-field';

interface Step5HousingBlockProps {
  section5: SurveySection5HousingFinancials;
  onChange: (next: SurveySection5HousingFinancials) => void;
  isCapturingGps: boolean;
  onCaptureGps: () => void;
  onClearGps: () => void;
}

const SOFT_SELECTED =
  'bg-[var(--brand-tint)] border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold';
const SOFT_UNSELECTED =
  'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium';

export function Step5HousingBlock({
  section5,
  onChange,
  isCapturingGps,
  onCaptureGps,
  onClearGps,
}: Step5HousingBlockProps) {
  const isRent =
    section5.housingType === 'إيجار قديم' || section5.housingType === 'إيجار جديد';

  return (
    <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3.5">
      <h4 className="text-xs font-bold text-slate-800 border-b border-slate-100 pb-2">
        العنوان وبيانات السكن
      </h4>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="md:col-span-2 space-y-1">
          <label className="block text-xs font-bold text-slate-700">
            العنوان بالتفصيل <span className="text-rose-600">*</span>
          </label>
          <input
            id="field-s5-detailed-address"
            type="text"
            value={section5.detailedAddress}
            onChange={(e) => onChange({ ...section5, detailedAddress: e.target.value })}
            placeholder="المحافظة، المنطقة، الشارع، رقم العقار والدور..."
            className="w-full h-10 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
          />
        </div>

        <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex items-center gap-2 text-xs">
            <MapPin size={15} className="text-[var(--brand-primary)] shrink-0" />
            {section5.gpsLocation ? (
              <span className="font-bold text-slate-800 tabular-nums">
                تم التقاط الموقع: ({section5.gpsLocation.lat}, {section5.gpsLocation.lng})
              </span>
            ) : (
              <span className="text-slate-600 font-medium">
                الموقع الجغرافي للبيت (GPS)
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onCaptureGps}
              disabled={isCapturingGps}
              className="px-3 py-1.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
            >
              {isCapturingGps
                ? 'جاري التحديد...'
                : section5.gpsLocation
                ? 'تحديث الموقع'
                : 'تحديد الموقع (GPS)'}
            </button>
            {section5.gpsLocation && (
              <button
                type="button"
                onClick={onClearGps}
                className="px-2.5 py-1.5 bg-white hover:bg-rose-50 border border-slate-200 text-rose-600 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Trash2 size={13} />
                <span>حذف الموقع</span>
              </button>
            )}
          </div>
        </div>

        <div id="field-s5-housing-type" className="md:col-span-2 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">ما نوع السكن؟</label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            {HOUSING_TYPE_OPTIONS.map((ht) => (
              <button
                key={ht}
                type="button"
                onClick={() => onChange({ ...section5, housingType: ht })}
                className={`px-2.5 py-2 rounded-lg text-xs border transition-colors cursor-pointer ${
                  section5.housingType === ht ? SOFT_SELECTED : SOFT_UNSELECTED
                }`}
              >
                {ht}
              </button>
            ))}
          </div>
        </div>

        {isRent && (
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">
              كم الإيجار الشهري؟ (ج.م) <span className="text-rose-600">*</span>
            </label>
            <input
              id="field-s5-monthly-rent"
              type="number"
              min={0}
              value={section5.monthlyRentAmount || ''}
              onChange={(e) => {
                const nextRent = Math.max(0, Number(e.target.value) || 0);
                onChange({
                  ...section5,
                  monthlyRentAmount: nextRent,
                  expenseItems: section5.expenseItems?.map((item) =>
                    item.kind === 'إيجار السكن الشهري' ? { ...item, monthlyAmount: nextRent } : item
                  ),
                });
              }}
              placeholder="0"
              className="w-full h-10 px-3 text-xs font-bold tabular-nums bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
            />
          </div>
        )}

        <Step5HousingUtilities
          selectedUtilities={section5.housingUtilities || []}
          onChange={(nextUtilities) =>
            onChange({ ...section5, housingUtilities: nextUtilities })
          }
        />

        <div className={isRent ? '' : 'md:col-span-2'}>
          <VoiceDictationField
            fieldKey="step5_housingDescription"
            fieldId="field-s5-housing-description"
            label="صف السكن"
            required
            value={section5.housingDescription}
            onChange={(val) => onChange({ ...section5, housingDescription: val })}
            placeholder="عدد الغرف، حالة السقف والحوائط، التهوية والأثاث..."
          />
        </div>

        <div className="md:col-span-2 pt-2 border-t border-slate-100">
          <CalmFileUploader
            id="field-s5-housing-documents"
            label="عقد الإيجار أو إيصال المرافق"
            description="إرفاق صورة عقد الإيجار أو أحدث إيصال كهرباء / مياه / غاز (PDF، JPG، PNG بحد أقصى 15 ميجابايت)"
            multiple
            files={section5.housingDocuments || []}
            onUpload={(uploaded) =>
              onChange({
                ...section5,
                housingDocuments: [...(section5.housingDocuments || []), ...uploaded],
              })
            }
            onRemove={(fileId) =>
              onChange({
                ...section5,
                housingDocuments: (section5.housingDocuments || []).filter(
                  (f) => f.id !== fileId
                ),
              })
            }
          />
        </div>
      </div>
    </div>
  );
}
