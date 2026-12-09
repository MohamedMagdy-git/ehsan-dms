import type {
  BeneficiaryCase,
  MonthlyAllocation,
} from '@/types';
import type { LedgerEntry } from './details-types';

export function buildBeneficiaryLedger(params: {
  currentCase: BeneficiaryCase;
  allocations?: Record<string, MonthlyAllocation>;
  deliveredCustodyIds: string[];
  getDeliveredDate: (
    caseId: string,
    period?: string,
    custodyItemId?: string
  ) => string | undefined;
}): LedgerEntry[] {
  const {
    currentCase,
    allocations,
    deliveredCustodyIds,
    getDeliveredDate,
  } = params;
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

        const custodyItemId = `cycle-${alloc.id}-${item.id}`;
        const resolvedDeliveredDate =
          getDeliveredDate(caseId, alloc.period, custodyItemId) || item.deliveredDate;
        const isCustodyDelivered =
          deliveredCustodyIds.includes(custodyItemId) || Boolean(resolvedDeliveredDate);

        let status: LedgerEntry['status'] = isApproved
          ? isCustodyDelivered
            ? 'delivered'
            : 'approved'
          : 'draft';
        let statusLabel = isApproved
          ? isCustodyDelivered
            ? resolvedDeliveredDate
              ? `تم التسليم · ${resolvedDeliveredDate}`
              : 'تم التسليم'
            : 'بانتظار التسليم'
          : 'تحت المراجعة';

        if (item.isExcluded) {
          status = 'excluded';
          statusLabel = 'مستبعدة من الشهر';
        }

        const notes = item.isExcluded
          ? `[استبعاد]: ${item.exclusionReason || 'استبعاد مؤقت من صرف هذا الشهر'}`
          : item.isManuallyAdjusted && item.adjustmentReason
            ? `[تعديل المبلغ]: ${item.adjustmentReason}`
            : item.reasoning;

        entries.push({
          id: `alloc-${alloc.id}-${item.id}`,
          batchTitle: title,
          date,
          category: item.fundSourceName || 'الخزينة الموحدة',
          fundSourceBadge: 'الخزينة الموحدة',
          proposedAmount: item.proposedAmount,
          approvedAmount: item.approvedAmount,
          notes: notes || '-',
          status,
          statusLabel,
          voucherNo: isApproved
            ? `إيصال صرف #${alloc.period.replace('-', '')}-${caseCode.replace('CASE-', '')}`
            : `مسودة #${alloc.period}`,
          deliveredDate: resolvedDeliveredDate,
          period: alloc.period,
        });
      }
    });
  }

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
