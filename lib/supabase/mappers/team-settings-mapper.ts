import type {
  AuditLog,
  AuthUser,
  ChronicDiseaseConfig,
  NeedReasonConfig,
  OptionOrigin,
  OrganizationBrandingInfo,
  ReferralSourceConfig,
  ResearcherProfile,
  ScoringRulesConfig,
  SystemAuthRole,
} from '@/types';
import {
  type NumericLike,
  toBoolean,
  toNullableString,
  toNumber,
  toOptionalNumber,
  toOptionalString,
  toStringArray,
} from './shared';

export interface ProfileRow {
  id: string;
  email: string;
  phone: string | null;
  name: string;
  role: SystemAuthRole;
  title: string;
  badge_label: string;
  avatar_initial: string;
  researcher_id: string | null;
  assigned_districts: string[] | null;
  is_active: boolean;
}

export interface ResearcherRow {
  id: string;
  name: string;
  role_title: string;
  phone: string;
  email: string;
  assigned_districts: string[] | null;
  joined_date: string;
  total_visits_conducted: NumericLike;
  active_assigned_cases_count: NumericLike;
  pending_visits_count: NumericLike;
  completion_rate: NumericLike;
  bio: string;
  status: 'active' | 'inactive' | null;
}

export interface ChronicDiseaseRow {
  id: string;
  name: string;
  default_monthly_cost: NumericLike;
  is_active: boolean;
}

export interface NeedReasonRow {
  id: string;
  label: string;
  description: string | null;
  is_active: boolean;
  origin: OptionOrigin;
}

export interface ReferralSourceRow {
  id: string;
  label: string;
  is_active: boolean;
  origin: OptionOrigin;
}

export const APP_SETTING_KEYS = {
  SCORING_RULES: 'scoring_rules',
  ORGANIZATION_BRANDING: 'organization_branding',
} as const;

export type AppSettingKey = (typeof APP_SETTING_KEYS)[keyof typeof APP_SETTING_KEYS];

export interface AppSettingRow<T = unknown> {
  key: string;
  value: T;
}

export interface AuditLogRow {
  id: string;
  timestamp: string;
  action: string;
  user_name: string;
  details: string;
}

export function profileFromDb(row: ProfileRow): AuthUser {
  return {
    id: row.id,
    email: row.email,
    phone: toOptionalString(row.phone),
    name: row.name,
    role: row.role,
    title: row.title,
    badgeLabel: row.badge_label,
    avatarInitial: row.avatar_initial,
    researcherId: row.researcher_id ?? null,
    assignedDistricts: row.assigned_districts
      ? toStringArray(row.assigned_districts)
      : undefined,
  };
}

export function profileToDb(user: AuthUser, isActive = true): ProfileRow {
  return {
    id: user.id,
    email: user.email,
    phone: toNullableString(user.phone),
    name: user.name,
    role: user.role,
    title: user.title,
    badge_label: user.badgeLabel,
    avatar_initial: user.avatarInitial,
    researcher_id: user.researcherId ?? null,
    assigned_districts: user.assignedDistricts ?? null,
    is_active: isActive,
  };
}

export function researcherFromDb(row: ResearcherRow): ResearcherProfile {
  return {
    id: row.id,
    name: row.name,
    roleTitle: row.role_title,
    phone: row.phone,
    email: row.email,
    assignedDistricts: toStringArray(row.assigned_districts),
    joinedDate: row.joined_date,
    totalVisitsConducted: toNumber(row.total_visits_conducted, 0),
    activeAssignedCasesCount: toNumber(row.active_assigned_cases_count, 0),
    pendingVisitsCount: toNumber(row.pending_visits_count, 0),
    completionRate: toNumber(row.completion_rate, 0),
    bio: row.bio ?? '',
    status: row.status ?? 'active',
  };
}

export function researcherToDb(profile: ResearcherProfile): ResearcherRow {
  return {
    id: profile.id,
    name: profile.name,
    role_title: profile.roleTitle,
    phone: profile.phone,
    email: profile.email,
    assigned_districts: toStringArray(profile.assignedDistricts),
    joined_date: profile.joinedDate,
    total_visits_conducted: toNumber(profile.totalVisitsConducted, 0),
    active_assigned_cases_count: toNumber(profile.activeAssignedCasesCount, 0),
    pending_visits_count: toNumber(profile.pendingVisitsCount, 0),
    completion_rate: toNumber(profile.completionRate, 0),
    bio: profile.bio ?? '',
    status: profile.status ?? 'active',
  };
}

export function chronicDiseaseFromDb(row: ChronicDiseaseRow): ChronicDiseaseConfig {
  return {
    id: row.id,
    name: row.name,
    defaultMonthlyCost: toNumber(row.default_monthly_cost, 0),
    isActive: toBoolean(row.is_active, true),
  };
}

export function chronicDiseaseToDb(item: ChronicDiseaseConfig): ChronicDiseaseRow {
  return {
    id: item.id,
    name: item.name,
    default_monthly_cost: toNumber(item.defaultMonthlyCost, 0),
    is_active: toBoolean(item.isActive, true),
  };
}

export function needReasonFromDb(row: NeedReasonRow): NeedReasonConfig {
  return {
    id: row.id,
    label: row.label,
    description: toOptionalString(row.description),
    isActive: toBoolean(row.is_active, true),
    origin: row.origin,
  };
}

export function needReasonToDb(item: NeedReasonConfig): NeedReasonRow {
  return {
    id: item.id,
    label: item.label,
    description: toNullableString(item.description),
    is_active: toBoolean(item.isActive, true),
    origin: item.origin,
  };
}

export function referralSourceFromDb(row: ReferralSourceRow): ReferralSourceConfig {
  return {
    id: row.id,
    label: row.label,
    isActive: toBoolean(row.is_active, true),
    origin: row.origin,
  };
}

export function referralSourceToDb(item: ReferralSourceConfig): ReferralSourceRow {
  return {
    id: item.id,
    label: item.label,
    is_active: toBoolean(item.isActive, true),
    origin: item.origin,
  };
}

function unwrapSettingValue<T>(
  rowOrValue: AppSettingRow<T> | T | null | undefined
): T | undefined {
  if (rowOrValue === null || rowOrValue === undefined) {
    return undefined;
  }
  if (
    typeof rowOrValue === 'object' &&
    'key' in (rowOrValue as Record<string, unknown>) &&
    'value' in (rowOrValue as Record<string, unknown>)
  ) {
    return (rowOrValue as AppSettingRow<T>).value;
  }
  return rowOrValue as T;
}

export function scoringRulesFromDb(
  rowOrValue: AppSettingRow<Partial<ScoringRulesConfig>> | Partial<ScoringRulesConfig> | null | undefined,
  fallback?: ScoringRulesConfig
): ScoringRulesConfig {
  const raw = unwrapSettingValue(rowOrValue);
  return {
    financialGapWeight: toNumber(raw?.financialGapWeight, fallback?.financialGapWeight ?? 0),
    medicalUrgencyWeight: toNumber(raw?.medicalUrgencyWeight, fallback?.medicalUrgencyWeight ?? 0),
    orphanDependentsWeight: toNumber(
      raw?.orphanDependentsWeight,
      fallback?.orphanDependentsWeight ?? 0
    ),
    housingConditionWeight: toNumber(
      raw?.housingConditionWeight,
      fallback?.housingConditionWeight ?? 0
    ),
    workCapacityWeight: toNumber(raw?.workCapacityWeight, fallback?.workCapacityWeight ?? 0),
    overdueVisitMonths: toNumber(raw?.overdueVisitMonths, fallback?.overdueVisitMonths ?? 6),
    dataUpdateIntervalDays:
      toOptionalNumber(raw?.dataUpdateIntervalDays) ?? fallback?.dataUpdateIntervalDays,
    maxAssistanceCap: toNumber(raw?.maxAssistanceCap, fallback?.maxAssistanceCap ?? 0),
    minAssistanceFloor: toNumber(raw?.minAssistanceFloor, fallback?.minAssistanceFloor ?? 0),
  };
}

export function scoringRulesToDb(
  config: ScoringRulesConfig
): AppSettingRow<ScoringRulesConfig> {
  return {
    key: APP_SETTING_KEYS.SCORING_RULES,
    value: {
      financialGapWeight: toNumber(config.financialGapWeight, 0),
      medicalUrgencyWeight: toNumber(config.medicalUrgencyWeight, 0),
      orphanDependentsWeight: toNumber(config.orphanDependentsWeight, 0),
      housingConditionWeight: toNumber(config.housingConditionWeight, 0),
      workCapacityWeight: toNumber(config.workCapacityWeight, 0),
      overdueVisitMonths: toNumber(config.overdueVisitMonths, 6),
      dataUpdateIntervalDays: toOptionalNumber(config.dataUpdateIntervalDays),
      maxAssistanceCap: toNumber(config.maxAssistanceCap, 0),
      minAssistanceFloor: toNumber(config.minAssistanceFloor, 0),
    },
  };
}

export function organizationBrandingFromDb(
  rowOrValue:
    | AppSettingRow<Partial<OrganizationBrandingInfo>>
    | Partial<OrganizationBrandingInfo>
    | null
    | undefined,
  fallback?: OrganizationBrandingInfo
): OrganizationBrandingInfo {
  const raw = unwrapSettingValue(rowOrValue);
  return {
    associationName: raw?.associationName ?? fallback?.associationName ?? '',
    registrationNumber: raw?.registrationNumber ?? fallback?.registrationNumber ?? '',
    governorateOrBranch: raw?.governorateOrBranch ?? fallback?.governorateOrBranch ?? '',
  };
}

export function organizationBrandingToDb(
  branding: OrganizationBrandingInfo
): AppSettingRow<OrganizationBrandingInfo> {
  return {
    key: APP_SETTING_KEYS.ORGANIZATION_BRANDING,
    value: {
      associationName: branding.associationName,
      registrationNumber: branding.registrationNumber,
      governorateOrBranch: branding.governorateOrBranch,
    },
  };
}

export function auditLogFromDb(row: AuditLogRow): AuditLog {
  return {
    id: row.id,
    timestamp: row.timestamp,
    action: row.action,
    user: row.user_name,
    details: row.details,
  };
}

export function auditLogToDb(log: AuditLog): AuditLogRow {
  return {
    id: log.id,
    timestamp: log.timestamp,
    action: log.action,
    user_name: log.user,
    details: log.details,
  };
}
