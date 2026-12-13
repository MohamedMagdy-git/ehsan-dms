'use client';

import React from 'react';
import { AlertCircle, Clock, Loader2, MapPin, Trash2 } from 'lucide-react';
import type { SurveyHousingType, SurveySection5HousingFinancials } from '@/types';
import { HOUSING_TYPE_OPTIONS } from '@/lib/survey-constants';
import { formatTimeArabic } from '../utils/survey-draft-storage';
import { VoiceDictationField } from './voice-dictation-field';

interface Step5HousingBlockProps {
  section5: SurveySection5HousingFinancials;
  onChange: (next: SurveySection5HousingFinancials) => void;
  isCapturingGps: boolean;
  gpsError: string | null;
  onCaptureGps: () => void;
  onClearGps: () => void;
}

const SOFT_SELECTED =
  'bg-[var(--brand-tint)] border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold';
const SOFT_UNSELECTED =
  'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium';

const isRentType = (ht: SurveyHousingType | ''): boolean =>
  ht === 'إيجار قديم' || ht === 'إيجار جديد';

export function Step5HousingBlock({
  section5,
  onChange,
  isCapturingGps,
  gpsError,
  onCaptureGps,
  onClearGps,
}: Step5HousingBlockProps) {
  const isRent = isRentType(section5.housingType);

  const handleSelectHousingType = (nextType: SurveyHousingType) => {
    const nextIsRent = isRentType(nextType);
    if (nextIsRent) {
      onChange({ ...section5, housingType: nextType });
      return;
    }
    onChange({
      ...section5,
      housingType: nextType,
      monthlyRentAmount: 0,
      expenseItems: section5.expenseItems?.map((item) =>
        item.kind === 'إيجار السكن الشهري' ? { ...item, monthlyAmount: 0 } : item
      ),
    });
  };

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

        <div className="md:col-span-2 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex items-start gap-2 text-xs">
              <MapPin size={15} className="text-[#005756] shrink-0 mt-0.5" />
              {section5.gpsLocation ? (
                <div className="space-y-0.5">
                  <span className="font-bold text-slate-800 tabular-nums block">
                    تم التقاط الموقع: ({section5.gpsLocation.lat}, {section5.gpsLocation.lng})
                  </span>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 font-medium">
                    {typeof section5.gpsLocation.accuracy === 'number' &&
                      section5.gpsLocation.accuracy > 0 && (
                        <span className="tabular-nums">
                          الدقة: ±{Math.round(section5.gpsLocation.accuracy)} متر
                        </span>
                      )}
                    {section5.gpsLocation.capturedAt && (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock size={11} className="text-slate-400" />
                        <span>
                          وقت الالتقاط: {formatTimeArabic(section5.gpsLocation.capturedAt)}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-0.5">
                  <span className="text-slate-700 font-semibold block">
                    موقع البيت (GPS)
                  </span>
                  <span className="text-[11px] text-slate-500 block">
                    سجّل إحداثيات البيت مع الدقة ووقت الالتقاط أثناء الزيارة
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onCaptureGps}
                disabled={isCapturingGps}
                className="px-3 py-1.5 bg-[#005756] hover:bg-[#004746] disabled:opacity-70 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {isCapturingGps && <Loader2 size={13} className="animate-spin" />}
                <span>
                  {isCapturingGps
                    ? 'جاري تحديد الموقع...'
                    : section5.gpsLocation
                      ? 'تحديث الموقع'
                      : 'تحديد موقع البيت (GPS)'}
                </span>
              </button>
              {section5.gpsLocation && (
                <button
                  type="button"
                  onClick={onClearGps}
                  className="px-2.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>حذف الموقع</span>
                </button>
              )}
            </div>
          </div>

          {gpsError && (
            <div
              role="alert"
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-rose-50/80 border border-rose-200 text-[11px] font-medium text-rose-700"
            >
              <AlertCircle size={13} className="shrink-0" />
              <span>{gpsError}</span>
            </div>
          )}
        </div>

        <div id="field-s5-housing-type" className="md:col-span-2 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">ما نوع السكن؟</label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            {HOUSING_TYPE_OPTIONS.map((ht) => (
              <button
                key={ht}
                type="button"
                onClick={() => handleSelectHousingType(ht)}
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
          <div className="md:col-span-2 sm:max-w-xs space-y-1">
            <label className="block text-xs font-bold text-slate-700">
              كم الإيجار الشهري؟ (ج.م) <span className="text-[#005756]">*</span>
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
              className="w-full h-10 px-3 text-xs font-bold tabular-nums bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[#005756]"
            />
          </div>
        )}

        <div className="md:col-span-2">
          <VoiceDictationField
            fieldKey="step5_housingDescription"
            fieldId="field-s5-housing-description"
            label="وصف السكن"
            required
            multiline
            rows={4}
            value={section5.housingDescription}
            onChange={(val) => onChange({ ...section5, housingDescription: val })}
            placeholder="عدد الغرف، حالة السقف والحوائط، المرافق والكهرباء والمياه، التهوية والأثاث..."
          />
        </div>
      </div>
    </div>
  );
}
