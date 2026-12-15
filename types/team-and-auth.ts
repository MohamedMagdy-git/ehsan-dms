import type { PayoutMethod } from './case';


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
  phone?: string;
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
  sourceType: 'allocation_cycle';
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
  loginPassword?: string;
  passwordHash?: string;
  passwordUpdatedAt?: string;
}
