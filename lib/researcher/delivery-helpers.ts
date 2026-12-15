import type {
  BeneficiaryCase,
  CustodyDeliveryItem,
  MonthlyAllocation,
} from '@/types';
import { buildCycleCustodyDeliveryItem } from '@/lib/delivery-proof-helpers';
import { formatCaseCode } from '@/lib/case-code';
import { resolveResearcherId } from '@/lib/researcher-relations';

export interface ResearcherDeliveryEntry {
  id: string;
  caseId: string;
  caseCode: string;
  familyName: string;
  area: string;
  phone: string;
  amount: number;
  payoutMethod: 'cash_researcher' | 'e_wallet';
  walletNumber?: string;
  isDelivered: boolean;
  deliveredDate?: string;
  deliveryNote?: string;
  cyclePeriod: string;
  cycleLabel: string;
  custodyItem: CustodyDeliveryItem;
}

export interface ResearcherDeliveryCycleGroup {
  period: string;
  label: string;
  approvedDate?: string;
  items: ResearcherDeliveryEntry[];
  totalAmount: number;
  deliveredAmount: number;
  remainingAmount: number;
  deliveredCount: number;
  pendingCount: number;
  totalCount: number;
  progressPercent: number;
}

function caseBelongsToResearcher(
  caseObj: BeneficiaryCase,
  researcherId: string,
  researcherName: string,
  isResearcherAccount: boolean,
  hasAssignedCases: boolean
): boolean {
  const normalizedTargetName = researcherName.trim();
  const caseAssignedName = (caseObj.assignedResearcher || '').trim();
  const resolvedCaseResearcherId = resolveResearcherId(
    caseObj.assignedResearcher,
    caseObj.researcherId
  );

  const isDirectMatch =
    (Boolean(researcherId) &&
      (caseObj.researcherId === researcherId ||
        resolvedCaseResearcherId === researcherId)) ||
    (Boolean(normalizedTargetName) && caseAssignedName === normalizedTargetName);

  if (isResearcherAccount) {
    return isDirectMatch;
  }
  return hasAssignedCases ? isDirectMatch : true;
}

export function buildResearcherDeliveryCycles(params: {
  allocations: Record<string, MonthlyAllocation>;
  cases: BeneficiaryCase[];
  deliveredCustodyIds: string[];
  deliveredDates: Record<string, string>;
  getDeliveredDate: (
    caseId: string,
    period?: string,
    custodyItemId?: string
  ) => string | undefined;
  researcherId: string;
  researcherName: string;
  isResearcherAccount: boolean;
}): ResearcherDeliveryCycleGroup[] {
  const {
    allocations,
    cases,
    deliveredCustodyIds,
    deliveredDates,
    getDeliveredDate,
    researcherId,
    researcherName,
    isResearcherAccount,
  } = params;

  const caseById = new Map<string, BeneficiaryCase>();
  let hasAssignedCases = false;

  for (const c of cases) {
    if (c.status === 'deleted') continue;
    caseById.set(c.id, c);
    if (
      c.researcherId === researcherId ||
      (c.assignedResearcher || '').trim() === researcherName.trim()
    ) {
      hasAssignedCases = true;
    }
  }

  const deliveredIdSet = new Set(deliveredCustodyIds);

  const approvedCycles = Object.values(allocations)
    .filter((cycle) => cycle.status === 'approved')
    .sort((a, b) => {
      const dateA = a.approvedDate || a.executionDate || a.period || '';
      const dateB = b.approvedDate || b.executionDate || b.period || '';
      return dateB.localeCompare(dateA);
    });

  const groups: ResearcherDeliveryCycleGroup[] = [];

  for (const cycle of approvedCycles) {
    const cycleLabel = (cycle.batchTitle || cycle.periodLabel || cycle.period).trim();
    const entries: ResearcherDeliveryEntry[] = [];

    for (const item of cycle.items) {
      if (item.isExcluded || item.approvedAmount <= 0) continue;

      const caseObj = caseById.get(item.caseId);
      if (!caseObj) continue;

      if (
        !caseBelongsToResearcher(
          caseObj,
          researcherId,
          researcherName,
          isResearcherAccount,
          hasAssignedCases
        )
      ) {
        continue;
      }

      const custodyId = `cycle-${cycle.id}-${item.id}`;
      const periodKey = `${cycle.period}::${item.caseId}`;
      const deliveredDate = getDeliveredDate(item.caseId, cycle.period, custodyId);
      const isDelivered = Boolean(
        deliveredIdSet.has(custodyId) ||
          deliveredDates[custodyId] ||
          deliveredDates[periodKey] ||
          item.deliveredDate ||
          deliveredDate
      );

      const custodyItem = buildCycleCustodyDeliveryItem({
        allocation: cycle,
        item,
        caseObj,
        isDelivered,
        deliveredDate,
      });

      const payoutMethod =
        custodyItem.payoutMethod === 'e_wallet' ? 'e_wallet' : 'cash_researcher';

      entries.push({
        id: custodyId,
        caseId: item.caseId,
        caseCode: formatCaseCode(item.caseCode || custodyItem.caseCode || caseObj.id),
        familyName: custodyItem.caseName,
        area: custodyItem.district || caseObj.district || caseObj.address || 'غير محدد',
        phone: custodyItem.beneficiaryPhone,
        amount: item.approvedAmount,
        payoutMethod,
        walletNumber: custodyItem.walletNumber,
        isDelivered,
        deliveredDate,
        deliveryNote: item.deliveryNote?.trim() || undefined,
        cyclePeriod: cycle.period,
        cycleLabel,
        custodyItem,
      });
    }

    if (entries.length === 0) continue;

    let totalAmount = 0;
    let deliveredAmount = 0;
    let deliveredCount = 0;

    for (const entry of entries) {
      totalAmount += entry.amount;
      if (entry.isDelivered) {
        deliveredAmount += entry.amount;
        deliveredCount += 1;
      }
    }

    const totalCount = entries.length;
    const pendingCount = totalCount - deliveredCount;
    const remainingAmount = Math.max(0, totalAmount - deliveredAmount);
    const progressPercent =
      totalCount > 0 ? Math.round((deliveredCount / totalCount) * 100) : 0;

    groups.push({
      period: cycle.period,
      label: cycleLabel,
      approvedDate: cycle.approvedDate?.split(' ')[0],
      items: entries,
      totalAmount,
      deliveredAmount,
      remainingAmount,
      deliveredCount,
      pendingCount,
      totalCount,
      progressPercent,
    });
  }

  return groups;
}

export function formatFamiliesCountArabic(count: number): string {
  if (count === 0) return '0 أسر';
  if (count === 1) return 'أسرة واحدة';
  if (count === 2) return 'أسرتين';
  if (count >= 3 && count <= 10) return `${count} أسر`;
  return `${count} أسرة`;
}

export function formatCurrencyEgp(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} ج.م`;
}

export function formatDeliveryDateLabel(isoDate?: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
