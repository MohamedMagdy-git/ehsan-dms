import type {
  AssessmentFactorBreakdown,
  BeneficiaryCase,
  CaseFinancials,
  CaseNote,
  CaseNoteCategory,
  CaseResearchReport,
  CaseStatus,
  CaseSurveyAnswers,
  CaseVulnerability,
  DocumentsChecklist,
  FieldVisit,
  HouseholdMember,
  MockAttachment,
  PayoutMethod,
  PriorityLevel,
} from '@/types';
import {
  type NumericLike,
  toBoolean,
  toNullableNumber,
  toNullableString,
  toNumber,
  toOptionalNumber,
  toOptionalString,
} from './shared';

export interface CaseRow {
  id: string;
  code: string;
  primary_name: string;
  secondary_name: string | null;
  full_name: string;
  national_id: string;
  phone: string;
  secondary_phone: string | null;
  payout_method: PayoutMethod | null;
  wallet_number: string | null;
  governorate: string;
  district: string;
  address: string;
  assigned_researcher: string;
  researcher_id: string | null;
  created_by: 'admin' | 'researcher' | null;
  directions_note: string | null;
  registration_date: string;
  status: CaseStatus;
  priority: PriorityLevel;
  priority_score: NumericLike;
  last_assessment_date: string;
  last_visit_date: string;
  next_visit_due_date: string;
  is_visit_overdue: boolean;
  notes: string;
  historical_assistance_total: NumericLike;
  referral_source: string | null;
  case_summary: string | null;
  researcher_recommendation: string | null;
  recommended_assistance_type: string | null;
  recommended_monthly_amount: NumericLike;
  researcher_justification: string | null;
  one_time_aid_fulfilled_cycle_id: string | null;
  one_time_aid_fulfilled_date: string | null;
  one_time_aid_fulfilled_amount: NumericLike;
  admin_revision_note: string | null;
  voice_note_url: string | null;
  voice_note_duration: NumericLike;
  gps_location: BeneficiaryCase['gpsLocation'] | null;
  household_members: HouseholdMember[] | null;
  financials: Partial<CaseFinancials> | null;
  vulnerability: Partial<CaseVulnerability> | null;
  attachments: MockAttachment[] | null;
  documents_checklist: DocumentsChecklist | null;
  survey_answers: CaseSurveyAnswers | null;
  survey_completeness: BeneficiaryCase['surveyCompleteness'] | null;
  assessment_factors: AssessmentFactorBreakdown | null;
}

export interface FieldVisitRow {
  id: string;
  case_id: string;
  case_code: string;
  case_name: string;
  researcher_name: string;
  researcher_id: string | null;
  visit_date: string;
  scheduled_next_date: string;
  status: FieldVisit['status'];
  observations: string;
  recommended_changes: string;
  attachments_count: NumericLike;
  voice_note_url: string | null;
  gps_location: FieldVisit['gpsLocation'] | null;
  checklist_summary: Record<string, boolean> | null;
}

export interface CaseResearchReportRow {
  id: string;
  case_id: string;
  case_code: string;
  case_name: string;
  researcher_name: string;
  researcher_id: string | null;
  report_date: string;
  visit_type: CaseResearchReport['visitType'];
  housing_notes: string;
  income_observations: string;
  health_observations: string;
  recommendations: string;
  trust_score: NumericLike;
  documents_status: CaseResearchReport['documentsStatus'];
  assessed_score: NumericLike;
}

export interface CaseNoteRow {
  id: string;
  case_id: string;
  author_name: string;
  author_role: string;
  author_id: string | null;
  author_user_id: string | null;
  is_private: boolean;
  content: string;
  category: CaseNoteCategory | null;
  timestamp: NumericLike;
  created_at: string;
}

function normalizeFinancials(raw: Partial<CaseFinancials> | null | undefined): CaseFinancials {
  return {
    directIncome: toNumber(raw?.directIncome, 0),
    indirectIncome: toNumber(raw?.indirectIncome, 0),
    basicExpenses: toNumber(raw?.basicExpenses, 0),
    medicalExpenses: toNumber(raw?.medicalExpenses, 0),
    externalAid: toNumber(raw?.externalAid, 0),
    netFinancialGap: toNumber(raw?.netFinancialGap, 0),
    estimatedAssistanceNeed: toNumber(raw?.estimatedAssistanceNeed, 0),
  };
}

function normalizeVulnerability(
  raw: Partial<CaseVulnerability> | null | undefined
): CaseVulnerability {
  return {
    hasChronicIllness: toBoolean(raw?.hasChronicIllness, false),
    chronicIllnessDetails: toOptionalString(raw?.chronicIllnessDetails),
    isOrphanHousehold: toBoolean(raw?.isOrphanHousehold, false),
    orphanCount: toNumber(raw?.orphanCount, 0),
    dependentsCount: toNumber(raw?.dependentsCount, 0),
    housingCondition: raw?.housingCondition ?? 'rent_stable',
    foodInsecurityLevel: raw?.foodInsecurityLevel ?? 'moderate',
    workCapacity: raw?.workCapacity ?? 'partial',
    confidenceScore: toNumber(raw?.confidenceScore, 80),
    incompleteDocuments: toBoolean(raw?.incompleteDocuments, false),
    exceptionApproved: toBoolean(raw?.exceptionApproved, false),
    exceptionApprovedBy: toOptionalString(raw?.exceptionApprovedBy),
    exceptionReason: toOptionalString(raw?.exceptionReason),
  };
}

export function caseFromDb(row: CaseRow): BeneficiaryCase {
  return {
    id: row.id,
    code: row.code,
    primaryName: row.primary_name,
    secondaryName: toOptionalString(row.secondary_name),
    fullName: row.full_name,
    nationalId: row.national_id,
    phone: row.phone,
    secondaryPhone: toOptionalString(row.secondary_phone),
    payoutMethod: row.payout_method ?? undefined,
    walletNumber: toOptionalString(row.wallet_number),
    governorate: row.governorate,
    district: row.district,
    address: row.address,
    assignedResearcher: row.assigned_researcher,
    researcherId: toOptionalString(row.researcher_id),
    createdBy: row.created_by ?? undefined,
    directionsNote: toOptionalString(row.directions_note),
    registrationDate: row.registration_date,
    status: row.status,
    priority: row.priority,
    priorityScore: toOptionalNumber(row.priority_score),
    lastAssessmentDate: row.last_assessment_date,
    lastVisitDate: row.last_visit_date,
    nextVisitDueDate: row.next_visit_due_date,
    isVisitOverdue: toBoolean(row.is_visit_overdue, false),
    householdMembers: Array.isArray(row.household_members) ? row.household_members : [],
    financials: normalizeFinancials(row.financials),
    vulnerability: normalizeVulnerability(row.vulnerability),
    notes: row.notes ?? '',
    historicalAssistanceTotal: toNumber(row.historical_assistance_total, 0),
    attachments: Array.isArray(row.attachments) ? row.attachments : [],
    documentsChecklist: row.documents_checklist ?? undefined,
    referralSource: toOptionalString(row.referral_source),
    caseSummary: toOptionalString(row.case_summary),
    researcherRecommendation: toOptionalString(row.researcher_recommendation),
    recommendedAssistanceType: toOptionalString(row.recommended_assistance_type),
    recommendedMonthlyAmount: toOptionalNumber(row.recommended_monthly_amount),
    researcherJustification: toOptionalString(row.researcher_justification),
    oneTimeAidFulfilledCycleId: toOptionalString(row.one_time_aid_fulfilled_cycle_id),
    oneTimeAidFulfilledDate: toOptionalString(row.one_time_aid_fulfilled_date),
    oneTimeAidFulfilledAmount: toOptionalNumber(row.one_time_aid_fulfilled_amount),
    adminRevisionNote: toOptionalString(row.admin_revision_note),
    gpsLocation: row.gps_location ?? undefined,
    voiceNoteUrl: toOptionalString(row.voice_note_url),
    voiceNoteDuration: toOptionalNumber(row.voice_note_duration),
    surveyAnswers: row.survey_answers ?? undefined,
    surveyCompleteness: row.survey_completeness ?? undefined,
    assessmentFactors: row.assessment_factors ?? undefined,
  };
}

export function caseToDb(item: BeneficiaryCase): CaseRow {
  return {
    id: item.id,
    code: item.code,
    primary_name: item.primaryName,
    secondary_name: toNullableString(item.secondaryName),
    full_name: item.fullName,
    national_id: item.nationalId,
    phone: item.phone,
    secondary_phone: toNullableString(item.secondaryPhone),
    payout_method: item.payoutMethod ?? null,
    wallet_number: toNullableString(item.walletNumber),
    governorate: item.governorate,
    district: item.district,
    address: item.address,
    assigned_researcher: item.assignedResearcher,
    researcher_id: toNullableString(item.researcherId),
    created_by: item.createdBy ?? null,
    directions_note: toNullableString(item.directionsNote),
    registration_date: item.registrationDate,
    status: item.status,
    priority: item.priority,
    priority_score: toNullableNumber(item.priorityScore),
    last_assessment_date: item.lastAssessmentDate,
    last_visit_date: item.lastVisitDate,
    next_visit_due_date: item.nextVisitDueDate,
    is_visit_overdue: toBoolean(item.isVisitOverdue, false),
    notes: item.notes ?? '',
    historical_assistance_total: toNumber(item.historicalAssistanceTotal, 0),
    referral_source: toNullableString(item.referralSource),
    case_summary: toNullableString(item.caseSummary),
    researcher_recommendation: toNullableString(item.researcherRecommendation),
    recommended_assistance_type: toNullableString(item.recommendedAssistanceType),
    recommended_monthly_amount: toNullableNumber(item.recommendedMonthlyAmount),
    researcher_justification: toNullableString(item.researcherJustification),
    one_time_aid_fulfilled_cycle_id: toNullableString(item.oneTimeAidFulfilledCycleId),
    one_time_aid_fulfilled_date: toNullableString(item.oneTimeAidFulfilledDate),
    one_time_aid_fulfilled_amount: toNullableNumber(item.oneTimeAidFulfilledAmount),
    admin_revision_note: toNullableString(item.adminRevisionNote),
    voice_note_url: toNullableString(item.voiceNoteUrl),
    voice_note_duration: toNullableNumber(item.voiceNoteDuration),
    gps_location: item.gpsLocation ?? null,
    household_members: item.householdMembers ?? [],
    financials: item.financials,
    vulnerability: item.vulnerability,
    attachments: item.attachments ?? [],
    documents_checklist: item.documentsChecklist ?? null,
    survey_answers: item.surveyAnswers ?? null,
    survey_completeness: item.surveyCompleteness ?? null,
    assessment_factors: item.assessmentFactors ?? null,
  };
}

export function fieldVisitFromDb(row: FieldVisitRow): FieldVisit {
  return {
    id: row.id,
    caseId: row.case_id,
    caseCode: row.case_code,
    caseName: row.case_name,
    researcherName: row.researcher_name,
    researcherId: toOptionalString(row.researcher_id),
    visitDate: row.visit_date,
    scheduledNextDate: row.scheduled_next_date,
    status: row.status,
    observations: row.observations ?? '',
    recommendedChanges: row.recommended_changes ?? '',
    attachmentsCount: toNumber(row.attachments_count, 0),
    voiceNoteUrl: toOptionalString(row.voice_note_url),
    gpsLocation: row.gps_location ?? undefined,
    checklistSummary: row.checklist_summary ?? undefined,
  };
}

export function fieldVisitToDb(visit: FieldVisit): FieldVisitRow {
  return {
    id: visit.id,
    case_id: visit.caseId,
    case_code: visit.caseCode,
    case_name: visit.caseName,
    researcher_name: visit.researcherName,
    researcher_id: toNullableString(visit.researcherId),
    visit_date: visit.visitDate,
    scheduled_next_date: visit.scheduledNextDate,
    status: visit.status,
    observations: visit.observations ?? '',
    recommended_changes: visit.recommendedChanges ?? '',
    attachments_count: toNumber(visit.attachmentsCount, 0),
    voice_note_url: toNullableString(visit.voiceNoteUrl),
    gps_location: visit.gpsLocation ?? null,
    checklist_summary: visit.checklistSummary ?? null,
  };
}

export function caseResearchReportFromDb(row: CaseResearchReportRow): CaseResearchReport {
  return {
    id: row.id,
    caseId: row.case_id,
    caseCode: row.case_code,
    caseName: row.case_name,
    researcherName: row.researcher_name,
    researcherId: toOptionalString(row.researcher_id),
    reportDate: row.report_date,
    visitType: row.visit_type,
    housingNotes: row.housing_notes ?? '',
    incomeObservations: row.income_observations ?? '',
    healthObservations: row.health_observations ?? '',
    recommendations: row.recommendations ?? '',
    trustScore: toNumber(row.trust_score, 0),
    documentsStatus: row.documents_status,
    assessedScore: toNumber(row.assessed_score, 0),
  };
}

export function caseResearchReportToDb(report: CaseResearchReport): CaseResearchReportRow {
  return {
    id: report.id,
    case_id: report.caseId,
    case_code: report.caseCode,
    case_name: report.caseName,
    researcher_name: report.researcherName,
    researcher_id: toNullableString(report.researcherId),
    report_date: report.reportDate,
    visit_type: report.visitType,
    housing_notes: report.housingNotes ?? '',
    income_observations: report.incomeObservations ?? '',
    health_observations: report.healthObservations ?? '',
    recommendations: report.recommendations ?? '',
    trust_score: toNumber(report.trustScore, 0),
    documents_status: report.documentsStatus,
    assessed_score: toNumber(report.assessedScore, 0),
  };
}

export function caseNoteFromDb(row: CaseNoteRow): CaseNote {
  return {
    id: row.id,
    caseId: row.case_id,
    authorName: row.author_name,
    authorRole: row.author_role,
    authorId: toOptionalString(row.author_id),
    authorUserId: toOptionalString(row.author_user_id),
    isPrivate: toBoolean(row.is_private, false),
    content: row.content,
    category: row.category ?? undefined,
    timestamp: toNumber(row.timestamp, Date.now()),
    createdAt: row.created_at,
  };
}

export function caseNoteToDb(note: CaseNote): CaseNoteRow {
  return {
    id: note.id,
    case_id: note.caseId,
    author_name: note.authorName,
    author_role: note.authorRole,
    author_id: toNullableString(note.authorId),
    author_user_id: toNullableString(note.authorUserId),
    is_private: toBoolean(note.isPrivate, false),
    content: note.content,
    category: note.category ?? null,
    timestamp: toNumber(note.timestamp, Date.now()),
    created_at: note.createdAt,
  };
}
