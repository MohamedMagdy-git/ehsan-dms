'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/app-context';
import { useToast } from '@/context/toast-context';
import {
  DEFAULT_SCORING_CONFIG,
  getDataUpdateIntervalDays,
} from '@/services/scoring-engine';
import {
  ScoringWeightsSection,
  WeightCriterion,
} from '@/components/settings/scoring-weights-section';
import { ScoringLimitsSection } from '@/components/settings/scoring-limits-section';
import { rebalanceWeightsTo100 } from '@/components/settings/scoring-weights-utils';

export function ScoringRulesTab() {
  const { scoringConfig, updateScoringConfig } = useApp();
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

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (minFloor > maxCap) {
      toast.warning('الحد الأدنى للدعم لا يمكن أن يتجاوز حد الصرف الأقصى');
      return;
    }

    const safeDays = Math.max(30, Math.min(360, Number(dataUpdateDays) || 180));
    updateScoringConfig({
      financialGapWeight: Number(gapWeight),
      medicalUrgencyWeight: Number(medicalWeight),
      orphanDependentsWeight: Number(orphanWeight),
      housingConditionWeight: Number(housingWeight),
      workCapacityWeight: 0,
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

  const handleAutoBalance = () => {
    const [nextGap, nextMedical, nextOrphan, nextHousing] = rebalanceWeightsTo100([
      {
        value: gapWeight,
        min: 10,
        max: 50,
        fallbackDefault: DEFAULT_SCORING_CONFIG.financialGapWeight,
      },
      {
        value: medicalWeight,
        min: 10,
        max: 40,
        fallbackDefault: DEFAULT_SCORING_CONFIG.medicalUrgencyWeight,
      },
      {
        value: orphanWeight,
        min: 10,
        max: 35,
        fallbackDefault: DEFAULT_SCORING_CONFIG.orphanDependentsWeight,
      },
      {
        value: housingWeight,
        min: 5,
        max: 25,
        fallbackDefault: DEFAULT_SCORING_CONFIG.housingConditionWeight,
      },
    ]);
    setGapWeight(nextGap);
    setMedicalWeight(nextMedical);
    setOrphanWeight(nextOrphan);
    setHousingWeight(nextHousing);
  };

  const totalWeight = gapWeight + medicalWeight + orphanWeight + housingWeight;

  const weightCriteria: WeightCriterion[] = [
    {
      id: 'gap-weight',
      label: 'فجوة الدخل والمصروفات',
      helper: 'بيحسب الفرق بين دخل الأسرة ومصاريفها الأساسية كل شهر.',
      value: gapWeight,
      min: 10,
      max: 50,
      onChange: setGapWeight,
    },
    {
      id: 'medical-weight',
      label: 'الظروف الصحية والعلاج',
      helper: 'بيدي أولوية أعلى للحالات اللي فيها أمراض مزمنة أو علاج شهري مستمر.',
      value: medicalWeight,
      min: 10,
      max: 40,
      onChange: setMedicalWeight,
    },
    {
      id: 'orphan-weight',
      label: 'الأيتام وعدد المُعالين',
      helper: 'بيرفع أولوية الأسر اللي بتعول أيتام أو عندها أولاد في مراحل التعليم.',
      value: orphanWeight,
      min: 10,
      max: 35,
      onChange: setOrphanWeight,
    },
    {
      id: 'housing-weight',
      label: 'وضع السكن والمعيشة',
      helper: 'بيراعي البيوت المتهالكة واللي محتاجة ترميم، أو المهددة بالطرد ومتأخرات الإيجار.',
      value: housingWeight,
      min: 5,
      max: 25,
      onChange: setHousingWeight,
    },
  ];

  return (
    <form onSubmit={handleSaveConfig} className="space-y-6">
      <ScoringWeightsSection
        criteria={weightCriteria}
        totalWeight={totalWeight}
        onResetDefaults={handleResetDefaults}
        onAutoBalance={handleAutoBalance}
      />

      <ScoringLimitsSection
        dataUpdateDays={dataUpdateDays}
        setDataUpdateDays={setDataUpdateDays}
        maxCap={maxCap}
        setMaxCap={setMaxCap}
        minFloor={minFloor}
        setMinFloor={setMinFloor}
        savedSuccess={savedSuccess}
      />
    </form>
  );
}
