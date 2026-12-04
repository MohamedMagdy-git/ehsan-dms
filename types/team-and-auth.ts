import type { PayoutMethod } from './case';
import type { DeliveryProof } from './finance-and-team';

export interface AuditLog {
  id: string;
  timestamp: string;
  action: string;
  user: string;
  details: string;
}

export type AppUserRole = 'admin' | 'finance' | 'researcher' | 'donor';
export type SystemAuthRole = 'admin' | 'researcher';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: SystemAuthRole;
  title: string;
  badgeLabel: string;
  avatarInitial: string;
  researcherId: string | null;
  assignedDistricts?: string[];
}

export interface CustodyDeliveryItem {
  id: string;
  sourceType: 'allocation_cycle' | 'fast_track';
  sourceLabel: string;
  cyclePeriod?: string;
  voucherCode?: string;
  caseId: string;
  caseCode: string;
  caseName: string;
  beneficiaryPhone: string;
  beneficiaryAddress: string;
  district: string;
  payoutMethod?: PayoutMethod;
  walletNumber?: string;
  researcherId?: string;
  assignedResearcher: string;
  amount: number;
  status: 'pending_delivery' | 'delivered';
  issuedDate: string;
  dueDeadlineDate?: string;
  deliveredDate?: string;
  purposeNote?: string;
  fastTrackOrderId?: string;
  deliveryProof?: DeliveryProof;
}

export interface UserSessionProfile {
  role: AppUserRole;
  name: string;
  title: string;
  avatarInitial: string;
  badgeLabel: string;
  defaultTab: string;
  allowedTabs: string[];
  description: string;
}

export interface ResearcherProfile {
  id: string;
  name: string;
  roleTitle: string;
  phone: string;
  email: string;
  assignedDistricts: string[];
  joinedDate: string;
  totalVisitsConducted: number;
  activeAssignedCasesCount: number;
  pendingVisitsCount: number;
  completionRate: number;
  bio: string;
  status?: 'active' | 'inactive';
}

export interface FastTrackDisbursementOrder {
  id: string;
  voucherCode: string;
  caseId: string;
  caseCode: string;
  caseName: string;
  beneficiaryPrimaryName: string;
  beneficiarySecondaryName?: string;
  beneficiaryNationalId: string;
  beneficiaryPhone: string;
  beneficiaryAddress: string;
  shariaCategoryId: string;
  shariaCategoryName: string;
  shariaCategoryColor: string;
  amount: number;
  assignedResearcher: string;
  researcherId?: string;
  issuedDate: string;
  dueDeadlineDate: string;
  status: 'pending_delivery' | 'delivered' | 'cancelled';
  deliveredDate?: string;
  deliveryReceiptNo?: string;
  deliveryMethod?: 'cash_signed' | 'postal_transfer' | 'direct_vendor_payment' | string;
  deliveryNotes?: string;
  purposeNote: string;
  issuedBy: string;
  manualReceiptNo?: string;
  donationId?: string;
  isRestrictedCaseOrder?: boolean;
  donorName?: string;
  deliveryProof?: DeliveryProof;
}
