import React, { useCallback } from 'react';
import {
  BeneficiaryCase,
  Donation,
  MonthlyAllocation,
  AllocationItem,
  AllocationCycleType,
  ExceptionalDistributionMode,
  ScoringRulesConfig,
} from '@/types';
import {
  generateMonthlyAllocationProposal,
  calculateAllocationSummary,
  reconcileDraftAllocationWithCases,
  formatPeriodLabelFromDate,
  getCaseMonthlyNeedBaseline,
} from '@/services/allocation-engine';
import {
  calculateCaseAssessment,
  derivePriorityLevel,
} from '@/services/scoring-engine';
import {
  calculateWaterfallSummary,
  isDirectDeductionItem,
  validateAllocationBeforeApproval,
} from '@/lib/allocation-waterfall';

export interface UseAllocationActionsParams {
  cases: BeneficiaryCase[];
  setCases: React.Dispatch<React.SetStateAction<BeneficiaryCase[]>>;
  donations: Donation[];
  setDonations: React.Dispatch<React.SetStateAction<Donation[]>>;
  allocations: Record<string, MonthlyAllocation>;
  setAllocations: React.Dispatch<React.SetStateAction<Record<string, MonthlyAllocation>>>;
  scoringConfig: ScoringRulesConfig;
  addAuditLog: (action: string, details: string) => void;
}

export function useAllocationActions({
  cases,
  setCases,
  donations,
  setDonations,
  allocations,
  setAllocations,
  scoringConfig,
  addAuditLog,
}: UseAllocationActionsParams) {
  const formatPeriodLabel = (p: string) => {
    return formatPeriodLabelFromDate(p, p);
  };

  const computeLiveAvailableTreasury = useCallback(
    (excludePeriod?: string) => {
      const receivedDonationsSum = donations
        .filter((d) => d.status === 'received')
        .reduce((s, d) => s + d.amount, 0);
      const alreadyApprovedTotal = Object.entries(allocations)
        .filter(
          ([k, a]) =>
            k !== excludePeriod && (a.status === 'approved' || a.status === 'closed')
        )
        .reduce(
          (s, [, a]) =>
            s + (a.treasuryDeduction?.totalDeducted ?? a.summary?.totalAllocated ?? 0),
          0
        );
      return Math.max(0, receivedDonationsSum - alreadyApprovedTotal);
    },
    [donations, allocations]
  );

  const rebuildDraftWithDirectDeductions = useCallback(
    (
      draft: MonthlyAllocation,
      nextDirectItems: AllocationItem[]
    ): MonthlyAllocation => {
      const freshProposal = generateMonthlyAllocationProposal({
        id: draft.id,
        period: draft.period,
        periodLabel: draft.periodLabel,
        batchTitle: draft.batchTitle,
        cycleType: draft.cycleType || 'regular',
        periodDate: draft.periodDate || draft.executionDate,
        executionDate: draft.executionDate || draft.periodDate,
        coverageMonths: draft.coverageMonths || 1,
        strategy: draft.allocationStrategy || 'priority_first',
        exceptionalDistributionMode: draft.exceptionalDistributionMode,
        flatAmountPerCase: draft.flatAmountPerCase,
        cases,
        donations,
        customTotalBudget: draft.totalBudget,
        config: scoringConfig,
        carriedOverFromPreviousPeriod: draft.carriedOverFromPreviousPeriod,
        preservedDirectDeductions: nextDirectItems,
      });

      const prevRegularByCaseId = new Map<string, AllocationItem>();
      draft.items.forEach((item) => {
        if (!isDirectDeductionItem(item)) {
          prevRegularByCaseId.set(item.caseId, item);
        }
      });

      const mergedItems: AllocationItem[] = freshProposal.items.map((freshItem) => {
        if (isDirectDeductionItem(freshItem)) return freshItem;
        const prev = prevRegularByCaseId.get(freshItem.caseId);
        if (!prev) return freshItem;

        if (prev.isExcluded && !freshItem.isExcluded) {
          return {
            ...freshItem,
            isExcluded: true,
            exclusionReason: prev.exclusionReason || 'تم الاستبعاد بقرار إداري',
            approvedAmount: 0,
            isManuallyAdjusted: prev.isManuallyAdjusted,
            adjustmentReason: prev.adjustmentReason,
            ...(prev.deliveryNote !== undefined ? { deliveryNote: prev.deliveryNote } : {}),
          };
        }
        if (prev.isManuallyAdjusted) {
          return {
            ...freshItem,
            approvedAmount: prev.approvedAmount,
            isManuallyAdjusted: true,
            adjustmentReason: prev.adjustmentReason,
            ...(prev.deliveryNote !== undefined ? { deliveryNote: prev.deliveryNote } : {}),
          };
        }
        return prev.deliveryNote !== undefined
          ? { ...freshItem, deliveryNote: prev.deliveryNote }
          : freshItem;
      });

      return {
        ...freshProposal,
        generalApprovalNote: draft.generalApprovalNote,
        budgetIncrements: draft.budgetIncrements,
        sessionMinutesNumber: draft.sessionMinutesNumber,
        sessionMinutesDate: draft.sessionMinutesDate,
        unlockedDate: draft.unlockedDate,
        unlockedBy: draft.unlockedBy,
        unlockReason: draft.unlockReason,
        isExceptionallyUnlocked: draft.isExceptionallyUnlocked,
        items: mergedItems,
        summary: calculateWaterfallSummary(mergedItems, draft.totalBudget),
      };
    },
    [cases, donations, scoringConfig]
  );

  // دالة مزامنة حتمية لجميع المسودات المفتوحة (draft) مع الحفاظ على التعديلات والاستبعادات اليدوية
  const syncDraftAllocationsWithCases = useCallback(
    (
      nextCases: BeneficiaryCase[],
      overrideConfig?: ScoringRulesConfig,
      targetPeriod?: string
    ) => {
      const effectiveConfig = overrideConfig || scoringConfig;
      setAllocations((prevAlloc) => {
        let hasAnyChange = false;
        const nextAllocMap: Record<string, MonthlyAllocation> = { ...prevAlloc };

        for (const [periodKey, alloc] of Object.entries(prevAlloc)) {
          if (targetPeriod && periodKey !== targetPeriod) continue;
          if (!alloc || alloc.status !== 'draft') continue;

          const reconciled = reconcileDraftAllocationWithCases(
            alloc,
            nextCases,
            donations,
            effectiveConfig
          );
          nextAllocMap[periodKey] = reconciled;
          hasAnyChange = true;
        }

        return hasAnyChange ? nextAllocMap : prevAlloc;
      });
    },
    [donations, scoringConfig, setAllocations]
  );

  const syncDraftAllocations = useCallback(
    (period?: string) => {
      syncDraftAllocationsWithCases(cases, scoringConfig, period);
    },
    [cases, scoringConfig, syncDraftAllocationsWithCases]
  );

  const generateOrRefreshAllocation = (
    period: string,
    customBudget?: number,
    overrideConfig?: ScoringRulesConfig,
    overrideCases?: BeneficiaryCase[],
    batchOptions?: {
      batchTitle?: string;
      cycleType?: AllocationCycleType;
      periodDate?: string;
      executionDate?: string;
      coverageMonths?: number;
      strategy?: 'priority_first' | 'proportional';
      exceptionalDistributionMode?: ExceptionalDistributionMode;
      flatAmountPerCase?: number;
    }
  ) => {
    const existing = allocations[period];
    const resolvedDate =
      batchOptions?.periodDate ||
      batchOptions?.executionDate ||
      existing?.periodDate ||
      existing?.executionDate ||
      (/^\d{4}-\d{2}$/.test(period) ? `${period}-15` : new Date().toISOString().split('T')[0]);
    const periodLabel = existing?.periodLabel || formatPeriodLabelFromDate(resolvedDate, period);
    const activeConfig = overrideConfig || scoringConfig;
    const activeCases = overrideCases || cases;

    const preservedDirectDeductions =
      existing?.items?.filter((item) => isDirectDeductionItem(item)) || [];

    const proposal = generateMonthlyAllocationProposal({
      id: existing?.id,
      period,
      periodLabel,
      batchTitle: batchOptions?.batchTitle || existing?.batchTitle,
      cycleType: batchOptions?.cycleType || existing?.cycleType || 'regular',
      periodDate: resolvedDate,
      executionDate: batchOptions?.executionDate || resolvedDate,
      coverageMonths: batchOptions?.coverageMonths || existing?.coverageMonths || 1,
      strategy: batchOptions?.strategy || existing?.allocationStrategy || 'priority_first',
      exceptionalDistributionMode:
        batchOptions?.exceptionalDistributionMode || existing?.exceptionalDistributionMode,
      flatAmountPerCase:
        batchOptions?.flatAmountPerCase !== undefined
          ? batchOptions.flatAmountPerCase
          : existing?.flatAmountPerCase,
      cases: activeCases,
      donations,
      customTotalBudget: customBudget !== undefined ? customBudget : existing?.totalBudget,
      config: activeConfig,
      carriedOverFromPreviousPeriod: existing?.carriedOverFromPreviousPeriod,
      preservedDirectDeductions,
    });

    const enrichedProposal: MonthlyAllocation = {
      ...proposal,
      generalApprovalNote: existing?.generalApprovalNote,
      budgetIncrements: existing?.budgetIncrements,
      sessionMinutesNumber: existing?.sessionMinutesNumber,
      sessionMinutesDate: existing?.sessionMinutesDate,
      unlockedDate: existing?.unlockedDate,
      unlockedBy: existing?.unlockedBy,
      unlockReason: existing?.unlockReason,
      isExceptionallyUnlocked: existing?.isExceptionallyUnlocked,
    };

    setAllocations((prev) => ({ ...prev, [period]: enrichedProposal }));
    return enrichedProposal;
  };

  const createAllocationCycle = (data: {
    batchTitle: string;
    cycleType: AllocationCycleType;
    periodDate: string;
    totalBudget: number;
    coverageMonths?: number;
    allocationStrategy?: 'priority_first' | 'proportional';
    exceptionalDistributionMode?: ExceptionalDistributionMode;
    flatAmountPerCase?: number;
  }): MonthlyAllocation => {
    const cycleKey = `cycle-${Date.now()}`;
    const safeDate = data.periodDate || new Date().toISOString().split('T')[0];
    const cleanTitle = data.batchTitle.trim() || `دورة صرف ${formatPeriodLabelFromDate(safeDate, safeDate)}`;
    const periodLabel = formatPeriodLabelFromDate(safeDate, cleanTitle);
    const yearMatch = safeDate.match(/^(\d{4})/);
    const yearStr = yearMatch ? yearMatch[1] : String(new Date().getFullYear());
    const seqNum = Object.keys(allocations).length + 1;

    const proposal = generateMonthlyAllocationProposal({
      id: `alloc-${cycleKey}`,
      period: cycleKey,
      periodLabel,
      batchTitle: cleanTitle,
      cycleType: data.cycleType,
      periodDate: safeDate,
      executionDate: safeDate,
      coverageMonths: data.cycleType === 'exceptional' ? 1 : data.coverageMonths || 1,
      strategy: data.allocationStrategy || 'priority_first',
      exceptionalDistributionMode:
        data.cycleType === 'exceptional'
          ? data.exceptionalDistributionMode || 'flat_per_case'
          : undefined,
      flatAmountPerCase:
        data.cycleType === 'exceptional' &&
        (data.exceptionalDistributionMode || 'flat_per_case') === 'flat_per_case'
          ? data.flatAmountPerCase
          : undefined,
      cases,
      donations,
      customTotalBudget: data.totalBudget,
      config: scoringConfig,
    });

    const newCycle: MonthlyAllocation = {
      ...proposal,
      sessionMinutesNumber: `محضر رقم ${String(seqNum).padStart(2, '0')}/${yearStr}-إد`,
      sessionMinutesDate: safeDate,
    };

    setAllocations((prev) => ({
      ...prev,
      [cycleKey]: newCycle,
    }));

    addAuditLog(
      'فتح دورة صرف جديدة',
      `تم فتح دورة صرف ${data.cycleType === 'exceptional' ? 'استثنائية/موسمية' : 'شهرية دورية'} بعنوان "${cleanTitle}" بتاريخ ${safeDate} وبميزانية ${newCycle.totalBudget.toLocaleString('en-US')} ج.م`
    );

    return newCycle;
  };

  const updateAllocationBatchConfig = (
    period: string,
    updates: {
      batchTitle?: string;
      cycleType?: AllocationCycleType;
      periodDate?: string;
      executionDate?: string;
      coverageMonths?: number;
      allocationStrategy?: 'priority_first' | 'proportional';
      exceptionalDistributionMode?: ExceptionalDistributionMode;
      flatAmountPerCase?: number;
      totalBudget?: number;
      preserveManualEdits?: boolean;
    }
  ) => {
    setAllocations((prev) => {
      const current = prev[period];
      if (!current) return prev;

      const newCycleType: AllocationCycleType =
        updates.cycleType !== undefined ? updates.cycleType : current.cycleType || 'regular';
      const newCoverage =
        newCycleType === 'exceptional'
          ? 1
          : updates.coverageMonths !== undefined
          ? updates.coverageMonths
          : current.coverageMonths || 1;
      const newStrategy =
        updates.allocationStrategy !== undefined
          ? updates.allocationStrategy
          : current.allocationStrategy || 'priority_first';
      const newTitle = updates.batchTitle !== undefined ? updates.batchTitle : current.batchTitle;
      const newDate =
        updates.periodDate !== undefined
          ? updates.periodDate
          : updates.executionDate !== undefined
          ? updates.executionDate
          : current.periodDate || current.executionDate;
      const newPeriodLabel =
        updates.periodDate !== undefined || updates.executionDate !== undefined
          ? formatPeriodLabelFromDate(newDate, current.periodLabel)
          : current.periodLabel;
      const newExceptionalMode: ExceptionalDistributionMode =
        updates.exceptionalDistributionMode !== undefined
          ? updates.exceptionalDistributionMode
          : current.exceptionalDistributionMode || 'flat_per_case';
      const newFlatAmount =
        updates.flatAmountPerCase !== undefined
          ? updates.flatAmountPerCase
          : current.flatAmountPerCase;
      const newTotalBudget =
        updates.totalBudget !== undefined ? updates.totalBudget : current.totalBudget;

      const shouldRecompute =
        current.status === 'draft' &&
        ((updates.cycleType !== undefined && updates.cycleType !== (current.cycleType || 'regular')) ||
          (updates.coverageMonths !== undefined && updates.coverageMonths !== current.coverageMonths) ||
          (updates.allocationStrategy !== undefined && updates.allocationStrategy !== current.allocationStrategy) ||
          (updates.exceptionalDistributionMode !== undefined &&
            updates.exceptionalDistributionMode !== current.exceptionalDistributionMode) ||
          (updates.flatAmountPerCase !== undefined &&
            updates.flatAmountPerCase !== current.flatAmountPerCase) ||
          (!updates.preserveManualEdits &&
            updates.totalBudget !== undefined &&
            updates.totalBudget !== current.totalBudget));

      if (shouldRecompute) {
        const preservedDirectDeductions = current.items.filter((item) =>
          isDirectDeductionItem(item)
        );
        const recomputed = generateMonthlyAllocationProposal({
          id: current.id,
          period,
          periodLabel: newPeriodLabel,
          batchTitle: newTitle,
          cycleType: newCycleType,
          periodDate: newDate,
          executionDate: newDate,
          coverageMonths: newCoverage,
          strategy: newStrategy,
          exceptionalDistributionMode: newExceptionalMode,
          flatAmountPerCase: newFlatAmount,
          cases,
          donations,
          customTotalBudget: newTotalBudget,
          config: scoringConfig,
          carriedOverFromPreviousPeriod: current.carriedOverFromPreviousPeriod,
          preservedDirectDeductions,
        });
        return {
          ...prev,
          [period]: {
            ...recomputed,
            generalApprovalNote: current.generalApprovalNote,
            budgetIncrements: current.budgetIncrements,
            sessionMinutesNumber: current.sessionMinutesNumber,
            sessionMinutesDate: current.sessionMinutesDate,
            unlockedDate: current.unlockedDate,
            unlockedBy: current.unlockedBy,
            unlockReason: current.unlockReason,
            isExceptionallyUnlocked: current.isExceptionallyUnlocked,
          },
        };
      }

      return {
        ...prev,
        [period]: {
          ...current,
          periodLabel: newPeriodLabel,
          ...(updates.batchTitle !== undefined ? { batchTitle: updates.batchTitle } : {}),
          ...(updates.cycleType !== undefined ? { cycleType: newCycleType } : {}),
          ...(newDate !== undefined ? { periodDate: newDate, executionDate: newDate } : {}),
          ...(updates.coverageMonths !== undefined ? { coverageMonths: newCoverage } : {}),
          ...(updates.allocationStrategy !== undefined ? { allocationStrategy: newStrategy } : {}),
          ...(updates.exceptionalDistributionMode !== undefined
            ? { exceptionalDistributionMode: newExceptionalMode }
            : {}),
          ...(updates.flatAmountPerCase !== undefined ? { flatAmountPerCase: newFlatAmount } : {}),
          ...(updates.totalBudget !== undefined
            ? {
                totalBudget: newTotalBudget,
                summary: calculateWaterfallSummary(current.items, newTotalBudget),
              }
            : {}),
        },
      };
    });
  };

  const updateAllocationItem = (period: string, itemId: string, updates: Partial<AllocationItem>) => {
    setAllocations((prev) => {
      const current = prev[period];
      if (!current) return prev;

      const targetItem = current.items.find((item) => item.id === itemId);
      const updatedItems = current.items.map((item) => {
        if (item.id === itemId) {
          return {
            ...item,
            ...updates,
            isManuallyAdjusted: true,
          };
        }
        return item;
      });

      if (targetItem && isDirectDeductionItem(targetItem) && current.status === 'draft') {
        const nextDirect = updatedItems.filter((item) => isDirectDeductionItem(item));
        const rebuilt = rebuildDraftWithDirectDeductions(
          { ...current, items: updatedItems },
          nextDirect
        );
        return {
          ...prev,
          [period]: rebuilt,
        };
      }

      const newSummary = calculateAllocationSummary(updatedItems, current.totalBudget);
      return {
        ...prev,
        [period]: {
          ...current,
          items: updatedItems,
          summary: newSummary,
        },
      };
    });
  };

  const updateAllocationItemDeliveryNote = useCallback(
    (period: string, itemId: string, deliveryNote: string | undefined) => {
      setAllocations((prev) => {
        const current = prev[period];
        if (!current) return prev;

        const updatedItems = current.items.map((item) =>
          item.id === itemId ? { ...item, deliveryNote } : item
        );

        return {
          ...prev,
          [period]: {
            ...current,
            items: updatedItems,
          },
        };
      });
    },
    [setAllocations]
  );

  const toggleExcludeItem = (period: string, itemId: string, isExcluded: boolean, reason?: string) => {
    setAllocations((prev) => {
      const current = prev[period];
      if (!current) return prev;

      const updatedItems = current.items.map((item) => {
        if (item.id === itemId) {
          return {
            ...item,
            isExcluded,
            exclusionReason: reason || (isExcluded ? 'تم الاستبعاد بقرار إداري' : undefined),
            approvedAmount: isExcluded ? 0 : item.proposedAmount,
          };
        }
        return item;
      });

      const newSummary = calculateAllocationSummary(updatedItems, current.totalBudget);
      return {
        ...prev,
        [period]: {
          ...current,
          items: updatedItems,
          summary: newSummary,
        },
      };
    });
    addAuditLog(
      'تعديل استحقاق في التخصيص',
      `${isExcluded ? 'استبعاد' : 'إعادة إدراج'} الحالة (${itemId}) في دورة ${period}`
    );
  };

  const addDirectDeductionItem = (
    period: string,
    payload: {
      caseId: string;
      itemNature: 'one_time_emergency' | 'manual_exception';
      amount: number;
      deductionReason: string;
    }
  ): { success: boolean; error?: string } => {
    const current = allocations[period];
    if (!current) {
      return { success: false, error: 'تعذر العثور على دورة الصرف المطلوبة.' };
    }
    if (current.status !== 'draft') {
      return { success: false, error: 'لا يمكن إضافة استقطاعات مباشرة بعد اعتماد الدورة.' };
    }

    const cleanAmount = Math.max(0, Number(payload.amount) || 0);
    if (cleanAmount <= 0) {
      return { success: false, error: 'يجب إدخال مبلغ استقطاع أكبر من صفر.' };
    }

    const cleanReason = payload.deductionReason.trim();
    if (!cleanReason) {
      return { success: false, error: 'يرجى توضيح سبب الاستقطاع المباشر أو الطارئ.' };
    }

    const targetCase = cases.find((c) => c.id === payload.caseId);
    if (!targetCase) {
      return { success: false, error: 'لم يتم العثور على ملف الحالة المحدد.' };
    }

    const assessment = calculateCaseAssessment(targetCase, scoringConfig);
    const priority = derivePriorityLevel(assessment.totalScore);
    const { monthlyNeed } = getCaseMonthlyNeedBaseline(targetCase);
    const naturePrefix =
      payload.itemNature === 'one_time_emergency'
        ? 'استقطاع مباشر (طارئ مقطوع لمرة واحدة)'
        : 'استقطاع مباشر (استثناء يدوي معتمد)';

    const newItem: AllocationItem = {
      id: `alloc-direct-${targetCase.id}-${period}`,
      caseId: targetCase.id,
      caseCode: targetCase.code,
      caseName: targetCase.fullName,
      priority,
      score: assessment.totalScore,
      financialGap: Math.max(monthlyNeed, cleanAmount),
      proposedAmount: cleanAmount,
      approvedAmount: cleanAmount,
      fundSource: 'unrestricted_pool',
      fundSourceName: 'استقطاع مباشر من الخزينة الموحدة',
      reasoning: `${naturePrefix}: ${cleanReason}`,
      itemNature: payload.itemNature,
      deductionReason: cleanReason,
      isExcluded: false,
      isManuallyAdjusted: false,
      isVisitOverdue: Boolean(targetCase.isVisitOverdue),
    };

    setAllocations((prev) => {
      const latest = prev[period];
      if (!latest || latest.status !== 'draft') return prev;

      const existingDirect = latest.items.filter(
        (i) => isDirectDeductionItem(i) && i.caseId !== targetCase.id
      );
      const existingRegularWithoutTarget = latest.items.filter(
        (i) => !isDirectDeductionItem(i) && i.caseId !== targetCase.id
      );

      const rebuilt = rebuildDraftWithDirectDeductions(
        { ...latest, items: [...existingDirect, newItem, ...existingRegularWithoutTarget] },
        [...existingDirect, newItem]
      );

      return {
        ...prev,
        [period]: rebuilt,
      };
    });

    addAuditLog(
      payload.itemNature === 'one_time_emergency'
        ? 'اعتماد طارئ مقطوع بالدورة'
        : 'إضافة استثناء يدوي بالدورة',
      `تم إدراج الحالة ${targetCase.code} (${targetCase.fullName}) ضمن الاستقطاعات المباشرة لدورة ${current.batchTitle || current.periodLabel} بمبلغ ${cleanAmount.toLocaleString('en-US')} ج.م. السبب: ${cleanReason}`
    );

    return { success: true };
  };

  const removeDirectDeductionItem = (period: string, itemId: string) => {
    const current = allocations[period];
    if (!current || current.status !== 'draft') return;

    const removedItem = current.items.find((i) => i.id === itemId && isDirectDeductionItem(i));
    if (!removedItem) return;

    setAllocations((prev) => {
      const latest = prev[period];
      if (!latest || latest.status !== 'draft') return prev;

      const remainingDirect = latest.items.filter(
        (i) => isDirectDeductionItem(i) && i.id !== itemId
      );
      const remainingRegular = latest.items.filter((i) => !isDirectDeductionItem(i));
      const rebuilt = rebuildDraftWithDirectDeductions(
        { ...latest, items: [...remainingDirect, ...remainingRegular] },
        remainingDirect
      );

      return {
        ...prev,
        [period]: rebuilt,
      };
    });

    addAuditLog(
      'إزالة استقطاع مباشر من الدورة',
      `تمت إزالة بند الاستقطاع المباشر للحالة ${removedItem.caseCode} (${removedItem.caseName}) من دورة ${current.batchTitle || current.periodLabel} وإعادة توجيه قيمته لصافي المبلغ للتوزيع الدوري.`
    );
  };

  const approveAllocation = (
    period: string,
    approvedBy: string,
    generalApprovalNote?: string
  ): { success: boolean; error?: string } => {
    const current = allocations[period];
    if (!current || current.status === 'approved') {
      return { success: false, error: 'الدورة غير موجودة أو تم اعتمادها بالفعل.' };
    }

    const availableTreasury = computeLiveAvailableTreasury(period);
    const validation = validateAllocationBeforeApproval(current, availableTreasury);
    if (!validation.isValid) {
      return {
        success: false,
        error: validation.errors[0] || 'تعذر اعتماد الدورة لوجود مخالفة رقابية.',
      };
    }

    const cleanApprovalNote = generalApprovalNote?.trim() || undefined;
    const nonExcludedItems = current.items.filter((item) => !item.isExcluded);

    const approvedUnrestricted = nonExcludedItems
      .filter((item) => item.fundSource === 'unrestricted_pool')
      .reduce((sum, item) => sum + item.approvedAmount, 0);

    const approvedRestricted = nonExcludedItems
      .filter((item) => item.fundSource !== 'unrestricted_pool')
      .reduce((sum, item) => sum + item.approvedAmount, 0);

    const totalDeducted = approvedUnrestricted + approvedRestricted;
    const isExceptionalCycle = current.cycleType === 'exceptional';

    // تحديد الدورة الشهرية التالية فقط للدورات الدورية (regular)
    let nextPeriodKey: string | null = null;
    let nextPeriodLabel: string | undefined = undefined;
    let shouldCreateNextMonthDraft = false;

    if (!isExceptionalCycle) {
      const dateRef = current.periodDate || current.executionDate || period;
      const ymMatch = dateRef.match(/^(\d{4})-(\d{2})/);
      if (ymMatch) {
        const yearNum = Number(ymMatch[1]);
        const monthNum = Number(ymMatch[2]);
        if (!isNaN(yearNum) && !isNaN(monthNum)) {
          const nextMonth = monthNum === 12 ? 1 : monthNum + 1;
          const nextYear = monthNum === 12 ? yearNum + 1 : yearNum;
          const nextCalendarYM = `${nextYear}-${String(nextMonth).padStart(2, '0')}`;

          const existingNextDraftEntry = Object.entries(allocations).find(([key, alloc]) => {
            if (key === period) return false;
            if (alloc.status !== 'draft') return false;
            if ((alloc.cycleType || 'regular') !== 'regular') return false;
            const allocDate = alloc.periodDate || alloc.executionDate || key;
            return key === nextCalendarYM || allocDate.startsWith(nextCalendarYM);
          });

          if (existingNextDraftEntry) {
            nextPeriodKey = existingNextDraftEntry[0];
            nextPeriodLabel =
              existingNextDraftEntry[1].batchTitle || existingNextDraftEntry[1].periodLabel;
            shouldCreateNextMonthDraft = false;
          } else if (!allocations[nextCalendarYM]) {
            nextPeriodKey = nextCalendarYM;
            nextPeriodLabel = formatPeriodLabel(nextCalendarYM);
            shouldCreateNextMonthDraft = true;
          }
        }
      }
    }

    // 1. خصم إجمالي الدورة المعتمدة من الخزينة الموحدة (تبرعات مستلمة)
    const liveRemainingTreasury = Math.max(0, availableTreasury - totalDeducted);

    let updatedDonationsList: Donation[] = [];
    setDonations((prevDonations) => {
      let remainingToDeduct = totalDeducted;
      const updated = prevDonations.map((d) => ({ ...d }));

      for (const targetDon of updated) {
        if (remainingToDeduct <= 0) break;
        if (
          targetDon.status === 'received' &&
          (targetDon.remainingAmount ?? targetDon.amount) > 0
        ) {
          const currentRem = targetDon.remainingAmount ?? targetDon.amount;
          const deduct = Math.min(remainingToDeduct, currentRem);
          targetDon.allocatedAmount = (targetDon.allocatedAmount || 0) + deduct;
          targetDon.remainingAmount = Math.max(0, currentRem - deduct);
          remainingToDeduct -= deduct;
        }
      }

      updatedDonationsList = updated;
      return updated;
    });

    // 2. تحضير سجل الحالات المحدث مع وسم حالات الطوارئ المقطوعة كمصروفة لمرة واحدة
    const batchTitle = current.batchTitle || current.periodLabel || formatPeriodLabel(period);
    const execDate =
      current.periodDate || current.executionDate || new Date().toISOString().split('T')[0];
    const covMonths = current.coverageMonths || 1;
    const covText =
      isExceptionalCycle
        ? ' (دورة استثنائية)'
        : covMonths > 1
        ? ` (دفعة مجمعة تغطي ${covMonths} أشهر)`
        : '';

    const updatedCasesSnapshot = cases.map((c) => {
      const item = nonExcludedItems.find((i) => i.caseId === c.id);
      if (item && item.approvedAmount > 0) {
        const adjNote =
          item.isManuallyAdjusted && item.adjustmentReason
            ? ` [ملاحظة تعديل: ${item.adjustmentReason}]`
            : '';
        const natureTag =
          item.itemNature === 'one_time_emergency'
            ? ' [مساعدة مقطوعة لمرة واحدة]'
            : item.itemNature === 'manual_exception'
            ? ' [استثناء يدوي مباشر]'
            : '';
        const timelineEntry = `[${execDate}] تم اعتماد وصرف دورة: ${batchTitle}${covText}${natureTag} بمبلغ ${item.approvedAmount.toLocaleString('en-US')} ج.م (الخزينة الموحدة)${adjNote}`;
        const updatedNotes = c.notes ? `${timelineEntry}\n${c.notes}` : timelineEntry;

        return {
          ...c,
          historicalAssistanceTotal: (c.historicalAssistanceTotal || 0) + item.approvedAmount,
          notes: updatedNotes,
          ...(item.itemNature === 'one_time_emergency'
            ? {
                oneTimeAidFulfilledCycleId: current.id,
                oneTimeAidFulfilledDate: execDate,
                oneTimeAidFulfilledAmount: item.approvedAmount,
              }
            : {}),
        };
      }
      return c;
    });

    setCases(updatedCasesSnapshot);

    // 3. ترحيل الفائض الفعلي المتبقي وتحديث الدورات المفتوحة
    setAllocations((prevAllocations) => {
      const currentAlloc = prevAllocations[period] || current;

      const approvedAllocation: MonthlyAllocation = {
        ...currentAlloc,
        status: 'approved',
        approvedDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
        approvedBy,
        generalApprovalNote: cleanApprovalNote,
        summary: calculateWaterfallSummary(currentAlloc.items, currentAlloc.totalBudget),
        treasuryDeduction: {
          approvedUnrestricted: totalDeducted,
          approvedRestricted: 0,
          totalDeducted,
          carriedOverSurplus: liveRemainingTreasury,
          nextPeriod: nextPeriodKey || undefined,
          nextPeriodLabel,
        },
      };

      const updatedMap: Record<string, MonthlyAllocation> = {
        ...prevAllocations,
        [period]: approvedAllocation,
      };

      // مزامنة أي مسودات دورية أخرى مفتوحة
      for (const [k, alloc] of Object.entries(updatedMap)) {
        if (k !== period && alloc.status === 'draft' && (alloc.cycleType || 'regular') === 'regular') {
          updatedMap[k] = {
            ...alloc,
            totalBudget: liveRemainingTreasury,
            unrestrictedBudget: liveRemainingTreasury,
            restrictedBudget: 0,
            summary: calculateAllocationSummary(alloc.items, liveRemainingTreasury),
          };
        }
      }

      if (!isExceptionalCycle && nextPeriodKey) {
        const carryOverInfo = {
          previousPeriod: period,
          previousPeriodLabel:
            currentAlloc.batchTitle || currentAlloc.periodLabel || formatPeriodLabel(period),
          carriedOverAmount: liveRemainingTreasury,
        };

        if (shouldCreateNextMonthDraft) {
          const nextLabel = nextPeriodLabel || formatPeriodLabel(nextPeriodKey);
          const nextProposal = generateMonthlyAllocationProposal({
            period: nextPeriodKey,
            periodLabel: nextLabel,
            batchTitle: `كفالات ${nextLabel}`,
            cycleType: 'regular',
            periodDate: `${nextPeriodKey}-15`,
            executionDate: `${nextPeriodKey}-15`,
            cases: updatedCasesSnapshot,
            donations: updatedDonationsList.length > 0 ? updatedDonationsList : donations,
            customTotalBudget: liveRemainingTreasury,
            config: scoringConfig,
            carriedOverFromPreviousPeriod: carryOverInfo,
          });
          updatedMap[nextPeriodKey] = nextProposal;
        } else if (updatedMap[nextPeriodKey] && updatedMap[nextPeriodKey].status === 'draft') {
          const existingNext = updatedMap[nextPeriodKey];
          updatedMap[nextPeriodKey] = reconcileDraftAllocationWithCases(
            {
              ...existingNext,
              totalBudget: liveRemainingTreasury,
              unrestrictedBudget: liveRemainingTreasury,
              restrictedBudget: 0,
              carriedOverFromPreviousPeriod: carryOverInfo,
            },
            updatedCasesSnapshot,
            updatedDonationsList.length > 0 ? updatedDonationsList : donations,
            scoringConfig
          );
        }
      }

      return updatedMap;
    });

    const surplusAuditNote = isExceptionalCycle
      ? `وبقي رصيد ${liveRemainingTreasury.toLocaleString('en-US')} ج.م في الخزينة الموحدة`
      : `وتم ترحيل الرصيد المتبقي (${liveRemainingTreasury.toLocaleString('en-US')} ج.م) لدورة ${nextPeriodLabel || 'الشهر التالي'}`;
    const approvalNoteAudit = cleanApprovalNote ? ` · الملاحظة العامة: "${cleanApprovalNote}"` : '';

    addAuditLog(
      'اعتماد ميزانية دورة الصرف',
      `تم الاعتماد النهائي لدورة "${batchTitle}" [تاريخ الصرف المقرر: ${execDate}${covText}] بمبلغ إجمالي ${totalDeducted.toLocaleString('en-US')} ج.م من الخزينة الموحدة بواسطة ${approvedBy}، ${surplusAuditNote}${approvalNoteAudit}`
    );

    return { success: true };
  };

  const unlockAllocation = (period: string, unlockedBy: string, reason: string) => {
    const current = allocations[period];
    if (!current || current.status !== 'approved') return;

    const nonExcludedItems = current.items.filter((item) => !item.isExcluded);

    // 1. إعادة المبالغ المخصومة إلى الخزينة الموحدة وسجلات التبرعات
    const restoredAmount = current.treasuryDeduction?.totalDeducted ?? current.summary?.totalAllocated ?? 0;
    if (restoredAmount > 0) {
      setDonations((prevDonations) => {
        let remainingToRestore = restoredAmount;
        const updated = prevDonations.map((d) => ({ ...d }));

        for (const targetDon of updated) {
          if (remainingToRestore <= 0) break;
          if (targetDon.status === 'received' && (targetDon.allocatedAmount || 0) > 0) {
            const restore = Math.min(remainingToRestore, targetDon.allocatedAmount || 0);
            targetDon.allocatedAmount = Math.max(0, (targetDon.allocatedAmount || 0) - restore);
            targetDon.remainingAmount = (targetDon.remainingAmount ?? 0) + restore;
            remainingToRestore -= restore;
          }
        }

        return updated;
      });
    }

    // 2. خصم المساعدات التاريخية المضافة عند الاعتماد وتحرير الحالات المقطوعة المربوطة بهذه الدورة
    setCases((prevCases) =>
      prevCases.map((c) => {
        const item = nonExcludedItems.find((i) => i.caseId === c.id);
        const clearOneTimeFulfillment = c.oneTimeAidFulfilledCycleId === current.id;
        if ((item && item.approvedAmount > 0) || clearOneTimeFulfillment) {
          return {
            ...c,
            ...(item && item.approvedAmount > 0
              ? {
                  historicalAssistanceTotal: Math.max(
                    0,
                    (c.historicalAssistanceTotal || 0) - item.approvedAmount
                  ),
                }
              : {}),
            ...(clearOneTimeFulfillment
              ? {
                  oneTimeAidFulfilledCycleId: undefined,
                  oneTimeAidFulfilledDate: undefined,
                  oneTimeAidFulfilledAmount: undefined,
                }
              : {}),
          };
        }
        return c;
      })
    );

    // 3. تحويل حالة الدورة إلى مسودة draft ومزامنة الرصيد المتاح مع المسودات الدورية
    const unlockTimestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const restoredLiveTreasury = computeLiveAvailableTreasury(period);

    setAllocations((prevAllocations) => {
      const currentAlloc = prevAllocations[period] || current;
      const nextMap: Record<string, MonthlyAllocation> = {};
      for (const [k, alloc] of Object.entries(prevAllocations)) {
        if (k === period) continue;
        if (alloc.status === 'draft' && (alloc.cycleType || 'regular') === 'regular') {
          nextMap[k] = {
            ...alloc,
            totalBudget: restoredLiveTreasury,
            unrestrictedBudget: restoredLiveTreasury,
            restrictedBudget: 0,
            summary: calculateAllocationSummary(alloc.items, restoredLiveTreasury),
          };
        } else {
          nextMap[k] = alloc;
        }
      }
      const nextTargetBudget =
        (currentAlloc.cycleType || 'regular') === 'regular'
          ? restoredLiveTreasury
          : currentAlloc.totalBudget;

      return {
        ...nextMap,
        [period]: {
          ...currentAlloc,
          totalBudget: nextTargetBudget,
          unrestrictedBudget:
            (currentAlloc.cycleType || 'regular') === 'regular'
              ? restoredLiveTreasury
              : currentAlloc.unrestrictedBudget,
          restrictedBudget: 0,
          budgetIncrements: undefined,
          summary: calculateAllocationSummary(currentAlloc.items, nextTargetBudget),
          status: 'draft',
          isExceptionallyUnlocked: true,
          unlockedDate: unlockTimestamp,
          unlockedBy,
          unlockReason: reason,
          treasuryDeduction: undefined,
        },
      };
    });

    // 4. توثيق العملية في سجل التدقيق والرقابة
    addAuditLog(
      'فتح استثنائي للميزانية المعتمدة',
      `تم فتح الميزانية المعتمدة لدورة ${current.periodLabel || period} للتعديل الاستثنائي بواسطة ${unlockedBy}. سبب التعديل: "${reason}". تم إلغاء قفل الخزينة مؤقتاً وعادت الدورة لوضع المسودة.`
    );
  };

  return {
    syncDraftAllocationsWithCases,
    syncDraftAllocations,
    generateOrRefreshAllocation,
    createAllocationCycle,
    updateAllocationBatchConfig,
    updateAllocationItem,
    updateAllocationItemDeliveryNote,
    toggleExcludeItem,
    addDirectDeductionItem,
    removeDirectDeductionItem,
    approveAllocation,
    unlockAllocation,
  };
}
