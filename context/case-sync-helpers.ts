import type {
  AssistanceReason,
  BeneficiaryCase,
  HouseholdMember,
  HousingCondition,
  ScoringRulesConfig,
  SurveyAssetCategory,
  UnifiedMobileSurveyData,
  WorkCapacity,
} from '@/types';
import { SURVEY_TERM_LABELS } from '@/lib/survey-constants';
import { computeSurveyMedicalAndGap } from '@/components/research/case-study/utils/validation';
import { extractSurveyReportAttachments } from '@/components/research/case-study/utils/report-attachments-mapper';
import { buildSyncedMemberProfiles } from '@/components/research/case-study/utils/edit-case-members-sync';
import {
  calculateCaseAssessment,
  calculateSuggestedPriority,
  DEFAULT_SCORING_CONFIG,
  derivePriorityLevel,
  mapNumericPriorityToLegacy,
} from '@/services/scoring-engine';

function mapSurveyHousingCondition(housingType: string): HousingCondition {
  if (housingType === 'ملك') return 'owned';
  if (housingType === 'إيجار قديم' || housingType === 'استضافة مجانية') return 'rent_stable';
  if (housingType === 'لا يوجد') return 'dilapidated_urgent';
  return 'rent_unstable';
}

function mapSurveyWorkCapacity(workAbility: string): WorkCapacity {
  if (workAbility === 'قادر ويعمل بشكل دائم') return 'full';
  if (workAbility === 'قادر ويعمل بشكل غير منتظم') return 'partial';
  return 'none';
}

/**
 * مزامنة الحقول المسطحة والمتداخلة في ملف الحالة من كائن الاستمارة الموحدة (Single Source of Truth)
 * يضمن تطابق البيانات بين مسار البحث الميداني ومسار تعديل الحالة وتطبيق حسابات العجز والأولوية.
 */
export function syncCaseFromMobileSurvey(
  baseCase: BeneficiaryCase,
  survey: UnifiedMobileSurveyData
): BeneficiaryCase {
  const { section1, section2, section5, section6 } = survey;
  const { totalMedicalCosts, netFinancialGap } = computeSurveyMedicalAndGap(survey);

  const memberProfiles = buildSyncedMemberProfiles(survey);
  const householdMembers: HouseholdMember[] = memberProfiles.map((m) => ({
    id: m.id,
    name: m.fullName,
    relation: m.relation,
    age: m.age,
    educationLevel: String(m.educationLevel || 'غير محدد'),
    healthStatus: m.medical.hasDisease
      ? `${m.medical.diseases.join('، ') || 'مرض مزمن'}${m.medical.description ? ` — ${m.medical.description}` : ''}`
      : 'سليم',
    workStatus: m.currentJob || String(m.workAbility || 'لا يعمل'),
    maritalStatus: m.maritalStatus ? String(m.maritalStatus) : undefined,
    workCapacity: m.workAbility ? String(m.workAbility) : undefined,
  }));

  const isRent =
    section5.housingType === 'إيجار قديم' || section5.housingType === 'إيجار جديد';
  const rentAmount = isRent ? Number(section5.monthlyRentAmount) || 0 : 0;
  const debtsAmount = Number(section5.monthlyDebtsAmount) || 0;
  const basicIncome = Number(section5.basicMonthlyIncome) || 0;
  const additionalIncome = Number(section5.additionalMonthlyIncome) || 0;

  const hasAnyMinor = memberProfiles.some((m) => m.isMinor || m.age < 18);
  const sickMembers = memberProfiles.filter((m) => m.medical.hasDisease);
  const { attachments } = extractSurveyReportAttachments(
    survey,
    hasAnyMinor,
    sickMembers.length > 0
  );

  const proposedAmount =
    section6.requestedAidKind === 'مادية'
      ? Number(section6.proposedFinancialAmount) || 0
      : Number(section6.estimatedInKindValue) || 0;

  const assistanceReasons =
    section1.needReasons.length > 0
      ? (section1.needReasons as AssistanceReason[])
      : baseCase.assistanceReasons || [];

  const housingAndFinance = {
    detailedAddress: section5.detailedAddress.trim() || baseCase.address,
    location: section5.gpsLocation ?? null,
    housingStatus: section5.housingType,
    monthlyRent: rentAmount,
    housingDescription: section5.housingDescription.trim(),
    baseMonthlyIncome: basicIncome,
    additionalMonthlyIncome: additionalIncome,
    incomeSourcesDescription:
      [section5.basicIncomeDescription?.trim(), section5.additionalIncomeDescription?.trim()]
        .filter(Boolean)
        .join(' + ') || section5.incomeSourcesDescription.trim(),
    hasExpatMember: section5.hasExpatMember ?? undefined,
    monthlyDebtsAndInstallments: debtsAmount,
    debtsDescription: section5.debtsDescription.trim(),
    assets: [...section5.ownedAssets] as SurveyAssetCategory[],
    assetsDescription: section5.assetsDescription.trim(),
  };

  const financials = {
    ...baseCase.financials,
    directIncome: basicIncome,
    indirectIncome: additionalIncome,
    basicExpenses: rentAmount + debtsAmount,
    medicalExpenses: totalMedicalCosts,
    netFinancialGap,
    estimatedAssistanceNeed: proposedAmount || netFinancialGap || 1500,
  };

  const vulnerability = {
    ...baseCase.vulnerability,
    hasChronicIllness: assistanceReasons.includes('أمراض') || sickMembers.length > 0,
    chronicIllnessDetails:
      sickMembers.map((m) => `${m.fullName}: ${m.medical.diseases.join('، ')}`).join(' | ') ||
      undefined,
    isOrphanHousehold:
      assistanceReasons.includes('أيتام') || section2.maritalStatus === 'أرمل/ة',
    dependentsCount: Math.max(0, memberProfiles.length - 1),
    housingCondition: mapSurveyHousingCondition(section5.housingType),
    workCapacity: mapSurveyWorkCapacity(section2.workAbility),
    incompleteDocuments:
      !attachments.nationalIdsAdults ||
      !attachments.birthCertificatesMinors ||
      !attachments.recentMedicalProof,
  };

  const suggestedPriorityLevel = calculateSuggestedPriority({
    ...baseCase,
    assistanceReasons,
    members: memberProfiles,
    householdMembers,
    housingAndFinance,
    financials,
    vulnerability,
  });

  const priorityRating = section6.priorityRating ?? baseCase.assessment?.priorityLevel ?? suggestedPriorityLevel;
  const resolvedName = section2.fullName.trim() || baseCase.primaryName || baseCase.fullName;

  return {
    ...baseCase,
    primaryName: resolvedName,
    fullName: resolvedName,
    nationalId: section2.nationalId.trim() || baseCase.nationalId,
    phone: section2.phone.trim() || baseCase.phone,
    address: section5.detailedAddress.trim() || baseCase.address,
    assignedResearcher: section1.caseManagerName.trim() || baseCase.assignedResearcher,
    lastVisitDate: section1.visitDate || baseCase.lastVisitDate,
    referralSource: section1.referralMethod.trim() || baseCase.referralSource,
    gpsLocation: section5.gpsLocation
      ? {
          latitude: section5.gpsLocation.lat,
          longitude: section5.gpsLocation.lng,
          mapsUrl: `https://www.google.com/maps?q=${section5.gpsLocation.lat},${section5.gpsLocation.lng}`,
        }
      : baseCase.gpsLocation,
    caseSummary: section6.caseSummaryDescription.trim() || baseCase.caseSummary,
    recommendedAssistanceType:
      section6.requestedAidKind === 'مادية'
        ? `مساعدة مادية (${SURVEY_TERM_LABELS.payoutSchedule}: ${section6.financialAidFrequency || 'بشكل دوري'})`
        : section6.requestedAidKind === 'عينية'
          ? 'مساعدة عينية'
          : baseCase.recommendedAssistanceType,
    recommendedMonthlyAmount: proposedAmount || baseCase.recommendedMonthlyAmount,
    researcherJustification:
      section6.needDescription.trim() || section6.additionalNotes.trim() || baseCase.researcherJustification,
    priority: mapNumericPriorityToLegacy(priorityRating),
    assistanceReasons,
    members: memberProfiles,
    householdMembers,
    financials,
    vulnerability,
    housingAndFinance: {
      ...housingAndFinance,
      assets: [...housingAndFinance.assets],
    },
    civilDocs: {
      deathCertificate:
        assistanceReasons.includes('أيتام') || section2.maritalStatus === 'أرمل/ة'
          ? section1.deathOrDivorceCertificateFile || section2.deathOrDivorceCertificateFile
          : baseCase.civilDocs?.deathCertificate,
      divorceCertificate:
        section2.maritalStatus === 'مطلق/ة'
          ? section1.deathOrDivorceCertificateFile || section2.deathOrDivorceCertificateFile
          : baseCase.civilDocs?.divorceCertificate,
    },
    assessment: {
      assistanceType: section6.requestedAidKind,
      cashFrequency:
        section6.requestedAidKind === 'مادية'
          ? section6.financialAidFrequency || 'بشكل دوري'
          : undefined,
      estimatedAmount: proposedAmount,
      needDescription: section6.needDescription.trim(),
      caseSummary: section6.caseSummaryDescription.trim(),
      suggestedPriorityLevel,
      priorityLevel: priorityRating,
      skippedQuestions: baseCase.assessment?.skippedQuestions || [],
    },
    documentsChecklist: {
      nationalIdsAdults: attachments.nationalIdsAdults,
      birthCertificatesMinors: attachments.birthCertificatesMinors,
      insurancePrintOut: baseCase.documentsChecklist?.insurancePrintOut ?? true,
      recentMedicalProof: attachments.recentMedicalProof,
      deathOrDivorceCertificates: attachments.deathOrDivorceCertificates,
    },
  };
}

/**
 * إعادة حساب درجة الأولوية وعوامل التقييم عند حفظ البحث أو تعديله
 */
export function recalculateCaseAssessmentScores(
  caseItem: BeneficiaryCase,
  scoringConfig: ScoringRulesConfig = DEFAULT_SCORING_CONFIG
): BeneficiaryCase {
  const assessmentFactors = calculateCaseAssessment(caseItem, scoringConfig);
  const suggestedPriorityLevel = calculateSuggestedPriority(caseItem);
  const explicitRating = caseItem.assessment?.priorityLevel;
  const effectivePriority = explicitRating
    ? mapNumericPriorityToLegacy(explicitRating)
    : derivePriorityLevel(assessmentFactors.totalScore);

  return {
    ...caseItem,
    priorityScore: assessmentFactors.totalScore,
    priority: effectivePriority,
    assessment: caseItem.assessment
      ? {
          ...caseItem.assessment,
          suggestedPriorityLevel,
        }
      : undefined,
    assessmentFactors,
  };
}
