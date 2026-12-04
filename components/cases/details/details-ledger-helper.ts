import type {
  BeneficiaryCase,
  DeliveryProof,
  FastTrackDisbursementOrder,
  MonthlyAllocation,
} from '@/types';
import type { LedgerEntry } from './details-types';

export function buildBeneficiaryLedger(params: {
  currentCase: BeneficiaryCase;
  allocations?: Record<string, MonthlyAllocation>;
  caseFastTrackOrders: FastTrackDisbursementOrder[];
  getDeliveryProof: (
    caseId: string,
    period?: string,
    custodyItemId?: string
  ) => DeliveryProof | undefined;
}): LedgerEntry[] {
  const { currentCase, allocations, caseFastTrackOrders, getDeliveryProof } = params;
  const entries: LedgerEntry[] = [];
  const caseId = currentCase.id;
  const caseCode = currentCase.code;

  if (allocations) {
    Object.values(allocations).forEach((alloc) => {
      const item = alloc.items?.find((i) => i.caseId === caseId);
      if (item && (item.approvedAmount > 0 || item.proposedAmount > 0 || item.isExcluded)) {
        const isApproved = alloc.status === 'approved';
        const date =
          alloc.periodDate ||
          alloc.executionDate ||
          (alloc.approvedDate
            ? alloc.approvedDate.split(' ')[0]
            : /^\d{4}-\d{2}$/.test(alloc.period)
              ? `${alloc.period}-15`
              : '-');
        const title = alloc.batchTitle || `كفالات ${alloc.periodLabel || alloc.period}`;

        let status: LedgerEntry['status'] = isApproved ? 'delivered' : 'draft';
        let statusLabel = isApproved ? 'تم الصرف' : 'تحت المراجعة';

        if (item.isExcluded) {
          status = 'excluded';
          statusLabel = 'مستبعدة من الشهر';
        }

        const notes = item.isExcluded
          ? `[استبعاد]: ${item.exclusionReason || 'استبعاد مؤقت من صرف هذا الشهر'}`
          : item.isManuallyAdjusted && item.adjustmentReason
            ? `[تعديل المبلغ]: ${item.adjustmentReason}`
            : item.reasoning;

        const custodyItemId = `cycle-${alloc.id}-${item.id}`;
        const resolvedProof =
          getDeliveryProof(caseId, alloc.period, custodyItemId) || item.deliveryProof;

        entries.push({
          id: `alloc-${alloc.id}-${item.id}`,
          batchTitle: title,
          date,
          category: item.fundSourceName || 'الصندوق العام',
          fundSourceBadge:
            item.fundSource === 'restricted_case'
              ? 'تبرع للحالة بالاسم'
              : item.fundSource === 'restricted_purpose'
                ? 'تبرع لغرض محدد'
                : 'صندوق عام',
          proposedAmount: item.proposedAmount,
          approvedAmount: item.approvedAmount,
          notes: notes || '-',
          status,
          statusLabel,
          voucherNo: isApproved
            ? `إيصال صرف #${alloc.period.replace('-', '')}-${caseCode.replace('CASE-', '')}`
            : `مسودة #${alloc.period}`,
          isFastTrack: false,
          deliveryProof: resolvedProof,
          period: alloc.period,
        });
      }
    });
  }

  caseFastTrackOrders.forEach((order) => {
    const ftCustodyId = `ft-${order.id}`;
    const resolvedProof =
      getDeliveryProof(caseId, undefined, ftCustodyId) || order.deliveryProof;

    entries.push({
      id: `ft-${order.id}`,
      batchTitle: `مساعدة فورية (${order.shariaCategoryName})`,
      date: order.deliveredDate || order.issuedDate,
      category: order.shariaCategoryName,
      fundSourceBadge: 'مساعدة فورية',
      proposedAmount: order.amount,
      approvedAmount: order.status === 'cancelled' ? 0 : order.amount,
      notes: `${order.purposeNote}${order.deliveryNotes ? ` · تسليم: ${order.deliveryNotes}` : ''}`,
      status:
        order.status === 'delivered'
          ? 'delivered'
          : order.status === 'cancelled'
            ? 'cancelled'
            : 'approved',
      statusLabel:
        order.status === 'delivered'
          ? 'تم التسليم'
          : order.status === 'cancelled'
            ? 'ملغي'
            : 'جاري التسليم',
      voucherNo: order.deliveryReceiptNo
        ? `${order.voucherCode} (إيصال: ${order.deliveryReceiptNo})`
        : order.voucherCode,
      isFastTrack: true,
      deliveryProof: resolvedProof,
    });
  });

  entries.sort((a, b) => b.date.localeCompare(a.date));
  return entries;
}

export function exportLedgerToCsv(
  currentCase: BeneficiaryCase,
  beneficiaryLedger: LedgerEntry[]
): boolean {
  if (beneficiaryLedger.length === 0) return false;
  const headers = [
    'اسم الدفعة / المساعدة',
    'تاريخ الصرف',
    'نوع المساعدة',
    'المبلغ المقرر (ج.م)',
    'المبلغ المنصرف (ج.م)',
    'ملاحظات',
    'حالة الاستلام',
    'رقم الإيصال',
  ];
  const rows = beneficiaryLedger.map((e) => [
    `"${e.batchTitle.replace(/"/g, '""')}"`,
    `"${e.date}"`,
    `"${e.category.replace(/"/g, '""')}"`,
    e.proposedAmount,
    e.approvedAmount,
    `"${e.notes.replace(/"/g, '""')}"`,
    `"${e.statusLabel}"`,
    `"${e.voucherNo}"`,
  ]);
  const csvContent =
    '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute(
    'download',
    `كشف_حساب_مساعدات_${currentCase.code}_${currentCase.fullName.replace(/\s+/g, '_')}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}
