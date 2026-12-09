import React, { useCallback } from 'react';
import {
  Donation,
  MonthlyAllocation,
  CustodyDeliveryItem,
} from '@/types';
import { calculateAllocationSummary } from '@/services/allocation-engine';
import { getTodayIsoDate } from '@/lib/delivery-proof-helpers';

export interface UseTreasuryCustodyActionsParams {
  donations: Donation[];
  setDonations: React.Dispatch<React.SetStateAction<Donation[]>>;
  allocations: Record<string, MonthlyAllocation>;
  setAllocations: React.Dispatch<React.SetStateAction<Record<string, MonthlyAllocation>>>;
  setDeliveredCustodyIds: React.Dispatch<React.SetStateAction<string[]>>;
  deliveredDates: Record<string, string>;
  setDeliveredDates: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  authUser: {
    name: string;
  };
  addAuditLog: (action: string, details: string) => void;
}

export function useTreasuryCustodyActions({
  donations,
  setDonations,
  allocations,
  setAllocations,
  setDeliveredCustodyIds,
  deliveredDates,
  setDeliveredDates,
  authUser,
  addAuditLog,
}: UseTreasuryCustodyActionsParams) {
  const addDonation = (donationData: Omit<Donation, 'id' | 'allocatedAmount' | 'remainingAmount'>) => {
    const nextIndex = donations.length + 1;
    const isReceived = donationData.status === 'received';
    const newDonationId = `don-${Date.now()}`;

    // كل التبرعات تدخل الخزينة الموحدة بالكامل
    const newDonation: Donation = {
      ...donationData,
      restrictionType: 'unrestricted',
      id: newDonationId,
      donorReference: `DON-${nextIndex.toString().padStart(2, '0')}`,
      allocatedAmount: 0,
      remainingAmount: donationData.amount,
    };
    setDonations((prev) => [newDonation, ...prev]);

    // عند استلام تبرع فعلي جديد، يرتفع الرصيد المتاح للصرف تلقائياً في الدورات الدورية المفتوحة (draft)
    if (isReceived && donationData.amount > 0) {
      setAllocations((prevAlloc) => {
        const nextMap: Record<string, MonthlyAllocation> = {};
        let changed = false;
        for (const [key, alloc] of Object.entries(prevAlloc)) {
          if (alloc.status === 'draft' && (alloc.cycleType || 'regular') === 'regular') {
            const nextBudget = alloc.totalBudget + donationData.amount;
            nextMap[key] = {
              ...alloc,
              totalBudget: nextBudget,
              unrestrictedBudget: nextBudget,
              restrictedBudget: 0,
              summary: calculateAllocationSummary(alloc.items, nextBudget),
            };
            changed = true;
          } else {
            nextMap[key] = alloc;
          }
        }
        return changed ? nextMap : prevAlloc;
      });
    }

    const manualReceiptSuffix = newDonation.manualReceiptNo
      ? ` [سند ورقي: ${newDonation.manualReceiptNo}]`
      : '';
    addAuditLog(
      'تسجيل تبرع جديد',
      `تسجيل تبرع بقيمة ${newDonation.amount.toLocaleString('en-US')} ج.م من ${newDonation.donorName} (${
        isReceived ? 'مستلم بالخزينة الموحدة' : 'تعهد قيد التحصيل'
      })${manualReceiptSuffix}`
    );
  };

  const getDeliveredDate = useCallback(
    (caseId: string, period?: string, custodyItemId?: string): string | undefined => {
      if (custodyItemId && deliveredDates[custodyItemId]) {
        return deliveredDates[custodyItemId];
      }
      if (period) {
        const periodKey = `${period}::${caseId}`;
        if (deliveredDates[periodKey]) {
          return deliveredDates[periodKey];
        }
        const alloc = allocations[period];
        const constructedId = alloc
          ? `cycle-${alloc.id}-alloc-item-${caseId}-${period}`
          : `cycle-alloc-${period}-alloc-item-${caseId}-${period}`;
        if (deliveredDates[constructedId]) {
          return deliveredDates[constructedId];
        }
        const matchedItem = alloc?.items?.find((i) => i.caseId === caseId);
        if (matchedItem?.deliveredDate) {
          return matchedItem.deliveredDate;
        }
      }
      return undefined;
    },
    [deliveredDates, allocations]
  );

  const confirmCustodyItemDelivered = (item: CustodyDeliveryItem, deliveredDate?: string) => {
    const effectiveDate = deliveredDate?.trim() || getTodayIsoDate();

    setDeliveredCustodyIds((prev) =>
      prev.includes(item.id) ? prev : [...prev, item.id]
    );

    setDeliveredDates((prev) => {
      const next: Record<string, string> = {
        ...prev,
        [item.id]: effectiveDate,
      };
      if (item.cyclePeriod) {
        next[`${item.cyclePeriod}::${item.caseId}`] = effectiveDate;
      }
      return next;
    });

    if (item.cyclePeriod) {
      const targetPeriod = item.cyclePeriod;
      setAllocations((prev) => {
        const cycle = prev[targetPeriod];
        if (!cycle) return prev;
        return {
          ...prev,
          [targetPeriod]: {
            ...cycle,
            items: cycle.items.map((allocItem) =>
              allocItem.caseId === item.caseId ||
              `cycle-${cycle.id}-${allocItem.id}` === item.id
                ? { ...allocItem, deliveredDate: effectiveDate }
                : allocItem
            ),
          },
        };
      });
    }

    addAuditLog(
      'تأكيد تسليم عهدة ميدانية',
      `أكد (${authUser.name}) تسليم مبلغ ${item.amount.toLocaleString('en-US')} ج.م للمستحق ${item.caseName} (${item.caseCode}) ضمن ${item.sourceLabel} بتاريخ ${effectiveDate}`
    );
  };

  const revertCustodyItemDelivery = (item: CustodyDeliveryItem) => {
    setDeliveredCustodyIds((prev) => prev.filter((id) => id !== item.id));

    setDeliveredDates((prev) => {
      const next = { ...prev };
      delete next[item.id];
      if (item.cyclePeriod) {
        delete next[`${item.cyclePeriod}::${item.caseId}`];
      }
      return next;
    });

    if (item.cyclePeriod) {
      const targetPeriod = item.cyclePeriod;
      setAllocations((prev) => {
        const cycle = prev[targetPeriod];
        if (!cycle) return prev;
        return {
          ...prev,
          [targetPeriod]: {
            ...cycle,
            items: cycle.items.map((allocItem) => {
              if (
                allocItem.caseId === item.caseId ||
                `cycle-${cycle.id}-${allocItem.id}` === item.id
              ) {
                const { deliveredDate: _removed, ...rest } = allocItem;
                void _removed;
                return rest;
              }
              return allocItem;
            }),
          },
        };
      });
    }

    addAuditLog(
      'تراجع عن تأكيد التسليم',
      `تمت إعادة حالة تسليم المستحق ${item.caseName} (${item.caseCode}) ضمن ${item.sourceLabel} إلى «بانتظار التسليم»`
    );
  };

  return {
    addDonation,
    getDeliveredDate,
    confirmCustodyItemDelivered,
    revertCustodyItemDelivery,
  };
}
