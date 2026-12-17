'use client';

import React from 'react';
import { Check, Plus, X } from 'lucide-react';

const SUGGESTED_DISTRICTS = [
  'الجيزة (بولاق الدكرور)',
  'القاهرة (عزبة النخل)',
  'منشأة ناصر (الدويقة)',
  'المطرية',
  'عين شمس',
  'شبرا الخيمة',
  'دار السلام (البساتين)',
  'حلوان',
  'فيصل',
  'الوراق',
];

interface ResearcherDistrictsPickerProps {
  districts: string[];
  districtInput: string;
  isSelfProfileMode: boolean;
  onDistrictInputChange: (value: string) => void;
  onAddDistrict: (valueToAdd?: string) => void;
  onRemoveDistrict: (target: string) => void;
}

export function ResearcherDistrictsPicker({
  districts,
  districtInput,
  isSelfProfileMode,
  onDistrictInputChange,
  onAddDistrict,
  onRemoveDistrict,
}: ResearcherDistrictsPickerProps) {
  return (
    <div className="space-y-2 pt-1 border-t border-slate-100">
      <label
        htmlFor="researcher-district-input"
        className="block text-xs font-semibold text-slate-700"
      >
        {isSelfProfileMode
          ? 'مناطق التغطية الميدانية (المسندة أو المقترحة منك)'
          : 'مناطق التغطية الميدانية'}
      </label>

      <div className="flex items-center gap-2">
        <input
          id="researcher-district-input"
          type="text"
          value={districtInput}
          onChange={(e) => onDistrictInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onAddDistrict();
            }
          }}
          placeholder="اكتب اسم الحي أو المنطقة واضغط إضافة..."
          className="flex-1 h-9 px-3 bg-white border border-slate-200/80 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:border-[var(--brand-primary)]"
        />
        <button
          type="button"
          onClick={() => onAddDistrict()}
          className="h-9 px-3.5 bg-slate-100 hover:bg-slate-200/80 text-slate-700 rounded-xl text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
        >
          <Plus size={14} />
          <span>إضافة</span>
        </button>
      </div>

      {districts.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {districts.map((d) => (
            <span
              key={d}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200/80 text-xs font-medium text-slate-700"
            >
              <span>{d}</span>
              <button
                type="button"
                onClick={() => onRemoveDistrict(d)}
                aria-label={`حذف منطقة ${d}`}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
        <span className="text-[11px] text-slate-400 ml-1">اختيار سريع:</span>
        {SUGGESTED_DISTRICTS.map((sug) => {
          const alreadyAdded = districts.includes(sug);
          return (
            <button
              key={sug}
              type="button"
              onClick={() =>
                alreadyAdded ? onRemoveDistrict(sug) : onAddDistrict(sug)
              }
              className={`px-2 py-0.5 rounded-md text-[11px] transition-colors cursor-pointer inline-flex items-center gap-1 ${
                alreadyAdded
                  ? 'bg-slate-700 text-white font-medium'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200/70'
              }`}
            >
              {alreadyAdded && <Check size={10} />}
              <span>{sug}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
