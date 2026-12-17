import { INITIAL_RESEARCHERS, INITIAL_VISITS } from '@/data/initial-mock-data';
import type {
  BeneficiaryCase,
  FieldVisit,
  CaseResearchReport,
  ResearcherProfile,
} from '@/types';

export type ProfileTab = 'cases' | 'reports';
export type CaseQuickFilter = 'all' | 'overdue' | 'revision' | 'first_visit';
export type ResearcherStatusFilter = 'all' | 'active' | 'inactive';

export interface UnifiedFieldReportEntry {
  id: string;
  caseId: string;
  caseCode: string;
  caseName: string;
  date: string;
  typeLabel: string;
  isUrgentStatus: boolean;
  observations: string;
  recommendation: string;
  attachmentsCount?: number;
  trustScore?: number;
  recommendedMonthlyAmount?: number;
}

export function getReportTypeLabel(
  visitType: 'initial_field' | 'periodic_followup' | 'emergency_check'
): string {
  switch (visitType) {
    case 'initial_field':
      return 'بحث ميداني أولي';
    case 'periodic_followup':
      return 'متابعة دورية';
    case 'emergency_check':
      return 'معاينة طارئة';
  }
}

export function getAvatarInitial(name: string): string {
  const cleaned = name.replace(/^(أ\.|م\.|د\.)\s*/u, '').trim();
  return cleaned.charAt(0) || name.charAt(0) || 'ب';
}

export function formatArabicCaseCount(
  count: number,
  suffixSingular: string,
  suffixDual: string,
  suffixPlural: string
): string {
  if (count === 1) return `حالة واحدة ${suffixSingular}`.trim();
  if (count === 2) return `حالتان ${suffixDual}`.trim();
  if (count >= 3 && count <= 10) return `${count} حالات ${suffixPlural}`.trim();
  return `${count} حالة ${suffixSingular}`.trim();
}

export function getArabicCasesNoun(count: number): string {
  return count >= 3 && count <= 10 ? 'حالات' : 'حالة';
}

export function buildUnifiedResearcherProfiles(params: {
  researcherProfiles: ResearcherProfile[];
  researchers: string[];
  cases: BeneficiaryCase[];
  isResearcherRole: boolean;
  sessionProfileName: string;
}): ResearcherProfile[] {
  const { researcherProfiles, researchers, cases, isResearcherRole, sessionProfileName } = params;
  const list: ResearcherProfile[] = researcherProfiles.map((r) => ({
    ...r,
    status: r.status === 'inactive' ? 'inactive' : 'active',
  }));
  const knownNames = new Set(list.map((r) => r.name.trim()));

  const extraNames = Array.from(
    new Set([
      ...researchers,
      ...cases.map((c) => c.assignedResearcher),
      ...(isResearcherRole ? [sessionProfileName] : []),
    ])
  ).filter((name): name is string => Boolean(name && name.trim()));

  extraNames.forEach((rawName, idx) => {
    const normalized = rawName.trim();
    if (!knownNames.has(normalized)) {
      knownNames.add(normalized);
      const derivedDistricts = Array.from(
        new Set(
          cases
            .filter((c) => c.assignedResearcher?.trim() === normalized)
            .map((c) => c.district)
            .filter(Boolean)
        )
      );
      list.push({
        id: `res-dynamic-${idx}`,
        name: normalized,
        roleTitle: 'باحث ميداني معتمد',
        phone: 'غير مسجل',
        email: 'غير مسجل',
        assignedDistricts: derivedDistricts.length > 0 ? derivedDistricts : ['نطاق عام'],
        joinedDate: new Date().toISOString().split('T')[0],
        totalVisitsConducted: 0,
        activeAssignedCasesCount: 0,
        pendingVisitsCount: 0,
        completionRate: 0,
        bio: 'باحث ميداني معتمد لمتابعة الأسر المستحقة وتوثيق الزيارات الدورية في منظومة إحسان.',
        status: 'active',
      });
    }
  });

  return list;
}

export function computeTotalVisitsCount(
  currentName: string,
  researcherVisitsCount: number,
  isDemoMode = false
): number {
  if (!isDemoMode) return researcherVisitsCount;
  const baseProfile = INITIAL_RESEARCHERS.find((r) => r.name.trim() === currentName);
  if (!baseProfile) return researcherVisitsCount;
  const initialMockVisitsForResearcher = INITIAL_VISITS.filter(
    (v) => v.researcherName.trim() === currentName
  ).length;
  const historicalArchiveBase = Math.max(
    0,
    baseProfile.totalVisitsConducted - initialMockVisitsForResearcher
  );
  return historicalArchiveBase + researcherVisitsCount;
}

export function buildUnifiedFieldReports(params: {
  researcherVisits: FieldVisit[];
  researchReports: CaseResearchReport[];
  assignedCases: BeneficiaryCase[];
  currentName: string;
}): UnifiedFieldReportEntry[] {
  const { researcherVisits, researchReports, assignedCases, currentName } = params;
  const entries: UnifiedFieldReportEntry[] = [];
  const matchedReportIds = new Set<string>();
  const representedCaseDates = new Set<string>();

  researcherVisits.forEach((v) => {
    const matchingReport = researchReports.find(
      (r) =>
        r.researcherName?.trim() === currentName &&
        r.caseId === v.caseId &&
        r.reportDate === v.visitDate
    );
    if (matchingReport) matchedReportIds.add(matchingReport.id);
    representedCaseDates.add(`${v.caseId}::${v.visitDate}`);

    entries.push({
      id: `visit-${v.id}`,
      caseId: v.caseId,
      caseCode: v.caseCode,
      caseName: v.caseName,
      date: v.visitDate,
      typeLabel: matchingReport
        ? getReportTypeLabel(matchingReport.visitType)
        : v.status === 'overdue'
        ? 'زيارة متأخرة عن الموعد'
        : 'زيارة ميدانية موثقة',
      isUrgentStatus: v.status === 'overdue',
      observations: v.observations,
      recommendation: matchingReport?.recommendations || v.recommendedChanges,
      attachmentsCount: v.attachmentsCount,
      trustScore: matchingReport?.trustScore,
    });
  });

  researchReports
    .filter((r) => r.researcherName?.trim() === currentName && !matchedReportIds.has(r.id))
    .forEach((r) => {
      representedCaseDates.add(`${r.caseId}::${r.reportDate}`);
      const combinedFindings = [r.housingNotes, r.incomeObservations, r.healthObservations]
        .filter(Boolean)
        .join(' · ');

      entries.push({
        id: `report-${r.id}`,
        caseId: r.caseId,
        caseCode: r.caseCode,
        caseName: r.caseName,
        date: r.reportDate,
        typeLabel: getReportTypeLabel(r.visitType),
        isUrgentStatus: r.documentsStatus === 'incomplete_questionable',
        observations: combinedFindings || 'تم استيفاء بيانات المعاينة الميدانية.',
        recommendation: r.recommendations,
        trustScore: r.trustScore,
      });
    });

  assignedCases.forEach((c) => {
    const recText = c.researcherRecommendation?.trim() || c.researcherJustification?.trim();
    if (!recText) return;
    const key = `${c.id}::${c.lastVisitDate || c.lastAssessmentDate}`;
    if (representedCaseDates.has(key)) return;

    entries.push({
      id: `case-rec-${c.id}`,
      caseId: c.id,
      caseCode: c.code,
      caseName: c.fullName,
      date: c.lastVisitDate || c.lastAssessmentDate || c.registrationDate,
      typeLabel: 'توصية بحث ميداني',
      isUrgentStatus: c.status === 'needs_revision',
      observations: c.caseSummary?.trim() || c.notes?.trim() || 'تم توثيق بيانات الحالة ميدانياً.',
      recommendation: recText,
      attachmentsCount: c.attachments?.length || undefined,
      trustScore: c.vulnerability?.confidenceScore,
      recommendedMonthlyAmount: c.recommendedMonthlyAmount,
    });
  });

  return entries.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}
