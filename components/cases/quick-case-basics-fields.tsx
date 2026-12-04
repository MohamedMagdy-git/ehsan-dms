'use client';

import React, { useMemo } from 'react';
import { EGYPT_GOVERNORATES, getCitiesByGovernorateName } from '@/lib/egypt-locations';
import { SearchableSelect } from '@/components/common/searchable-select';

interface QuickCaseBasicsFieldsProps {
  fullName: string;
  onFullNameChange: (val: string) => void;
  nickname: string;
  onNicknameChange: (val: string) => void;
  phone: string;
  onPhoneChange: (val: string) => void;
  governorate: string;
  district: string;
  onGovernorateChange: (gov: string, nextDistrict?: string) => void;
  onDistrictChange: (district: string) => void;
}

const INPUT_CLASS =
  'w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/15 focus:outline-hidden transition-colors';

export function QuickCaseBasicsFields({
  fullName,
  onFullNameChange,
  nickname,
  onNicknameChange,
  phone,
  onPhoneChange,
  governorate,
  district,
  onGovernorateChange,
  onDistrictChange,
}: QuickCaseBasicsFieldsProps) {
  const governorateOptions = useMemo(
    () =>
      EGYPT_GOVERNORATES.map((g) => ({
        value: g.nameAr,
        label: g.nameAr,
        secondaryLabel: g.nameEn,
      })),
    []
  );

  const districtOptions = useMemo(
    () =>
      getCitiesByGovernorateName(governorate).map((c) => ({
        value: c.nameAr,
        label: c.nameAr,
        secondaryLabel: c.nameEn,
      })),
    [governorate]
  );

  const handleGovSelect = (nextGov: string) => {
    const validCities = getCitiesByGovernorateName(nextGov);
    const keepDistrict = validCities.some((c) => c.nameAr === district);
    onGovernorateChange(nextGov, keepDistrict ? undefined : validCities[0]?.nameAr || '');
  };

  return (
    <>
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-800">بيانات عائل الأسرة</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2 space-y-1.5">
            <label htmlFor="quick-case-fullname" className="block text-xs font-semibold text-slate-700">
              الاسم الرباعي <span className="text-rose-600">*</span>
            </label>
            <input
              id="quick-case-fullname"
              type="text"
              value={fullName}
              onChange={(e) => onFullNameChange(e.target.value)}
              placeholder="مثال: فاطمة محمد السيد حسن"
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="quick-case-nickname" className="block text-xs font-semibold text-slate-700">
              اسم الشهرة <span className="text-slate-400 font-normal">(اختياري)</span>
            </label>
            <input
              id="quick-case-nickname"
              type="text"
              value={nickname}
              onChange={(e) => onNicknameChange(e.target.value)}
              placeholder="مثال: أم كريم / أبو أحمد"
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="quick-case-phone" className="block text-xs font-semibold text-slate-700">
              رقم المحمول <span className="text-rose-600">*</span>
            </label>
            <input
              id="quick-case-phone"
              type="tel"
              dir="ltr"
              value={phone}
              onChange={(e) => onPhoneChange(e.target.value)}
              placeholder="010xxxxxxxx"
              className={`${INPUT_CLASS} text-right tabular-nums`}
            />
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100 space-y-3">
        <h3 className="text-xs font-bold text-slate-800">الموقع الجغرافي</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">المحافظة</label>
            <SearchableSelect
              value={governorate}
              onChange={handleGovSelect}
              options={governorateOptions}
              placeholder="اختر المحافظة..."
              searchPlaceholder="ابحث عن المحافظة..."
              emptyMessage="لا توجد محافظة مطابقة"
              ariaLabel="المحافظة"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">المركز / الحي</label>
            <SearchableSelect
              value={district}
              onChange={onDistrictChange}
              options={districtOptions}
              placeholder="اختر المركز أو الحي..."
              searchPlaceholder="ابحث عن المركز أو الحي..."
              emptyMessage="لا يوجد مركز مطابق"
              ariaLabel="المركز أو الحي"
            />
          </div>
        </div>
      </div>
    </>
  );
}
