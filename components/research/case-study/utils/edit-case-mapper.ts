import type {
  AssistanceReason,
  BeneficiaryCase,
  HouseholdMember,
  HousingCondition,
  MockAttachment,
  PriorityLevel,
  UnifiedMobileSurveyData,
  WorkCapacity,
} from '@/types';
import { SURVEY_TERM_LABELS } from '@/lib/survey-constants';
import { computeSurveyMedicalAndGap } from './validation';
import { extractSurveyReportAttachments } from './report-attachments-mapper';
import { buildSyncedMemberProfiles } from './edit-case-members-sync';

function mapRatingToPriority(rating?: number | null): PriorityLevel {
  if (!rating) return 'medium';
  if (rating >= 5) return 'critical';
  if (rating === 4) return 'high';
  if (rating === 3) return 'medium';
  return 'low';
}

export function buildCaseUpdatesFromEditSurvey(params: {
  existingCase: BeneficiaryCase;
  survey: UnifiedMobileSurveyData;
  editMeta: {
    secondaryName: string;
    governorate: string;
    district: string;
    status: BeneficiaryCase['status'];
    payoutMethod: NonNullable<BeneficiaryCase['payoutMethod']>;
    walletNumber: string;
  };
  fullAudioUrl: string | null;
  fullAudioDuration: number;
}): Partial<BeneficiaryCase> {
  const { existingCase, survey, editMeta, fullAudioUrl, fullAudioDuration } = params;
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
  const housingCondition: HousingCondition =
    section5.housingType === 'ملك'
      ? 'owned'
      : section5.housingType === 'إيجار قديم' || section5.housingType === 'استضافة مجانية'
        ? 'rent_stable'
        : section5.housingType === 'لا يوجد'
          ? 'dilapidated_urgent'
          : 'rent_unstable';

  const workCapacity: WorkCapacity =
    section2.workAbility === 'قادر ويعمل بشكل دائم'
      ? 'full'
      : section2.workAbility === 'قادر ويعمل بشكل غير منتظم'
        ? 'partial'
        : 'none';

  const hasAnyMinor = memberProfiles.some((m) => m.isMinor || m.age < 18);
  const sickMembers = memberProfiles.filter((m) => m.medical.hasDisease);
  const { attachments } = extractSurveyReportAttachments(
    survey,
    hasAnyMinor,
    sickMembers.length > 0
  );

  const mergedAttachments: MockAttachment[] = [...(existingCase.attachments || [])];
  attachments.uploadedFiles?.forEach((f) => {
    if (!mergedAttachments.some((m) => m.fileName === f.fileName)) {
      mergedAttachments.push({
        id: f.id,
        title: f.title,
        category:
          f.category === 'national_id'
            ? 'national_id'
            : f.category === 'medical_report'
              ? 'medical_report'
              : f.category === 'income_proof'
                ? 'income_proof'
                : 'family_records',
        fileName: f.fileName,
        fileSize: '1.2 MB',
        uploadDate: section1.visitDate || existingCase.lastVisitDate,
      });
    }
  });

  const proposedAmount =
    section6.requestedAidKind === 'مادية'
      ? Number(section6.proposedFinancialAmount) || 0
      : Number(section6.estimatedInKindValue) || 0;

  return {
    primaryName: section2.fullName.trim(),
    secondaryName: editMeta.secondaryName.trim() || undefined,
    fullName: section2.fullName.trim(),
    nationalId: section2.nationalId.trim(),
    phone: section2.phone.trim(),
    payoutMethod: editMeta.payoutMethod,
    walletNumber:
      editMeta.payoutMethod === 'e_wallet' ? editMeta.walletNumber.trim() : undefined,
    governorate: editMeta.governorate || existingCase.governorate,
    district: editMeta.district.trim() || existingCase.district,
    address: section5.detailedAddress.trim() || existingCase.address,
    assignedResearcher: section1.caseManagerName.trim() || existingCase.assignedResearcher,
    status: editMeta.status,
    priority: mapRatingToPriority(section6.priorityRating),
    lastVisitDate: section1.visitDate || existingCase.lastVisitDate,
    referralSource: section1.referralMethod.trim() || existingCase.referralSource,
    gpsLocation: section5.gpsLocation
      ? {
          latitude: section5.gpsLocation.lat,
          longitude: section5.gpsLocation.lng,
          mapsUrl: `https://www.google.com/maps?q=${section5.gpsLocation.lat},${section5.gpsLocation.lng}`,
        }
      : existingCase.gpsLocation,
    caseSummary: section6.caseSummaryDescription.trim() || existingCase.caseSummary,
    recommendedAssistanceType:
      section6.requestedAidKind === 'مادية'
        ? `مساعدة مادية (${SURVEY_TERM_LABELS.payoutSchedule}: ${section6.financialAidFrequency || 'بشكل دوري'})`
        : 'مساعدة عينية',
    recommendedMonthlyAmount: proposedAmount || undefined,
    researcherJustification:
      section6.needDescription.trim() || section6.additionalNotes.trim() || undefined,
    assistanceReasons: section1.needReasons as AssistanceReason[],
    members: memberProfiles,
    householdMembers,
    financials: {
      ...existingCase.financials,
      directIncome: basicIncome,
      indirectIncome: additionalIncome,
      basicExpenses: rentAmount + debtsAmount,
      medicalExpenses: totalMedicalCosts,
      netFinancialGap,
      estimatedAssistanceNeed: proposedAmount || netFinancialGap || 1500,
    },
    vulnerability: {
      ...existingCase.vulnerability,
      hasChronicIllness: section1.needReasons.includes('أمراض') || sickMembers.length > 0,
      chronicIllnessDetails:
        sickMembers
          .map((m) => `${m.fullName}: ${m.medical.diseases.join('، ')}`)
          .join(' | ') || undefined,
      isOrphanHousehold:
        section1.needReasons.includes('أيتام') || section2.maritalStatus === 'أرمل/ة',
      dependentsCount: Math.max(0, memberProfiles.length - 1),
      housingCondition,
      workCapacity,
      incompleteDocuments:
        !attachments.nationalIdsAdults ||
        !attachments.birthCertificatesMinors ||
        !attachments.recentMedicalProof,
    },
    housingAndFinance: {
      detailedAddress: section5.detailedAddress.trim(),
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
      hasExpatMember: Boolean(section5.hasExpatMember),
      monthlyDebtsAndInstallments: debtsAmount,
      debtsDescription: section5.debtsDescription.trim(),
      assets: section5.ownedAssets,
      assetsDescription: section5.assetsDescription.trim(),
    },
    civilDocs: {
      deathCertificate:
        section1.needReasons.includes('أيتام') || section2.maritalStatus === 'أرمل/ة'
          ? section1.deathOrDivorceCertificateFile || section2.deathOrDivorceCertificateFile
          : existingCase.civilDocs?.deathCertificate,
      divorceCertificate:
        section2.maritalStatus === 'مطلق/ة'
          ? section1.deathOrDivorceCertificateFile || section2.deathOrDivorceCertificateFile
          : existingCase.civilDocs?.divorceCertificate,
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
      suggestedPriorityLevel: section6.priorityRating ?? 3,
      priorityLevel: section6.priorityRating ?? 3,
      skippedQuestions: [],
    },
    voiceNoteUrl: fullAudioUrl || existingCase.voiceNoteUrl,
    voiceNoteDuration: fullAudioDuration || existingCase.voiceNoteDuration,
    attachments: mergedAttachments,
    documentsChecklist: {
      nationalIdsAdults: attachments.nationalIdsAdults,
      birthCertificatesMinors: attachments.birthCertificatesMinors,
      insurancePrintOut: true,
      recentMedicalProof: attachments.recentMedicalProof,
      deathOrDivorceCertificates: attachments.deathOrDivorceCertificates,
    },
    surveyAnswers: {
      schemaVersion: 2,
      submittedAt: new Date().toISOString(),
      visitDate: section1.visitDate,
      mobileSurvey: survey,
    },
  };
}
