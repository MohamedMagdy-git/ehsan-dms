'use client';

import React, { useMemo } from 'react';
import type { CaseStatus } from '@/types';
import { EGYPT_GOVERNORATES, getCitiesByGovernorateName } from '@/lib/egypt-locations';
import { CANONICAL_CASE_STATUS_OPTIONS } from '@/lib/case-status';
import { SearchableSelect } from '@/components/common/searchable-select';
import type { EditCaseMetaFields } from '../types';

interface Step1EditMetaCardProps {
  editMeta: EditCaseMetaFields;
  onUpdateEditMeta: (updates: Partial<EditCaseMetaFields>) => void;
}

export function Step1EditMetaCard({
  editMeta,
  onUpdateEditMeta,
}: Step1EditMetaCardProps) {
  const governorateOptions = useMemo(
    () =>
      EGYPT_GOVERNORATES.map((gov) => ({
        value: gov.nameAr,
        label: gov.nameAr,
        secondaryLabel: gov.nameEn,
      })),
    []
  );

  const districtOptions = useMemo(
    () =>
      getCitiesByGovernorateName(editMeta.governorate).map((city) => ({
        value: city.nameAr,
        label: city.nameAr,
        secondaryLabel: city.nameEn,
      })),
    [editMeta.governorate]
  );

  const handleGovernorateChange = (nextGov: string) => {
    const validCities = getCitiesByGovernorateName(nextGov);
    const shouldResetDistrict =
      editMeta.district && !validCities.some((c) => c.nameAr === editMeta.district);
    onUpdateEditMeta({
      governorate: nextGov,
      ...(shouldResetDistrict ? { district: '' } : {}),
    });
  };

  return (
    <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3.5">
      <h4 className="text-xs font-bold text-slate-800 border-b border-slate-100 pb-2">
        النطاق الجغرافي وحالة الملف الإدارية
      </h4>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700">المحافظة</label>
          <SearchableSelect
            value={editMeta.governorate}
            onChange={handleGovernorateChange}
            options={governorateOptions}
            placeholder="اختر المحافظة..."
            searchPlaceholder="ابحث عن المحافظة..."
            emptyMessage="لا توجد محافظة مطابقة"
            ariaLabel="المحافظة"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700">المركز / الحي</label>
          <SearchableSelect
            value={editMeta.district}
            onChange={(val) => onUpdateEditMeta({ district: val })}
            options={districtOptions}
            placeholder="اختر المركز أو الحي..."
            searchPlaceholder="ابحث أو اكتب اسماً..."
            emptyMessage="اكتب الاسم لاعتماده يدوياً"
            allowCustom
            clearable
            customHintLabel="اعتماد منطقة مخصصة"
            ariaLabel="المركز أو الحي"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700">حالة الملف</label>
          <select
            value={editMeta.status}
            onChange={(e) => onUpdateEditMeta({ status: e.target.value as CaseStatus })}
            className="w-full h-10 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
          >
            {CANONICAL_CASE_STATUS_OPTIONS.map((st) => (
              <option key={st.value} value={st.value}>
                {st.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
