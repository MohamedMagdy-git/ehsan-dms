'use client';

import React from 'react';
import { Save, CheckCircle2, AlertTriangle } from 'lucide-react';
import { AmountInput } from '@/components/common/amount-input';
import { CalmRangeSlider } from '@/components/ui/calm-range-slider';

interface ScoringLimitsSectionProps {
  dataUpdateDays: number;
  setDataUpdateDays: React.Dispatch<React.SetStateAction<number>>;
  maxCap: number;
  setMaxCap: React.Dispatch<React.SetStateAction<number>>;
  minFloor: number;
  setMinFloor: React.Dispatch<React.SetStateAction<number>>;
  savedSuccess: boolean;
}

export function ScoringLimitsSection({
  dataUpdateDays,
  setDataUpdateDays,
  maxCap,
  setMaxCap,
  minFloor,
  setMinFloor,
  savedSuccess,
}: ScoringLimitsSectionProps) {
  const overdueMonths = Math.max(1, Math.round(dataUpdateDays / 30));
  const monthLabel = overdueMonths >= 3 && overdueMonths <= 10 ? 'أشهر' : 'شهر';
  const hasInvalidLimits = minFloor > maxCap;

  return (
    <div className="p-5 sm:p-6 bg-white rounded-xl border border-slate-200/80 space-y-5">
      <div className="border-b border-slate-100 pb-4">
        <h3 className="font-bold text-slate-800 text-base">
          حدود الصرف ومتابعة الزيارات
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          تحديد أعلى وأقل مبلغ للدعم الشهري، وأقصى مدة قبل تجديد البحث الميداني.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Periodic Data Update Interval (in Days) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="data-update-days-input"
              className="text-xs font-bold text-slate-800 block"
            >
              مهلة تحديث البيانات الدورية
            </label>
            <span className="text-[11px] font-semibold text-[var(--brand-primary)] tabular-nums shrink-0">
              {dataUpdateDays} يوم · {overdueMonths} {monthLabel}
            </span>
          </div>

          <div className="flex items-center bg-white border border-slate-200 rounded-lg focus-within:border-[var(--brand-primary)] focus-within:ring-1 focus-within:ring-teal-700/20 transition-colors">
            <input
              id="data-update-days-input"
              type="number"
              min={90}
              max={360}
              step={30}
              value={dataUpdateDays}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (!Number.isNaN(val)) {
                  setDataUpdateDays(Math.max(30, Math.min(360, val)));
                }
              }}
              className="w-full py-2 px-3 bg-transparent tabular-nums text-xs font-semibold text-slate-900 focus:outline-hidden text-right"
            />
            <span className="text-[11px] font-medium text-slate-500 pl-3 pr-1 shrink-0 select-none">
              يوم
            </span>
          </div>

          <CalmRangeSlider
            value={dataUpdateDays}
            min={90}
            max={360}
            step={30}
            ariaLabel="مهلة تحديث البيانات الدورية بالأيام"
            formatValue={(val) => `${val} يوم`}
            onChange={setDataUpdateDays}
          />

          <p className="text-xs text-slate-500 leading-relaxed">
            بعد مرور {dataUpdateDays} يوماً ({overdueMonths} {monthLabel}) بدون بحث ميداني جديد، بتتحول الحالة تلقائياً لقائمة تحديث البيانات لحين مراجعتها.
          </p>
        </div>

        {/* Max Assistance Cap */}
        <div className="space-y-2">
          <label
            htmlFor="max-cap-input"
            className="text-xs font-bold text-slate-800 block"
          >
            حد الصرف الأقصى
          </label>
          <AmountInput
            id="max-cap-input"
            value={maxCap}
            onChange={setMaxCap}
            size="md"
            min={500}
            max={50000}
            step={500}
            currency="ج.م"
            className="w-full"
            inputClassName="font-semibold"
          />
          <p className="text-xs text-slate-500 leading-relaxed pt-0.5">
            أعلى مبلغ ممكن يتصرف للأسرة في الشهر من الصندوق العام (من غير التبرعات المخصصة بالاسم).
          </p>
        </div>

        {/* Min Assistance Floor */}
        <div className="space-y-2">
          <label
            htmlFor="min-floor-input"
            className="text-xs font-bold text-slate-800 block"
          >
            الحد الأدنى للدعم
          </label>
          <AmountInput
            id="min-floor-input"
            value={minFloor}
            onChange={setMinFloor}
            size="md"
            min={100}
            max={10000}
            step={100}
            currency="ج.م"
            className="w-full"
            inputClassName="font-semibold"
          />
          <p className="text-xs text-slate-500 leading-relaxed pt-0.5">
            أقل مبلغ للدعم الشهري عشان المساعدة تفضل مؤثرة وليها قيمة حقيقية للأسرة.
          </p>
        </div>
      </div>

      {hasInvalidLimits && (
        <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200/80 flex items-center gap-2 text-xs text-amber-800">
          <AlertTriangle size={15} className="text-amber-700 shrink-0" />
          <span>
            تنبيه: الحد الأدنى للدعم مينفعش يكون أكبر من حد الصرف الأقصى؛ ياريت تظبط الرقمين قبل الحفظ.
          </span>
        </div>
      )}

      {/* Save Footer */}
      <div className="pt-2 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
        {savedSuccess ? (
          <span className="text-xs text-[var(--brand-primary)] font-semibold flex items-center gap-1.5">
            <CheckCircle2 size={15} className="shrink-0" />
            <span>تم حفظ الإعدادات وتحديث تقييم الحالات</span>
          </span>
        ) : (
          <span />
        )}

        <button
          type="submit"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
        >
          <Save size={15} className="shrink-0" />
          <span>حفظ الإعدادات</span>
        </button>
      </div>
    </div>
  );
}
