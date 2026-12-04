import React from 'react';
import {
  BeneficiaryCase,
  Donation,
  MonthlyAllocation,
  ScoringRulesConfig,
  ShariaDonationCategory,
  ChronicDiseaseConfig,
  NeedReasonConfig,
  ReferralSourceConfig,
} from '@/types';
import {
  calculateCaseAssessment,
  derivePriorityLevel,
  getDataUpdateIntervalDays,
  calculateSuggestedPriority,
  mapLegacyPriorityToNumeric,
} from '@/services/scoring-engine';
import {
  generateMonthlyAllocationProposal,
  formatPeriodLabelFromDate,
} from '@/services/allocation-engine';
import { normalizeCaseWithLifecycle } from '@/context/app-context.helpers';
import { useIntakeOptionsActions } from '@/context/slices/use-intake-options-actions';

export interface UseSettingsActionsParams {
  setShariaCategories: React.Dispatch<React.SetStateAction<ShariaDonationCategory[]>>;
  chronicDiseases: ChronicDiseaseConfig[];
  setChronicDiseases: React.Dispatch<React.SetStateAction<ChronicDiseaseConfig[]>>;
  needReasons: NeedReasonConfig[];
  setNeedReasons: React.Dispatch<React.SetStateAction<NeedReasonConfig[]>>;
  referralSources: ReferralSourceConfig[];
  setReferralSources: React.Dispatch<React.SetStateAction<ReferralSourceConfig[]>>;
  scoringConfig: ScoringRulesConfig;
  setScoringConfig: React.Dispatch<React.SetStateAction<ScoringRulesConfig>>;
  cases: BeneficiaryCase[];
  setCases: React.Dispatch<React.SetStateAction<BeneficiaryCase[]>>;
  allocations: Record<string, MonthlyAllocation>;
  setAllocations: React.Dispatch<React.SetStateAction<Record<string, MonthlyAllocation>>>;
  donations: Donation[];
  currentPeriod: string;
  addAuditLog: (action: string, details: string) => void;
  syncDraftAllocationsWithCases: (
    nextCases: BeneficiaryCase[],
    overrideConfig?: ScoringRulesConfig,
    targetPeriod?: string
  ) => void;
}

export function useSettingsActions({
  setShariaCategories,
  chronicDiseases,
  setChronicDiseases,
  needReasons,
  setNeedReasons,
  referralSources,
  setReferralSources,
  scoringConfig,
  setScoringConfig,
  cases,
  setCases,
  allocations,
  setAllocations,
  donations,
  currentPeriod,
  addAuditLog,
  syncDraftAllocationsWithCases,
}: UseSettingsActionsParams) {
  const intakeOptionsActions = useIntakeOptionsActions({
    needReasons,
    setNeedReasons,
    referralSources,
    setReferralSources,
    addAuditLog,
  });

  const addShariaCategory = (categoryData: Omit<ShariaDonationCategory, 'id'>) => {
    const newCat: ShariaDonationCategory = {
      ...categoryData,
      id: `sharia-${Date.now()}`,
    };
    setShariaCategories((prev) => [...prev, newCat]);
    addAuditLog('إضافة مصرف شرعي', `تمت إضافة المصرف الشرعي: ${newCat.name}`);
  };

  const updateShariaCategory = (id: string, updates: Partial<ShariaDonationCategory>) => {
    setShariaCategories((prev) =>
      prev.map((cat) => (cat.id === id ? { ...cat, ...updates } : cat))
    );
    addAuditLog('تعديل مصرف شرعي', `تم تحديث بيانات المصرف الشرعي (${id})`);
  };

  const toggleShariaCategory = (id: string) => {
    let catName = id;
    let nextState = false;
    setShariaCategories((prev) =>
      prev.map((cat) => {
        if (cat.id === id) {
          catName = cat.name;
          nextState = !cat.isActive;
          return { ...cat, isActive: !cat.isActive };
        }
        return cat;
      })
    );
    addAuditLog('تغيير حالة مصرف شرعي', `${nextState ? 'تفعيل' : 'إيقاف'} المصرف الشرعي: ${catName}`);
  };

  const addChronicDisease = (diseaseData: Omit<ChronicDiseaseConfig, 'id'>) => {
    const newDisease: ChronicDiseaseConfig = {
      ...diseaseData,
      id: `cd-${Date.now()}`,
    };
    setChronicDiseases((prev) => [...prev, newDisease]);
    addAuditLog(
      'إضافة مرض مزمن للإعدادات',
      `إدراج (${newDisease.name}) بمتوسط تكلفة ${newDisease.defaultMonthlyCost.toLocaleString('en-US')} ج.م شهرياً`
    );
  };

  const updateChronicDisease = (id: string, updates: Partial<ChronicDiseaseConfig>) => {
    setChronicDiseases((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updates } : d))
    );
    addAuditLog('تحديث بيانات مرض مزمن', `تم تحديث تكلفة أو مسمى المرض المزمن (${id})`);
  };

  const toggleChronicDisease = (id: string) => {
    let diseaseName = id;
    let nextState = false;
    setChronicDiseases((prev) =>
      prev.map((d) => {
        if (d.id === id) {
          diseaseName = d.name;
          nextState = !d.isActive;
          return { ...d, isActive: !d.isActive };
        }
        return d;
      })
    );
    addAuditLog('تغيير حالة مرض مزمن', `${nextState ? 'تفعيل' : 'إيقاف'} المرض المزمن: ${diseaseName}`);
  };

  const deleteChronicDisease = (id: string) => {
    const target = chronicDiseases.find((d) => d.id === id);
    setChronicDiseases((prev) => prev.filter((d) => d.id !== id));
    if (target) {
      addAuditLog('حذف مرض مزمن', `تم حذف (${target.name}) من قائمة الأمراض المزمنة`);
    }
  };

  const updateScoringConfig = (config: Partial<ScoringRulesConfig>) => {
    const mergedConfig: ScoringRulesConfig = { ...scoringConfig, ...config };
    const intervalDays = getDataUpdateIntervalDays(mergedConfig);
    setScoringConfig(mergedConfig);

    const updatedCases = cases.map((c) => {
      const normalized = normalizeCaseWithLifecycle(c, mergedConfig);
      const assessmentFactors = calculateCaseAssessment(normalized, mergedConfig);
      const newPriority = derivePriorityLevel(assessmentFactors.totalScore);
      const suggestedNumeric = calculateSuggestedPriority(normalized);
      const numericPriority = mapLegacyPriorityToNumeric(newPriority);
      return {
        ...normalized,
        priorityScore: assessmentFactors.totalScore,
        priority: newPriority,
        assessmentFactors,
        assessment: normalized.assessment
          ? {
              ...normalized.assessment,
              suggestedPriorityLevel: suggestedNumeric,
              priorityLevel: numericPriority,
            }
          : undefined,
      };
    });
    setCases(updatedCases);

    syncDraftAllocationsWithCases(updatedCases, mergedConfig);
    if (Object.keys(allocations).length === 0) {
      const periodLabel = formatPeriodLabelFromDate(currentPeriod, currentPeriod);
      const newProposal = generateMonthlyAllocationProposal({
        period: currentPeriod,
        periodLabel,
        cases: updatedCases,
        donations,
        config: mergedConfig,
      });

      setAllocations((prev) => ({
        ...prev,
        [currentPeriod]: newProposal,
      }));
    }

    addAuditLog(
      'تحديث أوزان وقواعد التقييم',
      `تم تحديث الضوابط (سقف المساعدة: ${mergedConfig.maxAssistanceCap.toLocaleString('en-US')} ج.م، مدة التحديث الدوري: ${intervalDays} يوم، الحد الأدنى: ${mergedConfig.minAssistanceFloor.toLocaleString('en-US')} ج.م) وتحديث حالات التحديث الدوري والمقترح آلياً`
    );
  };

  return {
    ...intakeOptionsActions,
    addShariaCategory,
    updateShariaCategory,
    toggleShariaCategory,
    addChronicDisease,
    updateChronicDisease,
    toggleChronicDisease,
    deleteChronicDisease,
    updateScoringConfig,
  };
}
