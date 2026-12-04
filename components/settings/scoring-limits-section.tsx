'use client';

import React from 'react';
import { Save, CheckCircle2, AlertTriangle } from 'lucide-react';
import { AmountInput } from '@/components/common/amount-input';
import { BeneficiaryCase } from '@/types';

interface ScoringLimitsSectionProps {
  dataUpdateDays: number;
  setDataUpdateDays: React.Dispatch<React.SetStateAction<number>>;
  maxCap: number;
  setMaxCap: React.Dispatch<React.SetStateAction<number>>;
  minFloor: number;
  setMinFloor: React.Dispatch<React.SetStateAction<number>>;
  previewOverdueCases: BeneficiaryCase[];
  savedSuccess: boolean;
}

export function ScoringLimitsSection({
  dataUpdateDays,
  setDataUpdateDays,
  maxCap,
  setMaxCap,
  minFloor,
  setMinFloor,
  previewOverdueCases,
  savedSuccess,
}: ScoringLimitsSectionProps) {
  const overdueMonths = Math.max(1, Math.round(dataUpdateDays / 30));

  return (
    <div className="p-5 sm:p-6 bg-white rounded-xl border border-slate-200/80 space-y-5">
      <div className="border-b border-slate-100 pb-4">
        <h3 className="font-bold text-slate-800 text-base">
          حدود الصرف ومتابعة الزيارات
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          تحديد أقصى وأقل مبلغ للدعم الشهري، والمدة المسموحة قبل طلب زيارة ميدانية جديدة.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Periodic Data Update Interval (in Days) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="data-update-days-input"
              className="text-xs font-bold text-slate-800 block"
            >
              مدة تحديث البيانات الدورية (بالأيام)
            </label>
            <span className="text-[11px] font-semibold text-[var(--brand-primary)] tabular-nums">
              {dataUpdateDays} يوم ({overdueMonths}{' '}
              {overdueMonths >= 3 && overdueMonths <= 10 ? 'أشهر' : 'شهر'})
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
                if (!isNaN(val)) {
                  setDataUpdateDays(Math.max(30, Math.min(360, val)));
                }
              }}
              className="w-full py-2 px-3 bg-transparent tabular-nums text-xs font-semibold text-slate-900 focus:outline-hidden text-right"
            />
            <span className="text-[11px] font-medium text-slate-500 pl-3 pr-1 shrink-0 select-none">
              يوم ({overdueMonths} أشهر)
            </span>
          </div>
          <input
            type="range"
            min={90}
            max={360}
            step={30}
            value={dataUpdateDays}
            aria-label="مدة تحديث البيانات الدورية (بالأيام)"
            onChange={(e) => setDataUpdateDays(Number(e.target.value))}
            className="w-full accent-[var(--brand-primary)] cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
          />
          <p className="text-xs text-slate-500 leading-relaxed pt-0.5">
            بعد مرور {dataUpdateDays} يوماً ({overdueMonths} أشهر) على آخر بحث ميداني، تتحول الحالة تلقائياً إلى «تحديث البيانات» لحين مراجعتها ميدانياً.
          </p>
        </div>

        {/* Max Assistance Cap */}
        <div className="space-y-1.5">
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
            أكبر مبلغ يتصرف للأسرة في الشهر من الصندوق العام (من غير التبرعات المخصصة بالاسم).
          </p>
        </div>

        {/* Min Assistance Floor */}
        <div className="space-y-1.5">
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
            أقل مبلغ يتصرف للأسرة عشان الدعم يفضل مؤثر وله قيمة حقيقية.
          </p>
        </div>
      </div>

      {/* Calm Dynamic Impact Notice */}
      <div className="p-3.5 rounded-xl bg-slate-50/60 border border-slate-200/80 flex items-start gap-2.5">
        {previewOverdueCases.length > 0 ? (
          <AlertTriangle size={16} className="text-rose-600 shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2 size={16} className="text-[var(--brand-primary)] shrink-0 mt-0.5" />
        )}

        <div className="space-y-1">
          <div
            className={`text-xs font-semibold ${
              previewOverdueCases.length > 0 ? 'text-rose-600' : 'text-slate-800'
            }`}
          >
            {previewOverdueCases.length > 0
              ? `تنبيه المتابعة: سيتم إيقاف الصرف من الصندوق العام مؤقتاً لـ ${previewOverdueCases.length} أسر لتجاوزها مهلة الـ ${dataUpdateDays} يوم (${overdueMonths} أشهر)`
              : `كافة الأسر النشطة بياناتها محدثة خلال مهلة الـ ${dataUpdateDays} يوم (${overdueMonths} أشهر)`}
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            {previewOverdueCases.length > 0 ? (
              <>
                الحالات المتأثرة:{' '}
                <span className="tabular-nums font-medium text-slate-700">
                  {previewOverdueCases.map((c) => c.code).join('، ')}
                </span>{' '}
                — هتستمر التبرعات المخصصة بالاسم لحد تحديث الزيارة الميدانية.
              </>
            ) : (
              `تُطبّق حدود الصرف (${minFloor.toLocaleString('en-US')} – ${maxCap.toLocaleString('en-US')} ج.م) على الصندوق العام فقط دون التأثير على التبرعات المقيدة.`
            )}
          </p>
        </div>
      </div>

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
