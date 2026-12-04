import type { DeliveryProof } from '@/types';
import type { CaseDetailsTab } from '@/context/app-context.types';

export type CaseDetailsUnifiedTab =
  | 'overview'
  | 'family_health'
  | 'financials_survey'
  | 'completeness_docs'
  | 'activity';

export type UnifiedModalTab = CaseDetailsUnifiedTab;

export function normalizeToUnifiedTab(tab?: CaseDetailsTab): CaseDetailsUnifiedTab {
  switch (tab) {
    case 'members':
    case 'health':
      return 'family_health';
    case 'financials':
    case 'survey_qa':
      return 'financials_survey';
    case 'documents':
    case 'checklist':
      return 'completeness_docs';
    case 'visits':
    case 'notes':
      return 'activity';
    case 'profile':
    default:
      return 'overview';
  }
}

export interface LedgerEntry {
  id: string;
  batchTitle: string;
  date: string;
  category: string;
  fundSourceBadge: string;
  proposedAmount: number;
  approvedAmount: number;
  notes: string;
  status: 'delivered' | 'approved' | 'draft' | 'cancelled' | 'excluded';
  statusLabel: string;
  voucherNo: string;
  isFastTrack: boolean;
  deliveryProof?: DeliveryProof;
  period?: string;
}
