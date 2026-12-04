'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useApp } from '@/context/app-context';
import { useToast } from '@/context/toast-context';
import {
  DEFAULT_SCORING_CONFIG,
  checkVisitOverdueStatus,
  getDataUpdateIntervalDays,
} from '@/services/scoring-engine';
import { ScoringLimitsSection } from '@/components/settings/scoring-limits-section';

function clampWeight(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val)));
}

export function ScoringRulesTab() {
  const { scoringConfig, updateScoringConfig, cases } = useApp();
  const { toast } = useToast();

  const [gapWeight, setGapWeight] = useState(scoringConfig.financialGapWeight);
  const [medicalWeight, setMedicalWeight] = useState(scoringConfig.medicalUrgencyWeight);
  const [orphanWeight, setOrphanWeight] = useState(scoringConfig.orphanDependentsWeight);
  const [housingWeight, setHousingWeight] = useState(scoringConfig.housingConditionWeight);
  const [dataUpdateDays, setDataUpdateDays] = useState<number>(() =>
    getDataUpdateIntervalDays(scoringConfig)
  );
  const [maxCap, setMaxCap] = useState(scoringConfig.maxAssistanceCap);
  const [minFloor, setMinFloor] = useState(scoringConfig.minAssistanceFloor);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const previewOverdueCases = cases.filter((c) =>
    checkVisitOverdueStatus(c.lastVisitDate, dataUpdateDays).isOverdue
  );

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const safeDays = Math.max(30, Number(dataUpdateDays) || 180);
    updateScoringConfig({
      financialGapWeight: Number(gapWeight),
      medicalUrgencyWeight: Number(medicalWeight),
      orphanDependentsWeight: Number(orphanWeight),
      housingConditionWeight: Number(housingWeight),
      dataUpdateIntervalDays: safeDays,
      overdueVisitMonths: Math.max(1, Math.round(safeDays / 30)),
      maxAssistanceCap: Number(maxCap),
      minAssistanceFloor: Number(minFloor),
    });
    setSavedSuccess(true);
    toast.success('تم حفظ إعدادات وقواعد التقييم بنجاح');
    setTimeout(() => setSavedSuccess(false), 3500);
  };

  const handleResetDefaults = () => {
    setGapWeight(DEFAULT_SCORING_CONFIG.financialGapWeight);
    setMedicalWeight(DEFAULT_SCORING_CONFIG.medicalUrgencyWeight);
    setOrphanWeight(DEFAULT_SCORING_CONFIG.orphanDependentsWeight);
    setHousingWeight(DEFAULT_SCORING_CONFIG.housingConditionWeight);
    setDataUpdateDays(DEFAULT_SCORING_CONFIG.dataUpdateIntervalDays ?? 180);
    setMaxCap(DEFAULT_SCORING_CONFIG.maxAssistanceCap);
    setMinFloor(DEFAULT_SCORING_CONFIG.minAssistanceFloor);
    updateScoringConfig(DEFAULT_SCORING_CONFIG);
    setSavedSuccess(true);
    toast.info('تم استعادة قواعد التقييم الافتراضية');
    setTimeout(() => setSavedSuccess(false), 3500);
  };

  const totalWeight = gapWeight + medicalWeight + orphanWeight + housingWeight;

  const weightCriteria = [
    {
      id: 'gap-weight',
      label: 'فجوة الدخل والمصروفات',
      helper: 'بيقيس الفرق بين دخل الأسرة الفعلي ومصاريفها الأساسية كل شهر.',
      value: gapWeight,
      min: 10,
      max: 50,
      onChange: setGapWeight,
    },
    {
      id: 'medical-weight',
      label: 'الظروف الصحية والعلاج',
      helper: 'بيدي أولوية أعلى للحالات اللي فيها مرض مزمن أو احتياج لعلاج مستمر.',
      value: medicalWeight,
      min: 10,
      max: 40,
      onChange: setMedicalWeight,
    },
    {
      id: 'orphan-weight',
      label: 'الأيتام وعدد المُعالين',
      helper: 'بيرفع ترتيب الأسر اللي بتعول أيتام أو أطفال في مراحل الدراسة.',
      value: orphanWeight,
      min: 10,
      max: 35,
      onChange: setOrphanWeight,
    },
    {
      id: 'housing-weight',
      label: 'وضع السكن والمعيشة',
      helper: 'بيراعي البيوت اللي محتاجة ترميم أو مهددة بالإخلاء.',
      value: housingWeight,
      min: 5,
      max: 25,
      onChange: setHousingWeight,
    },
  ];

  return (
    <form onSubmit={handleSaveConfig} className="space-y-6">
      <div className="p-5 sm:p-6 bg-white rounded-xl border border-slate-200/80 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="font-bold text-slate-800 text-base">
              معايير استحقاق الدعم المالي
            </h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              توزيع الأهمية النسبية بين ظروف الأسرة لتحديد أولوية الصرف ·{' '}
              <span
                className={`tabular-nums font-semibold ${
                  totalWeight !== 100 ? 'text-rose-600' : 'text-slate-700'
                }`}
              >
                إجمالي الأوزان: {totalWeight}%
              </span>
              {totalWeight !== 100 && (
                <span className="text-rose-600 mr-1.5">
                  (يفضّل ضبط المجموع إلى 100%)
                </span>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-700"
          >
            <RotateCcw size={13} className="text-slate-400 shrink-0" />
            <span>استعادة الافتراضي</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          {weightCriteria.map((criterion) => (
            <div
              key={criterion.id}
              className="space-y-2.5 pb-4 md:pb-0 border-b border-slate-100 md:border-b-0 last:border-b-0 last:pb-0"
            >
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor={criterion.id}
                  className="text-xs font-bold text-slate-800"
                >
                  {criterion.label}
                </label>

                <div className="w-20 h-8 flex items-center bg-white border border-slate-200 rounded-lg px-2 focus-within:border-[var(--brand-primary)] focus-within:ring-1 focus-within:ring-teal-700/20 transition-colors shrink-0">
                  <input
                    id={criterion.id}
                    type="number"
                    min={criterion.min}
                    max={criterion.max}
                    step={5}
                    value={criterion.value}
                    onChange={(e) =>
                      criterion.onChange(
                        clampWeight(Number(e.target.value), criterion.min, criterion.max)
                      )
                    }
                    className="w-full text-center text-xs font-bold tabular-nums text-slate-900 bg-transparent focus:outline-hidden"
                  />
                  <span className="text-[11px] font-medium text-slate-400 select-none">
                    %
                  </span>
                </div>
              </div>

              <input
                type="range"
                min={criterion.min}
                max={criterion.max}
                step={5}
                value={criterion.value}
                aria-label={criterion.label}
                onChange={(e) => criterion.onChange(Number(e.target.value))}
                className="w-full accent-[var(--brand-primary)] cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
              />

              <p className="text-xs text-slate-500 leading-relaxed">
                {criterion.helper}
              </p>
            </div>
          ))}
        </div>
      </div>

      <ScoringLimitsSection
        dataUpdateDays={dataUpdateDays}
        setDataUpdateDays={setDataUpdateDays}
        maxCap={maxCap}
        setMaxCap={setMaxCap}
        minFloor={minFloor}
        setMinFloor={setMinFloor}
        previewOverdueCases={previewOverdueCases}
        savedSuccess={savedSuccess}
      />
    </form>
  );
}
