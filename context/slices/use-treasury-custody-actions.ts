import React, { useCallback } from 'react';
import {
  BeneficiaryCase,
  Donation,
  MonthlyAllocation,
  AppUserRole,
  ShariaDonationCategory,
  FastTrackDisbursementOrder,
  CustodyDeliveryItem,
  DeliveryProof,
} from '@/types';
import { calculateAllocationSummary } from '@/services/allocation-engine';
import { resolveResearcherId } from '@/lib/researcher-relations';
import { ROLE_PROFILES } from '@/context/app-context.helpers';

export interface UseTreasuryCustodyActionsParams {
  cases: BeneficiaryCase[];
  setCases: React.Dispatch<React.SetStateAction<BeneficiaryCase[]>>;
  donations: Donation[];
  setDonations: React.Dispatch<React.SetStateAction<Donation[]>>;
  allocations: Record<string, MonthlyAllocation>;
  setAllocations: React.Dispatch<React.SetStateAction<Record<string, MonthlyAllocation>>>;
  shariaCategories: ShariaDonationCategory[];
  fastTrackOrders: FastTrackDisbursementOrder[];
  setFastTrackOrders: React.Dispatch<React.SetStateAction<FastTrackDisbursementOrder[]>>;
  setDeliveredCustodyIds: React.Dispatch<React.SetStateAction<string[]>>;
  deliveryProofs: Record<string, DeliveryProof>;
  setDeliveryProofs: React.Dispatch<React.SetStateAction<Record<string, DeliveryProof>>>;
  currentUserRole: AppUserRole;
  authUser: {
    name: string;
  };
  addAuditLog: (action: string, details: string) => void;
}

export function useTreasuryCustodyActions({
  cases,
  setCases,
  donations,
  setDonations,
  allocations,
  setAllocations,
  shariaCategories,
  fastTrackOrders,
  setFastTrackOrders,
  setDeliveredCustodyIds,
  deliveryProofs,
  setDeliveryProofs,
  currentUserRole,
  authUser,
  addAuditLog,
}: UseTreasuryCustodyActionsParams) {
  const addDonation = (donationData: Omit<Donation, 'id' | 'allocatedAmount' | 'remainingAmount'>) => {
    const nextIndex = donations.length + 1;
    let shariaName = donationData.shariaCategoryName;
    if (!shariaName && donationData.shariaCategoryId) {
      const foundCat = shariaCategories.find((c) => c.id === donationData.shariaCategoryId);
      if (foundCat) shariaName = foundCat.name;
    }

    const isReceived = donationData.status === 'received';
    const newDonationId = `don-${Date.now()}`;

    // الإصدار الأول (Phase 1): كل التبرعات تدخل الخزينة الموحدة بالكامل دون فصل مقيد أو توليد أذونات صرف فوري
    const newDonation: Donation = {
      ...donationData,
      restrictionType: 'unrestricted',
      designatedCaseId: undefined,
      designatedCaseName: undefined,
      designatedPurpose: undefined,
      shariaCategoryName: shariaName,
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

  const getRestrictedFundBalances = (): Record<string, { inbound: number; disbursed: number; available: number }> => {
    const balances: Record<string, { inbound: number; disbursed: number; available: number }> = {};

    shariaCategories.forEach((cat) => {
      // Inbound: ONLY received donations with restrictionType === 'restricted_purpose' for this sharia category!
      // This strictly isolates general unrestricted funds and case-specific restricted funds.
      const inbound = donations
        .filter(
          (d) =>
            d.status === 'received' &&
            d.restrictionType === 'restricted_purpose' &&
            d.shariaCategoryId === cat.id
        )
        .reduce((sum, d) => sum + d.amount, 0);

      // Disbursed: fastTrackOrders issued from purpose pools for this category (excluding case-specific orders)
      const disbursed = fastTrackOrders
        .filter((o) => o.shariaCategoryId === cat.id && o.status !== 'cancelled' && !o.isRestrictedCaseOrder)
        .reduce((sum, o) => sum + o.amount, 0);

      balances[cat.id] = {
        inbound,
        disbursed,
        available: Math.max(0, inbound - disbursed),
      };
    });

    return balances;
  };

  const issueFastTrackDisbursement = (data: {
    caseId: string;
    shariaCategoryId: string;
    amount: number;
    assignedResearcher: string;
    dueDeadlineDate: string;
    purposeNote: string;
    issuedBy?: string;
  }): { success: boolean; error?: string; order?: FastTrackDisbursementOrder } => {
    const targetCase = cases.find((c) => c.id === data.caseId);
    if (!targetCase) {
      return { success: false, error: 'تعذر العثور على ملف الحالة المستفيدة' };
    }

    const category = shariaCategories.find((cat) => cat.id === data.shariaCategoryId);
    const balances = getRestrictedFundBalances();
    const fundBalance = balances[data.shariaCategoryId]?.available ?? 0;

    if (data.amount <= 0) {
      return { success: false, error: 'يجب أن يكون مبلغ الصرف أكبر من صفر' };
    }

    if (data.amount > fundBalance) {
      return {
        success: false,
        error: `الرصيد المتاح في ${category?.name || 'الصندوق'} (${fundBalance.toLocaleString('en-US')} ج.م) لا يكفي لتغطية مبلغ الصرف المطلوب (${data.amount.toLocaleString('en-US')} ج.م)`,
      };
    }

    const currentProfile = ROLE_PROFILES[currentUserRole];
    const issuer = data.issuedBy || (currentProfile ? `${currentProfile.name} (${currentProfile.badgeLabel})` : 'إدارة الجمعية');

    const nextVoucherNum = fastTrackOrders.length + 1;
    const voucherCode = `FTD-2026-${String(nextVoucherNum).padStart(3, '0')}`;

    const newOrder: FastTrackDisbursementOrder = {
      id: `fto-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      voucherCode,
      caseId: targetCase.id,
      caseCode: targetCase.code,
      caseName: targetCase.primaryName || targetCase.fullName,
      beneficiaryPrimaryName: targetCase.primaryName || targetCase.fullName,
      beneficiarySecondaryName: targetCase.secondaryName,
      beneficiaryNationalId: targetCase.nationalId,
      beneficiaryPhone: targetCase.phone,
      beneficiaryAddress: `${targetCase.governorate} - ${targetCase.district} - ${targetCase.address}`,
      shariaCategoryId: data.shariaCategoryId,
      shariaCategoryName: category?.name || 'مصرف شرعي مقيد',
      shariaCategoryColor: category?.color || 'teal',
      amount: data.amount,
      assignedResearcher: data.assignedResearcher,
      researcherId: resolveResearcherId(data.assignedResearcher, targetCase.researcherId),
      issuedDate: new Date().toISOString().split('T')[0],
      dueDeadlineDate: data.dueDeadlineDate,
      status: 'pending_delivery',
      purposeNote: data.purposeNote,
      issuedBy: issuer,
      isRestrictedCaseOrder: false,
    };

    setFastTrackOrders((prev) => [newOrder, ...prev]);

    setCases((prev) =>
      prev.map((c) =>
        c.id === targetCase.id
          ? {
              ...c,
              historicalAssistanceTotal: (c.historicalAssistanceTotal ?? 0) + data.amount,
            }
          : c
      )
    );

    setDonations((prev) => {
      let remToDeduct = data.amount;
      return prev.map((d) => {
        const isMatch =
          d.status === 'received' &&
          d.restrictionType === 'restricted_purpose' &&
          d.shariaCategoryId === data.shariaCategoryId;
        if (isMatch && remToDeduct > 0 && (d.remainingAmount ?? d.amount) > 0) {
          const curRem = d.remainingAmount ?? d.amount;
          const deduction = Math.min(curRem, remToDeduct);
          remToDeduct -= deduction;
          return {
            ...d,
            allocatedAmount: (d.allocatedAmount ?? 0) + deduction,
            remainingAmount: curRem - deduction,
          };
        }
        return d;
      });
    });

    addAuditLog(
      'إصدار إذن صرف فوري مقيد',
      `تم إصدار إذن صرف فوري رقم (${voucherCode}) بمبلغ ${data.amount.toLocaleString('en-US')} ج.م للحالة: ${newOrder.beneficiaryPrimaryName}${newOrder.beneficiarySecondaryName ? ` (${newOrder.beneficiarySecondaryName})` : ''} من حساب ${newOrder.shariaCategoryName} ومكلف بالصرف الباحث: ${data.assignedResearcher} بمهلة أقصاها ${data.dueDeadlineDate}`
    );

    return { success: true, order: newOrder };
  };

  const markFastTrackOrderDelivered = (
    orderId: string,
    deliveryData?: {
      deliveryReceiptNo?: string;
      deliveryMethod?: string;
      deliveryNotes?: string;
    }
  ) => {
    const today = new Date().toISOString().split('T')[0];
    let updatedOrder: FastTrackDisbursementOrder | undefined;

    setFastTrackOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          updatedOrder = {
            ...o,
            status: 'delivered',
            deliveredDate: today,
            deliveryReceiptNo: deliveryData?.deliveryReceiptNo?.trim() || o.deliveryReceiptNo,
            deliveryMethod: deliveryData?.deliveryMethod || o.deliveryMethod || 'cash_signed',
            deliveryNotes: deliveryData?.deliveryNotes?.trim() || o.deliveryNotes,
          };
          return updatedOrder;
        }
        return o;
      })
    );

    if (updatedOrder) {
      const orderObj = updatedOrder as FastTrackDisbursementOrder;
      const methodLabel =
        orderObj.deliveryMethod === 'postal_transfer'
          ? 'حوالة بريدية رسمية'
          : orderObj.deliveryMethod === 'direct_vendor_payment'
          ? 'سداد مباشر لفاتورة علاج أو دائن'
          : 'نقداً باليد بموجب إيصال موقع ومبصوم';

      const receiptRef = orderObj.deliveryReceiptNo
        ? ` (سند استلام رقم: ${orderObj.deliveryReceiptNo})`
        : '';
      const notesRef = orderObj.deliveryNotes ? ` [ملاحظات: ${orderObj.deliveryNotes}]` : '';

      // إثبات الصرف في السجل التاريخي للحالة (Case History / Timeline Entry)
      const timelineEntry = `[${today}] تم تسليم مساعدة مالية فورية بقيمة ${orderObj.amount.toLocaleString('en-US')} ج.م (إذن صرف رقم ${orderObj.voucherCode}) والمقيدة من حساب ${orderObj.shariaCategoryName} - طريقة الاستلام: ${methodLabel}${receiptRef}${notesRef}`;

      setCases((prevCases) =>
        prevCases.map((c) => {
          if (c.id === orderObj.caseId) {
            return {
              ...c,
              notes: c.notes ? `${timelineEntry}\n${c.notes}` : timelineEntry,
            };
          }
          return c;
        })
      );

      addAuditLog(
        'تأكيد تسليم مساعدة فورية',
        `تم تأكيد تسليم إذن الصرف (${orderObj.voucherCode}) بمبلغ ${orderObj.amount.toLocaleString('en-US')} ج.م للحالة ${orderObj.beneficiaryPrimaryName} بواسطة الباحث ${orderObj.assignedResearcher} - طريقة الاستلام: ${methodLabel}${receiptRef}${notesRef}`
      );
    }
  };

  const cancelFastTrackOrder = (orderId: string, reason?: string) => {
    const order = fastTrackOrders.find((o) => o.id === orderId);
    if (!order || order.status === 'cancelled') return;

    setFastTrackOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o))
    );

    setCases((prev) =>
      prev.map((c) =>
        c.id === order.caseId
          ? {
              ...c,
              historicalAssistanceTotal: Math.max(0, (c.historicalAssistanceTotal ?? 0) - order.amount),
            }
          : c
      )
    );

    setDonations((prev) => {
      if (order.donationId) {
        return prev.map((d) => {
          if (d.id === order.donationId) {
            return {
              ...d,
              allocatedAmount: Math.max(0, (d.allocatedAmount ?? 0) - order.amount),
              remainingAmount: (d.remainingAmount ?? 0) + order.amount,
            };
          }
          return d;
        });
      }

      let remToRestore = order.amount;
      return prev.map((d) => {
        if (
          d.restrictionType === 'restricted_purpose' &&
          d.shariaCategoryId === order.shariaCategoryId &&
          remToRestore > 0 &&
          (d.allocatedAmount ?? 0) > 0
        ) {
          const restore = Math.min(d.allocatedAmount ?? 0, remToRestore);
          remToRestore -= restore;
          return {
            ...d,
            allocatedAmount: (d.allocatedAmount ?? 0) - restore,
            remainingAmount: (d.remainingAmount ?? 0) + restore,
          };
        }
        return d;
      });
    });

    addAuditLog(
      'إلغاء إذن صرف فوري',
      `تم إلغاء إذن الصرف رقم (${order.voucherCode}) بمبلغ ${order.amount.toLocaleString('en-US')} ج.م للحالة ${order.beneficiaryPrimaryName}. السبب: ${reason || 'إلغاء إداري واسترداد الرصيد للصندوق'}`
    );
  };

  const getDeliveryProof = useCallback(
    (caseId: string, period?: string, custodyItemId?: string): DeliveryProof | undefined => {
      if (custodyItemId && deliveryProofs[custodyItemId]) {
        return deliveryProofs[custodyItemId];
      }
      if (period) {
        const periodKey = `${period}::${caseId}`;
        if (deliveryProofs[periodKey]) {
          return deliveryProofs[periodKey];
        }
        const alloc = allocations[period];
        const constructedId = alloc
          ? `cycle-${alloc.id}-alloc-item-${caseId}-${period}`
          : `cycle-alloc-${period}-alloc-item-${caseId}-${period}`;
        if (deliveryProofs[constructedId]) {
          return deliveryProofs[constructedId];
        }
        const matchedItem = alloc?.items?.find((i) => i.caseId === caseId);
        if (matchedItem?.deliveryProof) {
          return matchedItem.deliveryProof;
        }
      }
      return undefined;
    },
    [deliveryProofs, allocations]
  );

  const confirmCustodyItemDelivered = (item: CustodyDeliveryItem, proof?: DeliveryProof) => {
    if (item.sourceType === 'fast_track' && item.fastTrackOrderId) {
      markFastTrackOrderDelivered(item.fastTrackOrderId, {
        deliveryMethod: 'cash_signed',
        deliveryNotes:
          proof?.deliveryNote ||
          `تم تأكيد التسليم الميداني بواسطة ${authUser.name} من كشف العهدة`,
      });
      if (proof) {
        setDeliveryProofs((prev) => ({
          ...prev,
          [item.id]: proof,
        }));
      }
      return;
    }

    setDeliveredCustodyIds((prev) =>
      prev.includes(item.id) ? prev : [...prev, item.id]
    );

    if (proof) {
      setDeliveryProofs((prev) => {
        const next: Record<string, DeliveryProof> = {
          ...prev,
          [item.id]: proof,
        };
        if (item.cyclePeriod) {
          next[`${item.cyclePeriod}::${item.caseId}`] = proof;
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
                allocItem.caseId === item.caseId
                  ? { ...allocItem, deliveryProof: proof }
                  : allocItem
              ),
            },
          };
        });
      }
    }

    const proofAuditSuffix = proof
      ? ` (موثّق بصورة إثبات تسليم${proof.location ? ' + إحداثيات GPS' : ''}${
          proof.deliveryNote ? ` — ملاحظة: ${proof.deliveryNote}` : ''
        })`
      : '';

    addAuditLog(
      'تأكيد تسليم عهدة ميدانية',
      `أكد الباحث (${authUser.name}) تسليم مبلغ ${item.amount.toLocaleString('en-US')} ج.م للمستحق ${item.caseName} (${item.caseCode}) ضمن ${item.sourceLabel}${proofAuditSuffix}`
    );
  };

  return {
    addDonation,
    getRestrictedFundBalances,
    issueFastTrackDisbursement,
    markFastTrackOrderDelivered,
    cancelFastTrackOrder,
    getDeliveryProof,
    confirmCustodyItemDelivered,
  };
}
