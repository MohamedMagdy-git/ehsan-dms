import type {
  CaseStudyReport,
  PriorityLevel,
  UnifiedMobileSurveyData,
} from '@/types';
import { SURVEY_TERM_LABELS } from '@/lib/survey-constants';
import { computeSurveyFinancialSummary } from './validation';
import { extractSurveyReportAttachments } from './report-attachments-mapper';
import {
  extractSurveyFamilyMembers,
  summarizeSurveyMedicalCosts,
} from './report-members-mapper';

function mapRatingToPriority(rating?: number | null): PriorityLevel {
  if (!rating) return 'medium';
  if (rating >= 5) return 'critical';
  if (rating === 4) return 'high';
  if (rating === 3) return 'medium';
  return 'low';
}

export function buildCaseStudyReportFromMobileSurvey(params: {
  surveyTargetCaseId: string | null;
  mobileSurvey: UnifiedMobileSurveyData;
  fullAudioUrl: string | null;
  fullAudioDuration: number;
  fallbackCaseName?: string;
  completeness?: {
    completenessPercentage: number;
    missingItems: string[];
  };
}): CaseStudyReport {
  const {
    surveyTargetCaseId,
    mobileSurvey,
    fullAudioUrl,
    fullAudioDuration,
    fallbackCaseName,
    completeness,
  } = params;
  const { section1, section2, section5, section6 } = mobileSurvey;
  const nowIso = new Date().toISOString();

  const familyMembers = extractSurveyFamilyMembers(mobileSurvey);
  const { sickSummaries, coverageSummaries, totalMedicalCost } =
    summarizeSurveyMedicalCosts(mobileSurvey);

  const hasAnyMinor = familyMembers.some((m) => (Number(m.age) || 0) < 18);
  const hasAnySickMember = sickSummaries.length > 0;
  const { hasMedicalProofDoc, attachments } = extractSurveyReportAttachments(
    mobileSurvey,
    hasAnyMinor,
    hasAnySickMember
  );

  const isRentHousing =
    section5.housingType === 'إيجار قديم' || section5.housingType === 'إيجار جديد';
  const rentAmount = isRentHousing ? Number(section5.monthlyRentAmount) || 0 : 0;
  const debtsAmount = Number(section5.monthlyDebtsAmount) || 0;
  const basicIncome = Number(section5.basicMonthlyIncome) || 0;
  const additionalIncome = Number(section5.additionalMonthlyIncome) || 0;
  const summary = computeSurveyFinancialSummary(mobileSurvey);
  const netFinancialGap = summary.netFinancialGap;
  const resolvedMedicalCost = summary.totalMedicalCosts || totalMedicalCost;

  const recommendedTypeLabel =
    section6.requestedAidKind === 'مادية'
      ? `مساعدة مادية (${SURVEY_TERM_LABELS.payoutSchedule}: ${section6.financialAidFrequency || 'بشكل دوري'})`
      : section6.requestedAidKind === 'عينية'
        ? 'مساعدة عينية'
        : 'غير محدد';

  const recommendedAmountValue =
    section6.requestedAidKind === 'مادية'
      ? Number(section6.proposedFinancialAmount) || netFinancialGap
      : Number(section6.estimatedInKindValue) || 0;

  const assetsText =
    section5.ownedAssets.includes('لا يوجد') || section5.ownedAssets.length === 0
      ? 'لا يوجد'
      : `${section5.ownedAssets.join('، ')}${section5.assetsDescription ? ` (${section5.assetsDescription})` : ''}`;

  return {
    id: `csr-${Date.now()}`,
    caseId: surveyTargetCaseId || undefined,
    caseName: section2.fullName.trim() || fallbackCaseName?.trim() || 'حالة قيد الاستكمال',
    visitorName:
      section1.visitorName.trim() ||
      section1.caseManagerName.trim() ||
      SURVEY_TERM_LABELS.defaultManagerName,
    visitDate: section1.visitDate,
    contactPhone: section2.phone.trim(),
    address: section5.detailedAddress.trim(),
    referralSource: section1.referralMethod.trim(),
    priorityLevel: mapRatingToPriority(section6.priorityRating),
    housingStatus: `${section5.housingType}${isRentHousing && rentAmount > 0 ? ` (${rentAmount} ج.م/شهرياً)` : ''}${section5.housingDescription ? ` — ${section5.housingDescription}` : ''}`,
    caseSummary: section6.caseSummaryDescription.trim(),
    gpsLocation: section5.gpsLocation
      ? {
          latitude: section5.gpsLocation.lat,
          longitude: section5.gpsLocation.lng,
          accuracy: section5.gpsLocation.accuracy,
          capturedAt: section5.gpsLocation.capturedAt,
          mapsUrl: `https://www.google.com/maps?q=${section5.gpsLocation.lat},${section5.gpsLocation.lng}`,
        }
      : undefined,
    familyMembers,
    basicIncomeSources:
      section5.basicIncomeDescription?.trim() ||
      section5.incomeSourcesDescription.trim() ||
      'دخل أساسي',
    basicIncomeAmount: basicIncome,
    additionalIncomeSources:
      section5.additionalIncomeDescription?.trim() || 'مصادر دخل أخرى',
    additionalIncomeAmount: additionalIncome,
    familyAssets: assetsText,
    monthlyBasicExpenses: rentAmount,
    monthlyDebtsInstallments: debtsAmount,
    debtsAndObligations: section5.debtsDescription.trim() || 'لا توجد ديون مسجلة',
    netFinancialGap,
    financialGapDocumentation: `${SURVEY_TERM_LABELS.monthlyDeficitDocsPrefix} ${netFinancialGap} ج.م`,
    medicalConditionDescription:
      sickSummaries.length > 0 ? sickSummaries.join(' | ') : 'لا توجد أمراض مزمنة مسجلة',
    chronicVerification: hasMedicalProofDoc
      ? 'مرفق تقارير وإثباتات طبية حديثة'
      : hasAnySickMember
        ? 'بانتظار إرفاق التقارير الطبية'
        : 'لا يوجد',
    monthlyMedicalCosts: resolvedMedicalCost,
    stateHealthInsuranceDetails:
      coverageSummaries.length > 0 ? coverageSummaries.join(' · ') : 'غير مؤمن عليه',
    attachments,
    recommendedAssistanceType: recommendedTypeLabel,
    recommendedMonthlyAmount: recommendedAmountValue,
    additionalNotesAndRemarks: [
      section6.needDescription ? `وصف الاحتياج: ${section6.needDescription.trim()}` : '',
      section6.additionalNotes ? `ملاحظات إضافية: ${section6.additionalNotes.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    voiceNoteUrl: fullAudioUrl || undefined,
    voiceNoteDuration: fullAudioDuration || undefined,
    mobileSurvey,
    completenessPercentage: completeness?.completenessPercentage,
    missingItems: completeness?.missingItems,
    status: 'pending_review',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}
