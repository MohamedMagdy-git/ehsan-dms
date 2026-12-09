import type {
  AllocationItem,
  BeneficiaryCase,
  CustodyDeliveryItem,
  MonthlyAllocation,
} from '@/types';
import { getEffectivePayoutMethod } from '@/lib/payout-helpers';
import { resolveResearcherId } from '@/lib/researcher-relations';

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatCaseCountArabic(count: number): string {
  if (count === 0) return '0 حالة';
  if (count === 1) return 'حالة واحدة';
  if (count === 2) return 'حالتان';
  if (count >= 3 && count <= 10) return `${count} حالات`;
  return `${count} حالة`;
}

export function buildCycleCustodyDeliveryItem(params: {
  allocation: MonthlyAllocation;
  item: AllocationItem;
  caseObj?: BeneficiaryCase;
  isDelivered: boolean;
  deliveredDate?: string;
}): CustodyDeliveryItem {
  const { allocation, item, caseObj, isDelivered, deliveredDate } = params;
  const custodyItemId = `cycle-${allocation.id}-${item.id}`;
  const payoutMethod = caseObj
    ? getEffectivePayoutMethod(caseObj.payoutMethod)
    : 'cash_researcher';

  return {
    id: custodyItemId,
    sourceType: 'allocation_cycle',
    sourceLabel: allocation.batchTitle || allocation.periodLabel,
    cyclePeriod: allocation.period,
    caseId: item.caseId,
    caseCode: item.caseCode,
    caseName: caseObj?.primaryName || caseObj?.fullName || item.caseName,
    beneficiaryPhone: caseObj?.phone || '',
    beneficiaryAddress: caseObj?.address || '',
    district: caseObj?.district || '',
    payoutMethod,
    walletNumber: payoutMethod === 'e_wallet' ? caseObj?.walletNumber : undefined,
    researcherId: resolveResearcherId(
      caseObj?.assignedResearcher,
      caseObj?.researcherId
    ),
    assignedResearcher: caseObj?.assignedResearcher || 'غير محدد',
    amount: item.approvedAmount,
    status: isDelivered ? 'delivered' : 'pending_delivery',
    issuedDate:
      allocation.approvedDate?.split(' ')[0] ||
      allocation.executionDate ||
      allocation.generatedDate,
    deliveredDate,
    purposeNote: item.reasoning,
  };
}

export const SEED_CASE_05_CUSTODY_ID = 'cycle-alloc-2026-10-alloc-item-case-05-2026-10';
export const SEED_CASE_05_PERIOD_KEY = '2026-10::case-05';
export const SEED_CASE_05_DELIVERED_DATE = '2026-10-16';

export const INITIAL_SEED_DELIVERED_CUSTODY_IDS: string[] = [SEED_CASE_05_CUSTODY_ID];

export const INITIAL_SEED_DELIVERED_DATES: Record<string, string> = {
  [SEED_CASE_05_CUSTODY_ID]: SEED_CASE_05_DELIVERED_DATE,
  [SEED_CASE_05_PERIOD_KEY]: SEED_CASE_05_DELIVERED_DATE,
};
