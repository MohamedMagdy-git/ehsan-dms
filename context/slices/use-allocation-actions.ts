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
} from '@/services/allocation-engine';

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
    });

    const enrichedProposal: MonthlyAllocation = {
      ...proposal,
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
          (updates.totalBudget !== undefined && updates.totalBudget !== current.totalBudget));

      if (shouldRecompute) {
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
        });
        return {
          ...prev,
          [period]: {
            ...recomputed,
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
        },
      };
    });
  };

  const updateAllocationItem = (period: string, itemId: string, updates: Partial<AllocationItem>) => {
    setAllocations((prev) => {
      const current = prev[period];
      if (!current) return prev;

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

  const approveAllocation = (period: string, approvedBy: string) => {
    const current = allocations[period];
    if (!current || current.status === 'approved') return;

    const nonExcludedItems = current.items.filter((item) => !item.isExcluded);

    // 1. حساب إجمالي المبالغ المعتمدة مقسمة حسب مصدر التمويل
    const approvedUnrestricted = nonExcludedItems
      .filter((item) => item.fundSource === 'unrestricted_pool')
      .reduce((sum, item) => sum + item.approvedAmount, 0);

    const approvedRestricted = nonExcludedItems
      .filter((item) => item.fundSource !== 'unrestricted_pool')
      .reduce((sum, item) => sum + item.approvedAmount, 0);

    const totalDeducted = approvedUnrestricted + approvedRestricted;
    const carriedOverSurplus = current.summary.unallocatedBalance;
    const isExceptionalCycle = current.cycleType === 'exceptional';

    // تحديد الدورة الشهرية التالية فقط للدورات الدورية (regular) بناءً على periodDate / executionDate
    // أما الدورات الاستثنائية فتُغلق وتُعتمد بشكل مستقل دون توليد شهر تالي وهمي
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

          // التحقق هل توجد بالفعل مسودة دورية مفتوحة للشهر التالي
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

    // 2. خصم إجمالي الدورة المعتمدة بالتتابع من الخزينة الموحدة (كافة التبرعات المستلمة)
    const receivedDonationsSum = donations
      .filter((d) => d.status === 'received')
      .reduce((s, d) => s + d.amount, 0);
    const alreadyApprovedTotal = Object.entries(allocations)
      .filter(([k, a]) => k !== period && (a.status === 'approved' || a.status === 'closed'))
      .reduce((s, [, a]) => s + (a.summary?.totalAllocated ?? 0), 0);
    const liveRemainingTreasury = Math.max(0, receivedDonationsSum - alreadyApprovedTotal - totalDeducted);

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

    // 3. ترحيل الفائض الفعلي المتبقي بالخزينة الموحدة وتحديث الدورات المفتوحة
    setAllocations((prevAllocations) => {
      const currentAlloc = prevAllocations[period] || current;

      const approvedAllocation: MonthlyAllocation = {
        ...currentAlloc,
        status: 'approved',
        approvedDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
        approvedBy,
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

      // مزامنة أي مسودات دورية أخرى مفتوحة لتعكس الرصيد المتبقي الحقيقي بالخزينة الموحدة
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
            cases,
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
            cases,
            updatedDonationsList.length > 0 ? updatedDonationsList : donations,
            scoringConfig
          );
        }
      }

      return updatedMap;
    });

    // 4. تحديث إجمالي المساعدات التاريخية وتدوين دورة الصرف في خط سير الحالة (Case Timeline)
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

    setCases((prevCases) =>
      prevCases.map((c) => {
        const item = nonExcludedItems.find((i) => i.caseId === c.id);
        if (item && item.approvedAmount > 0) {
          const adjNote = item.isManuallyAdjusted && item.adjustmentReason ? ` [ملاحظة تعديل: ${item.adjustmentReason}]` : '';
          const timelineEntry = `[${execDate}] تم اعتماد وصرف دورة: ${batchTitle}${covText} بمبلغ ${item.approvedAmount.toLocaleString('en-US')} ج.م (الخزينة الموحدة)${adjNote}`;
          const updatedNotes = c.notes ? `${timelineEntry}\n${c.notes}` : timelineEntry;
          return {
            ...c,
            historicalAssistanceTotal: (c.historicalAssistanceTotal || 0) + item.approvedAmount,
            notes: updatedNotes,
          };
        }
        return c;
      })
    );

    // 5. توثيق حركة الاعتماد والخصم في سجل الرقابة والتدقيق
    const surplusAuditNote = isExceptionalCycle
      ? `وبقي رصيد ${liveRemainingTreasury.toLocaleString('en-US')} ج.م في الخزينة الموحدة`
      : `وتم ترحيل الرصيد المتبقي (${liveRemainingTreasury.toLocaleString('en-US')} ج.م) لدورة ${nextPeriodLabel || 'الشهر التالي'}`;

    addAuditLog(
      'اعتماد ميزانية دورة الصرف',
      `تم الاعتماد النهائي لدورة "${batchTitle}" [تاريخ الصرف المقرر: ${execDate}${covText}] بمبلغ إجمالي ${totalDeducted.toLocaleString('en-US')} ج.م من الخزينة الموحدة بواسطة ${approvedBy}، ${surplusAuditNote}`
    );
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

      // 2. خصم المساعدات التاريخية المضافة عند الاعتماد
      setCases((prevCases) =>
        prevCases.map((c) => {
          const item = nonExcludedItems.find((i) => i.caseId === c.id);
          if (item && item.approvedAmount > 0) {
            return {
              ...c,
              historicalAssistanceTotal: Math.max(0, (c.historicalAssistanceTotal || 0) - item.approvedAmount),
            };
          }
          return c;
        })
      );
    }

    // 3. تحويل حالة الدورة إلى مسودة draft ومزامنة الرصيد المتاح مع المسودات الدورية
    const unlockTimestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const receivedDonationsSum = donations
      .filter((d) => d.status === 'received')
      .reduce((s, d) => s + d.amount, 0);
    const remainingApprovedSum = Object.entries(allocations)
      .filter(([k, a]) => k !== period && (a.status === 'approved' || a.status === 'closed'))
      .reduce((s, [, a]) => s + (a.summary?.totalAllocated ?? 0), 0);
    const restoredLiveTreasury = Math.max(0, receivedDonationsSum - remainingApprovedSum);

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
      return {
        ...nextMap,
        [period]: {
          ...currentAlloc,
          totalBudget:
            (currentAlloc.cycleType || 'regular') === 'regular'
              ? restoredLiveTreasury
              : currentAlloc.totalBudget,
          unrestrictedBudget:
            (currentAlloc.cycleType || 'regular') === 'regular'
              ? restoredLiveTreasury
              : currentAlloc.unrestrictedBudget,
          restrictedBudget: 0,
          summary: calculateAllocationSummary(
            currentAlloc.items,
            (currentAlloc.cycleType || 'regular') === 'regular'
              ? restoredLiveTreasury
              : currentAlloc.totalBudget
          ),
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
    toggleExcludeItem,
    approveAllocation,
    unlockAllocation,
  };
}
