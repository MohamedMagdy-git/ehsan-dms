'use client';

import React, { useState } from 'react';
import {
  Accessibility,
  Activity,
  Bone,
  Brain,
  Check,
  Droplets,
  Eye,
  Heart,
  HeartPulse,
  Pill,
  Plus,
  Stethoscope,
  Wind,
  X,
} from 'lucide-react';
import type { DiseaseCategory12 } from '@/types';
import { DISEASE_CATEGORIES_12 } from '@/lib/survey-constants';

interface Step2ChronicDiseasesGridProps {
  fieldId: string;
  selectedDiseases: DiseaseCategory12[];
  monthlyTreatmentCost: number;
  onChangeDiseases: (next: DiseaseCategory12[]) => void;
  onChangeTreatmentCost: (nextCost: number) => void;
}

const CORE_DISEASE_SET = new Set<string>(DISEASE_CATEGORIES_12);

function getDiseaseIcon(disease: string): React.ReactNode {
  switch (disease) {
    case 'سكر':
    case 'كلى':
      return <Droplets size={16} />;
    case 'ضغط':
      return <Activity size={16} />;
    case 'قلب':
      return <Heart size={16} />;
    case 'كبد':
      return <Stethoscope size={16} />;
    case 'سرطان':
      return <HeartPulse size={16} />;
    case 'صدر وربو':
      return <Wind size={16} />;
    case 'عظام':
      return <Bone size={16} />;
    case 'أعصاب':
      return <Brain size={16} />;
    case 'عيون':
      return <Eye size={16} />;
    case 'إعاقة':
      return <Accessibility size={16} />;
    case 'مرض آخر':
      return <Plus size={16} />;
    default:
      return <Pill size={16} />;
  }
}

export function Step2ChronicDiseasesGrid({
  fieldId,
  selectedDiseases,
  monthlyTreatmentCost,
  onChangeDiseases,
  onChangeTreatmentCost,
}: Step2ChronicDiseasesGridProps) {
  const [otherDraft, setOtherDraft] = useState('');
  const [otherError, setOtherError] = useState('');

  const customDiseases = selectedDiseases.filter((d) => !CORE_DISEASE_SET.has(d));
  const hasOtherSelected = selectedDiseases.includes('مرض آخر');
  const showCostInput = selectedDiseases.length > 0 || (monthlyTreatmentCost || 0) > 0;

  const toggleDisease = (disease: DiseaseCategory12) => {
    const exists = selectedDiseases.includes(disease);
    onChangeDiseases(
      exists
        ? selectedDiseases.filter((d) => d !== disease)
        : [...selectedDiseases, disease]
    );
  };

  const handleAddCustomDisease = () => {
    const clean = otherDraft.trim();
    if (!clean) {
      setOtherError('يرجى كتابة اسم المرض قبل الإضافة.');
      return;
    }
    if (selectedDiseases.includes(clean)) {
      setOtherError('هذا المرض مضاف ومحدد بالفعل.');
      return;
    }
    onChangeDiseases([...selectedDiseases, clean]);
    setOtherDraft('');
    setOtherError('');
  };

  return (
    <div id={fieldId} className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-bold text-slate-700">
          ما هو المرض؟ <span className="text-slate-400 font-normal">(يمكن اختيار أكثر من مرض)</span>
        </label>
        {selectedDiseases.length > 0 && (
          <span className="text-[11px] font-semibold text-[#005756] tabular-nums">
            {selectedDiseases.length} محدد
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {DISEASE_CATEGORIES_12.map((disease) => {
          const isSelected = selectedDiseases.includes(disease);
          return (
            <button
              key={disease}
              type="button"
              aria-pressed={isSelected}
              onClick={() => toggleDisease(disease)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium transition-all border flex items-center justify-between gap-2 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#005756]/35 ${
                isSelected
                  ? 'border-[#005756] bg-[#005756]/[0.05] text-[#005756]'
                  : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className={`shrink-0 ${isSelected ? 'text-[#005756]' : 'text-slate-400'}`}>
                  {getDiseaseIcon(disease)}
                </span>
                <span className="truncate">{disease}</span>
              </span>
              {isSelected && <Check size={14} strokeWidth={2.5} className="shrink-0" />}
            </button>
          );
        })}

        {customDiseases.map((disease) => (
          <div
            key={`custom-${disease}`}
            className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium border border-[#005756] bg-[#005756]/[0.05] text-[#005756] flex items-center justify-between gap-1.5"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Pill size={16} className="shrink-0 text-[#005756]" />
              <span className="truncate">{disease}</span>
            </span>
            <button
              type="button"
              onClick={() => toggleDisease(disease)}
              aria-label={`إزالة ${disease}`}
              className="w-5 h-5 rounded-md inline-flex items-center justify-center text-[#005756]/70 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
            >
              <X size={13} />
            </button>
          </div>
        ))}
      </div>

      {hasOtherSelected && (
        <div className="p-2.5 rounded-xl bg-white border border-slate-200/90 space-y-1.5">
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={otherDraft}
              onChange={(e) => {
                setOtherDraft(e.target.value);
                if (otherError) setOtherError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomDisease();
                }
              }}
              placeholder="اكتب اسم المرض الآخر (مثال: حساسية صدرية، فشل كلوي)..."
              className="flex-1 h-9 px-3 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-hidden focus:border-[#005756]"
            />
            <button
              type="button"
              onClick={handleAddCustomDisease}
              className="h-9 px-3 bg-[#005756] hover:bg-[var(--brand-primary-hover)] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            >
              <Plus size={14} />
              <span>إضافة</span>
            </button>
          </div>
          {otherError && <p className="text-[11px] font-medium text-rose-600">{otherError}</p>}
        </div>
      )}

      {showCostInput && (
        <div className="p-3 rounded-xl bg-white border border-slate-200/80 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            تكلفة العلاج والأدوية الشهرية التقديرية (ج.م){' '}
            <span className="text-slate-400 font-normal">(اختياري للاسترشاد في تقييم العبء المرضي)</span>
          </label>
          <input
            type="number"
            min={0}
            value={monthlyTreatmentCost || ''}
            onChange={(e) => onChangeTreatmentCost(Math.max(0, Number(e.target.value) || 0))}
            placeholder="مثال: 650"
            className="w-full sm:max-w-xs h-10 px-3 text-xs font-bold tabular-nums bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
          />
        </div>
      )}
    </div>
  );
}
