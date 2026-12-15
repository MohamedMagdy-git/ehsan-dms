import type {
  BeneficiaryCase,
  CaseStatus as AppCaseStatus,
  HousingCondition,
  MemberMedicalAttachments,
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
  HealthCoverage,
  HousingType,
  MaritalStatus,
  PriorityLevel,
  WorkCapacityChild,
  WorkCapacityHead,
  WorkCapacityOther,
} from '@/types/field-case';
import { getResolvedMobileSurvey } from '@/lib/survey-completeness/members-and-docs';
import {
  computeUnifiedSurveyProgressFromBeneficiaryCase,
  mapSurveyAssetsToField,
  mapSurveyChildEduToField,
  mapSurveyChildWorkToField,
  mapSurveyCoverageToField,
  mapSurveyDiseasesToField,
  mapSurveyEducationToField,
  mapSurveyHeadWorkToField,
  mapSurveyHousingToField,
  mapSurveyMaritalToField,
  mapSurveyOtherWorkToField,
  mapSurveyRelationToField,
} from '@/lib/unified-survey-progress';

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
  const fromSurvey = mapSurveyHousingToField(surveyType);
  if (fromSurvey) return fromSurvey;
  if (cond === 'owned') return HousingType.Owned;
  if (cond === 'rent_stable') return HousingType.OldRent;
  if (cond === 'dilapidated_urgent') return HousingType.Informal;
  return HousingType.NewRent;
}

function collectMedicalDocNames(
  attachments?: MemberMedicalAttachments,
  fallback?: string
): string[] | undefined {
  const list = [
    attachments?.recentMedicalReport || fallback,
    attachments?.treatmentPrescription,
    attachments?.labTestsAndRays,
  ].filter((x): x is string => Boolean(x && x.trim()));
  return list.length > 0 ? list : undefined;
}

export function beneficiaryCaseToFieldCase(
  bc: BeneficiaryCase,
  fallbackResearcherId = 'res-01'
): Case {
  const ms = getResolvedMobileSurvey(bc);
  const status = mapAppStatusToFieldStatus(bc.status, bc.isVisitOverdue);
  const priority = mapAppPriorityToLevel(bc.priority, ms.section6.priorityRating);
  const isCleanDraft = Boolean(bc.surveyAnswers?.isDraftCleanSlate || bc.status === 'draft');

  const reasonsRaw = ms.section1.needReasons?.length
    ? ms.section1.needReasons
    : bc.vulnerability.isOrphanHousehold
      ? [AidReason.Orphans, AidReason.Poor]
      : bc.vulnerability.hasChronicIllness
        ? [AidReason.Disease, AidReason.Poor]
        : [AidReason.Poor];

  const mappedChildren = ms.section3.hasChildren
    ? ms.section3.children.map((ch) => {
        const edu = mapSurveyChildEduToField(ch.educationStatus) || ChildEducationStatus.InSchool;
        const work = mapSurveyChildWorkToField(ch.workStatus, edu) || WorkCapacityChild.Student;
        const doc =
          ch.identityDocs.nationalIdFront ||
          ch.identityDocs.nationalIdBack ||
          ch.identityDocs.birthCertificate;
        return {
          id: ch.id,
          name: ch.name,
          nationalId: ch.nationalId,
          age: ch.age ?? undefined,
          educationStatus: edu,
          workStatus: work,
          illness: {
            hasIllness: Boolean(ch.medical.hasIllness),
            diseaseTypes: mapSurveyDiseasesToField(ch.medical.diseases),
            description: ch.medical.conditionDescription,
            monthlyTreatmentCost: ch.medical.monthlyTreatmentCost,
            coverage: (mapSurveyCoverageToField(ch.medical.healthCoverage) || undefined) as
              | HealthCoverage
              | undefined,
            medicalDocuments: collectMedicalDocNames(ch.medical.attachments),
          },
          documents: doc ? { nationalIdOrCert: doc } : undefined,
        };
      })
    : [];

  const mappedOthers = ms.section4.hasOtherRelatives
    ? ms.section4.relatives.map((rel) => {
        const doc =
          rel.identityDocs.nationalIdFront ||
          rel.identityDocs.nationalIdBack ||
          rel.identityDocs.birthCertificate;
        return {
          id: rel.id,
          name: rel.fullNameQuad,
          relation: mapSurveyRelationToField(rel.relationToBreadwinner) || FamilyRelation.Other,
          nationalId: rel.nationalId,
          age: rel.age ?? undefined,
          maritalStatus: mapSurveyMaritalToField(rel.maritalStatus) || MaritalStatus.Married,
          education: rel.educationLevel || EducationLevel.Primary,
          workCapacity: mapSurveyOtherWorkToField(rel.workAbility) || WorkCapacityOther.Unable,
          illness: {
            hasIllness: Boolean(rel.medical.hasIllness),
            diseaseTypes: mapSurveyDiseasesToField(rel.medical.diseases),
            description: rel.medical.conditionDescription,
            monthlyTreatmentCost: rel.medical.monthlyTreatmentCost,
            coverage: (mapSurveyCoverageToField(rel.medical.healthCoverage) || undefined) as
              | HealthCoverage
              | undefined,
            medicalDocuments: collectMedicalDocNames(rel.medical.attachments),
          },
          documents: doc ? { nationalIdOrCert: doc } : undefined,
        };
      })
    : [];

  const totalMembers = Math.max(
    1,
    1 + mappedChildren.length + mappedOthers.length,
    bc.householdMembers.length
  );

  const unifiedProgress = computeUnifiedSurveyProgressFromBeneficiaryCase(bc, {
    includeLocalDraft: true,
  });

  const headIdFallback = !isCleanDraft
    ? bc.attachments?.find((a) => a.category === 'national_id')?.fileName
    : undefined;
  const headMedFallback = !isCleanDraft
    ? bc.attachments?.find((a) => a.category === 'medical_report')?.fileName
    : undefined;
  const mappedAssets = mapSurveyAssetsToField(ms.section5.ownedAssets);

  return {
    id: bc.id,
    caseNo: bc.code,
    status,
    completionScore: unifiedProgress.percentage,
    financialGap: bc.financials.netFinancialGap,
    returnNote: bc.adminRevisionNote,
    area: bc.district || bc.governorate || bc.address,
    totalMembers,
    referralSource: ms.section1.referralMethod || bc.referralSource,
    assignedVolunteerId: bc.researcherId || fallbackResearcherId,
    createdBy: bc.createdBy ?? (status === CaseStatus.Draft ? 'admin' : 'researcher'),
    isUnreadAssignment:
      status === CaseStatus.NeedsCompletion ||
      (status === CaseStatus.Draft && bc.createdBy === 'admin'),
    createdAt: bc.registrationDate,
    lastUpdatedAt: bc.lastVisitDate || bc.lastAssessmentDate || bc.registrationDate,
    form: {
      head: {
        fullName: ms.section2.fullName || bc.fullName || bc.primaryName,
        nationalId: ms.section2.nationalId || bc.nationalId || '',
        phone: ms.section2.phone || bc.phone || '',
        maritalStatus: mapSurveyMaritalToField(ms.section2.maritalStatus) || MaritalStatus.Married,
        education: mapSurveyEducationToField(ms.section2.educationLevel) || EducationLevel.Primary,
        workCapacity:
          mapSurveyHeadWorkToField(ms.section2.workAbility) ||
          (bc.vulnerability.workCapacity === 'none'
            ? WorkCapacityHead.UnableIllness
            : bc.vulnerability.workCapacity === 'full'
              ? WorkCapacityHead.AbleAndWorking
              : WorkCapacityHead.AbleNotWorking),
        currentJob: ms.section2.currentJob || '',
        illness: {
          hasIllness: Boolean(ms.section2.medical.hasIllness ?? bc.vulnerability.hasChronicIllness),
          diseaseTypes: mapSurveyDiseasesToField(ms.section2.medical.diseases),
          description:
            ms.section2.medical.conditionDescription || bc.vulnerability.chronicIllnessDetails,
          monthlyTreatmentCost:
            ms.section2.medical.monthlyTreatmentCost || bc.financials.medicalExpenses,
          coverage: (mapSurveyCoverageToField(ms.section2.medical.healthCoverage) || undefined) as
            | HealthCoverage
            | undefined,
          medicalDocuments: collectMedicalDocNames(ms.section2.medical.attachments, headMedFallback),
        },
        documents: {
          nationalIdFront: ms.section2.identityDocs.nationalIdFront || headIdFallback,
          nationalIdBack: ms.section2.identityDocs.nationalIdBack,
          birthCertificate: ms.section2.identityDocs.birthCertificate,
          civilDocument:
            ms.section1.deathOrDivorceCertificateFile || ms.section2.deathOrDivorceCertificateFile,
        },
      },
      children: mappedChildren,
      otherMembers: mappedOthers,
      housing: {
        address: ms.section5.detailedAddress || bc.address || '',
        gpsCoordinates: bc.gpsLocation
          ? { lat: bc.gpsLocation.latitude, lng: bc.gpsLocation.longitude }
          : ms.section5.gpsLocation
            ? { lat: ms.section5.gpsLocation.lat, lng: ms.section5.gpsLocation.lng }
            : undefined,
        housingType: mapHousingConditionToField(
          bc.vulnerability.housingCondition,
          ms.section5.housingType
        ),
        monthlyRent: ms.section5.monthlyRentAmount ?? 0,
        housingDesc: ms.section5.housingDescription || '',
        monthlyIncome: ms.section5.basicMonthlyIncome ?? bc.financials.directIncome,
        extraIncome: ms.section5.additionalMonthlyIncome ?? bc.financials.indirectIncome,
        incomeDesc: ms.section5.incomeSourcesDescription || '',
        hasExpat: Boolean(ms.section5.hasExpatMember),
        expatDetails:
          ms.section5.expatMembers.length > 0
            ? ms.section5.expatMembers.map((e) => ({
                personName: e.memberName,
                details: e.expatSituationDescription,
              }))
            : undefined,
        monthlyDebts: ms.section5.monthlyDebtsAmount ?? 0,
        debtsDesc: ms.section5.debtsDescription || '',
        assets: mappedAssets.length > 0 ? mappedAssets : [AssetType.None],
        assetsDesc: ms.section5.assetsDescription || '',
      },
      assessment: {
        reasons: reasonsRaw as AidReason[],
        aidType: ms.section6.requestedAidKind === 'عينية' ? AidType.InKind : AidType.Financial,
        aidFrequency:
          ms.section6.financialAidFrequency === 'مرة واحدة'
            ? AidFrequency.OneTime
            : AidFrequency.Monthly,
        requestedAmount:
          ms.section6.proposedFinancialAmount ??
          bc.recommendedMonthlyAmount ??
          bc.financials.estimatedAssistanceNeed,
        aidDesc: ms.section6.needDescription || bc.researcherRecommendation || '',
        summary: ms.section6.caseSummaryDescription || bc.caseSummary || '',
        priority,
      },
    },
  };
}
