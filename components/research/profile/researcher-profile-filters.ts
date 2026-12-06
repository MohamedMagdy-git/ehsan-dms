import { normalizeCaseStatus } from '@/lib/case-status';
import { checkVisitOverdueStatus } from '@/services/scoring-engine';
import type { BeneficiaryCase, ResearcherProfile } from '@/types';
import type {
  CaseQuickFilter,
  ResearcherStatusFilter,
  UnifiedFieldReportEntry,
} from './researcher-profile-helpers';

export function checkResearcherCaseOverdue(
  c: BeneficiaryCase,
  updateIntervalDays: number
): boolean {
  const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
  if (canonical === 'needs_update') return true;
  if (!c.lastVisitDate || canonical === 'draft' || canonical === 'deleted') return false;
  return checkVisitOverdueStatus(c.lastVisitDate, updateIntervalDays).isOverdue;
}

export function computeResearcherStats(params: {
  assignedCases: BeneficiaryCase[];
  currentResearcher?: ResearcherProfile;
  updateIntervalDays: number;
}) {
  const { assignedCases, currentResearcher, updateIntervalDays } = params;
  const activeAssignedCases = assignedCases.filter(
    (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) !== 'deleted'
  );
  const overdueCases = activeAssignedCases.filter((c) =>
    checkResearcherCaseOverdue(c, updateIntervalDays)
  );
  const needsRevisionCases = activeAssignedCases.filter(
    (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'needs_revision'
  );
  const firstVisitPendingCases = activeAssignedCases.filter(
    (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'draft'
  );
  const onTimeCasesCount = Math.max(0, activeAssignedCases.length - overdueCases.length);
  const commitmentRate =
    activeAssignedCases.length > 0
      ? Math.round((onTimeCasesCount / activeAssignedCases.length) * 100)
      : currentResearcher?.completionRate ?? 100;

  const districtSet = new Set<string>(currentResearcher?.assignedDistricts || []);
  assignedCases.forEach((c) => {
    if (c.district && c.district.trim()) districtSet.add(c.district.trim());
  });

  return {
    activeAssignedCases,
    overdueCases,
    needsRevisionCases,
    firstVisitPendingCases,
    onTimeCasesCount,
    commitmentRate,
    coverageDistricts: Array.from(districtSet),
  };
}

export function filterResearcherOptionsByStatus(
  profiles: ResearcherProfile[],
  statusFilter: ResearcherStatusFilter
): ResearcherProfile[] {
  if (statusFilter === 'active') {
    return profiles.filter((r) => r.status !== 'inactive');
  }
  if (statusFilter === 'inactive') {
    const inactiveList = profiles.filter((r) => r.status === 'inactive');
    return inactiveList.length > 0 ? inactiveList : profiles;
  }
  return profiles;
}

export function resolveCurrentResearcher(params: {
  isResearcherRole: boolean;
  authResearcherId?: string | null;
  sessionProfileName: string;
  filteredOptions: ResearcherProfile[];
  allProfiles: ResearcherProfile[];
  selectedId: string;
}): ResearcherProfile | undefined {
  const {
    isResearcherRole,
    authResearcherId,
    sessionProfileName,
    filteredOptions,
    allProfiles,
    selectedId,
  } = params;

  if (isResearcherRole) {
    if (authResearcherId) {
      const byId = allProfiles.find((r) => r.id === authResearcherId);
      if (byId) return byId;
    }
    const ownProfile = allProfiles.find(
      (r) => r.name.trim() === sessionProfileName.trim()
    );
    if (ownProfile) return ownProfile;
  }

  return (
    filteredOptions.find((r) => r.id === selectedId) ||
    filteredOptions[0] ||
    allProfiles.find((r) => r.id === selectedId) ||
    allProfiles[0]
  );
}

export function filterResearcherCases(params: {
  assignedCases: BeneficiaryCase[];
  caseFilter: CaseQuickFilter;
  searchQuery: string;
  isCaseOverdueLive: (c: BeneficiaryCase) => boolean;
}): BeneficiaryCase[] {
  const { assignedCases, caseFilter, searchQuery, isCaseOverdueLive } = params;
  const q = searchQuery.trim().toLowerCase();
  return assignedCases.filter((c) => {
    const overdue = isCaseOverdueLive(c);
    const canonical = normalizeCaseStatus(c.status, overdue || c.isVisitOverdue);
    if (caseFilter === 'overdue' && !overdue) return false;
    if (caseFilter === 'revision' && canonical !== 'needs_revision') return false;
    if (caseFilter === 'first_visit' && canonical !== 'draft') return false;
    if (!q) return true;
    return (
      c.fullName.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      (c.secondaryName || '').toLowerCase().includes(q) ||
      c.district.toLowerCase().includes(q) ||
      c.governorate.toLowerCase().includes(q)
    );
  });
}

export function filterResearcherReports(
  reports: UnifiedFieldReportEntry[],
  searchQuery: string
): UnifiedFieldReportEntry[] {
  const q = searchQuery.trim().toLowerCase();
  if (!q) return reports;
  return reports.filter(
    (entry) =>
      entry.caseName.toLowerCase().includes(q) ||
      entry.caseCode.toLowerCase().includes(q) ||
      entry.observations.toLowerCase().includes(q) ||
      entry.recommendation.toLowerCase().includes(q) ||
      entry.typeLabel.toLowerCase().includes(q)
  );
}
