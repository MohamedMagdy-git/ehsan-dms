import type {
  BeneficiaryCase,
  CaseStatus as AppCaseStatus,
  HousingCondition,
  PriorityLevel as AppPriorityLevel,
} from '@/types';
import {
  AidFrequency,
  AidReason,
  AidType,
  AssetType,
  Case,
  CaseStatus,
  ChildEducationStatus,
  EducationLevel,
  FamilyRelation,
  HousingType,
  MaritalStatus,
  PriorityLevel,
  WorkCapacityChild,
  WorkCapacityHead,
  WorkCapacityOther,
} from '@/types/field-case';

export { buildCaseStudyReportFromAnswers } from './report-builder';

function mapAppStatusToFieldStatus(status: AppCaseStatus, isOverdue: boolean): CaseStatus {
  if (status === 'deleted') return CaseStatus.Deleted;
  if (status === 'draft') return CaseStatus.Draft;
  if (status === 'pending_review') return CaseStatus.UnderReview;
  if (status === 'needs_revision') return CaseStatus.NeedsCompletion;
  if (status === 'needs_update' || isOverdue) return CaseStatus.UpdateRequired;
  return CaseStatus.Approved;
}

function mapAppPriorityToLevel(priority: AppPriorityLevel, rating?: number | null): PriorityLevel {
  if (typeof rating === 'number' && rating >= 1 && rating <= 5) {
    return rating as PriorityLevel;
  }
  switch (priority) {
    case 'critical':
      return 5;
    case 'high':
      return 4;
    case 'medium':
      return 3;
    default:
      return 2;
  }
}

function mapHousingConditionToField(cond?: HousingCondition, surveyType?: string): HousingType {
  if (surveyType === 'ملك') return HousingType.Owned;
  if (surveyType === 'إيجار قديم') return HousingType.OldRent;
  if (surveyType === 'إيجار جديد') return HousingType.NewRent;
  if (surveyType === 'استضافة مجانية') return HousingType.Shared;
  if (surveyType === 'لا يوجد') return HousingType.Homeless;
  if (cond === 'owned') return HousingType.Owned;
  if (cond === 'rent_stable') return HousingType.OldRent;
  if (cond === 'dilapidated_urgent') return HousingType.Informal;
  return HousingType.NewRent;
}

export function beneficiaryCaseToFieldCase(
  bc: BeneficiaryCase,
  fallbackResearcherId = 'res-01'
): Case {
  const ms = bc.surveyAnswers?.mobileSurvey;
  const status = mapAppStatusToFieldStatus(bc.status, bc.isVisitOverdue);
  const priority = mapAppPriorityToLevel(bc.priority, ms?.section6.priorityRating);

  const reasonsRaw = ms?.section1.needReasons?.length
    ? ms.section1.needReasons
    : bc.vulnerability.isOrphanHousehold
      ? [AidReason.Orphans, AidReason.Poor]
      : bc.vulnerability.hasChronicIllness
        ? [AidReason.Disease, AidReason.Poor]
        : [AidReason.Poor];

  const mappedChildren =
    ms?.section3.children.map((ch) => ({
      id: ch.id,
      name: ch.name,
      nationalId: ch.nationalId,
      age: ch.age ?? undefined,
      educationStatus: ChildEducationStatus.InSchool,
      workStatus: WorkCapacityChild.Student,
      illness: {
        hasIllness: Boolean(ch.medical.hasIllness),
        description: ch.medical.conditionDescription,
        monthlyTreatmentCost: ch.medical.monthlyTreatmentCost,
      },
      documents: {
        nationalIdOrCert: ch.identityDocs.nationalIdFront || ch.identityDocs.birthCertificate,
      },
    })) ??
    bc.householdMembers
      .filter((m) => m.relation.includes('ابن') || m.relation.includes('ابنة'))
      .map((m) => ({
        id: m.id,
        name: m.name,
        age: m.age,
        educationStatus: ChildEducationStatus.InSchool,
        workStatus: WorkCapacityChild.Student,
        illness: { hasIllness: Boolean(m.healthStatus && m.healthStatus !== 'سليم') },
      }));

  const mappedOthers =
    ms?.section4.relatives.map((rel) => ({
      id: rel.id,
      name: rel.fullNameQuad,
      relation: FamilyRelation.Other,
      nationalId: rel.nationalId,
      age: rel.age ?? undefined,
      maritalStatus: MaritalStatus.Married,
      education: rel.educationLevel || EducationLevel.Primary,
      workCapacity: WorkCapacityOther.Unable,
      illness: {
        hasIllness: Boolean(rel.medical.hasIllness),
        description: rel.medical.conditionDescription,
        monthlyTreatmentCost: rel.medical.monthlyTreatmentCost,
      },
    })) ?? [];

  const totalMembers = Math.max(
    1,
    1 + mappedChildren.length + mappedOthers.length,
    bc.householdMembers.length
  );

  const completionScore =
    bc.surveyCompleteness?.completenessPercentage ??
    (status === CaseStatus.Approved
      ? 100
      : status === CaseStatus.UnderReview
        ? 92
        : status === CaseStatus.NeedsCompletion
          ? 70
          : 40);

  return {
    id: bc.id,
    caseNo: bc.code,
    status,
    completionScore,
    financialGap: bc.financials.netFinancialGap,
    returnNote: bc.adminRevisionNote,
    area: bc.district || bc.governorate || bc.address,
    totalMembers,
    referralSource: bc.referralSource || ms?.section1.referralMethod,
    assignedVolunteerId: bc.researcherId || fallbackResearcherId,
    createdBy: bc.createdBy ?? (status === CaseStatus.Draft ? 'admin' : 'researcher'),
    isUnreadAssignment:
      status === CaseStatus.NeedsCompletion ||
      (status === CaseStatus.Draft && bc.createdBy === 'admin'),
    createdAt: bc.registrationDate,
    lastUpdatedAt: bc.lastVisitDate || bc.lastAssessmentDate || bc.registrationDate,
    form: {
      head: {
        fullName: bc.fullName || bc.primaryName,
        nationalId: bc.nationalId || ms?.section2.nationalId || '',
        phone: bc.phone || ms?.section2.phone || '',
        maritalStatus: (ms?.section2.maritalStatus as MaritalStatus) || MaritalStatus.Married,
        education: (ms?.section2.educationLevel as EducationLevel) || EducationLevel.Primary,
        workCapacity:
          bc.vulnerability.workCapacity === 'none'
            ? WorkCapacityHead.UnableIllness
            : bc.vulnerability.workCapacity === 'full'
              ? WorkCapacityHead.AbleAndWorking
              : WorkCapacityHead.AbleNotWorking,
        currentJob: ms?.section2.currentJob || '',
        illness: {
          hasIllness: bc.vulnerability.hasChronicIllness,
          description: bc.vulnerability.chronicIllnessDetails,
          monthlyTreatmentCost: bc.financials.medicalExpenses,
        },
        documents: {
          nationalIdFront: ms?.section2.identityDocs.nationalIdFront,
          nationalIdBack: ms?.section2.identityDocs.nationalIdBack,
          birthCertificate: ms?.section2.identityDocs.birthCertificate,
          civilDocument: ms?.section1.deathOrDivorceCertificateFile,
        },
      },
      children: mappedChildren,
      otherMembers: mappedOthers,
      housing: {
        address: bc.address || ms?.section5.detailedAddress || '',
        gpsCoordinates: bc.gpsLocation
          ? { lat: bc.gpsLocation.latitude, lng: bc.gpsLocation.longitude }
          : ms?.section5.gpsLocation
            ? { lat: ms.section5.gpsLocation.lat, lng: ms.section5.gpsLocation.lng }
            : undefined,
        housingType: mapHousingConditionToField(
          bc.vulnerability.housingCondition,
          ms?.section5.housingType
        ),
        monthlyRent: ms?.section5.monthlyRentAmount ?? 0,
        housingDesc: ms?.section5.housingDescription || '',
        monthlyIncome: bc.financials.directIncome,
        extraIncome: bc.financials.indirectIncome,
        incomeDesc: ms?.section5.incomeSourcesDescription || '',
        hasExpat: Boolean(ms?.section5.hasExpatMember),
        monthlyDebts: ms?.section5.monthlyDebtsAmount ?? 0,
        debtsDesc: ms?.section5.debtsDescription || '',
        assets: [AssetType.None],
      },
      assessment: {
        reasons: reasonsRaw as AidReason[],
        aidType: ms?.section6.requestedAidKind === 'عينية' ? AidType.InKind : AidType.Financial,
        aidFrequency:
          ms?.section6.financialAidFrequency === 'مرة واحدة'
            ? AidFrequency.OneTime
            : AidFrequency.Monthly,
        requestedAmount: bc.recommendedMonthlyAmount ?? bc.financials.estimatedAssistanceNeed,
        aidDesc: ms?.section6.needDescription || bc.researcherRecommendation || '',
        summary: bc.caseSummary || ms?.section6.caseSummaryDescription || '',
        priority,
      },
    },
  };
}
