import type {
  BeneficiaryCase,
  NeedReasonCategory,
  PriorityLevel,
  SurveyChildEntry,
  SurveyRelativeEntry,
  UnifiedMobileSurveyData,
} from '@/types';
import { SURVEY_TERM_LABELS } from '@/lib/survey-constants';
import {
  normalizeBreadwinnerEducation,
  normalizeChildEducation,
  normalizeChildWorkStatus,
  normalizeHealthCoverage,
  normalizeHousingType,
  normalizeMaritalStatus,
  normalizeMobileSurvey,
  normalizeNeedReasons,
  normalizePriorityRating,
  normalizeRelativeEducation,
  normalizeRelativeRelation,
  normalizeWorkAbility,
} from '@/lib/survey-normalizers';
import {
  createEmptyIdentityDocs,
  createEmptyMedicalBlock,
  parseEgyptianNationalId,
} from './egyptian-national-id';
import { createDefaultMobileSurvey } from './default-survey';

interface LegacySurveySnapshotFallback {
  visitorName?: string;
  visitDate?: string;
  housingStatus?: string;
  basicIncomeSources?: string;
  monthlyDebtsInstallments?: number;
  debtsAndObligations?: string;
  caseSummary?: string;
  additionalNotesAndRemarks?: string;
  referralSource?: string;
}

function resolveInitialNeedReasons(target: BeneficiaryCase): NeedReasonCategory[] {
  if (Array.isArray(target.assistanceReasons) && target.assistanceReasons.length > 0) {
    return normalizeNeedReasons(target.assistanceReasons);
  }
  const reasons: NeedReasonCategory[] = [];
  if (target.vulnerability?.isOrphanHousehold) reasons.push('أيتام');
  if (target.vulnerability?.hasChronicIllness) reasons.push('أمراض');
  if (reasons.length === 0 || (target.financials?.netFinancialGap || 0) > 0) reasons.push('فقراء');
  return reasons;
}

function hydrateChildrenAndRelatives(
  target: BeneficiaryCase,
  hasAdultIds: boolean,
  hasMinorCerts: boolean
): { children: SurveyChildEntry[]; relatives: SurveyRelativeEntry[] } {
  const rest = (target.householdMembers || []).slice(1);
  const childRows = rest.filter((m) => m.relation.includes('ابن') || m.relation.includes('ابنة'));
  const relRows = rest.filter((m) => !m.relation.includes('ابن') && !m.relation.includes('ابنة'));

  return {
    children: childRows.map((m, idx) => ({
      id: m.id || `child-${idx + 1}`,
      name: m.name,
      nationalId: '',
      birthDate: '',
      age: m.age || 10,
      educationStatus: normalizeChildEducation(m.educationLevel, 'ابتدائي'),
      workStatus: normalizeChildWorkStatus(m.workStatus, 'لا يعمل'),
      medical: createEmptyMedicalBlock(true),
      identityDocs: {
        birthCertificate: (m.age || 10) < 18 && hasMinorCerts ? `birth_cert_${idx + 1}.pdf` : undefined,
        nationalIdFront: (m.age || 10) >= 18 && hasAdultIds ? `id_front_${idx + 1}.jpg` : undefined,
        nationalIdBack: (m.age || 10) >= 18 && hasAdultIds ? `id_back_${idx + 1}.jpg` : undefined,
      },
    })),
    relatives: relRows.map((m, idx) => ({
      id: m.id || `rel-${idx + 1}`,
      fullNameQuad: m.name,
      relationToBreadwinner: normalizeRelativeRelation(m.relation),
      nationalId: '',
      birthDate: '',
      age: m.age || 35,
      maritalStatus: normalizeMaritalStatus(m.maritalStatus, 'متزوج/ة'),
      educationLevel: normalizeRelativeEducation(m.educationLevel, 'ثانوي / دبلوم'),
      workAbility: normalizeWorkAbility(m.workCapacity || m.workStatus, 'لا يعمل'),
      medical: createEmptyMedicalBlock(true),
      identityDocs: {
        nationalIdFront: (m.age || 35) >= 18 && hasAdultIds ? `rel_id_front_${idx + 1}.jpg` : undefined,
        nationalIdBack: (m.age || 35) >= 18 && hasAdultIds ? `rel_id_back_${idx + 1}.jpg` : undefined,
      },
    })),
  };
}

export function hydrateMobileSurveyFromCase(
  target: BeneficiaryCase,
  defaultManagerName: string
): UnifiedMobileSurveyData {
  if (target.surveyAnswers?.mobileSurvey) {
    return normalizeMobileSurvey(target.surveyAnswers.mobileSurvey, {
      preserveEmpty: Boolean(
        target.surveyAnswers.isDraftCleanSlate || target.status === 'draft'
      ),
    });
  }

  const legacySnapshot = (target.surveyAnswers || {}) as LegacySurveySnapshotFallback;
  const base = createDefaultMobileSurvey(
    target.assignedResearcher || defaultManagerName,
    target.lastVisitDate || new Date().toISOString().split('T')[0]
  );

  base.section1 = {
    needReasons: resolveInitialNeedReasons(target),
    caseManagerName: target.assignedResearcher || defaultManagerName,
    visitorName: legacySnapshot.visitorName || target.assignedResearcher || defaultManagerName,
    visitDate: legacySnapshot.visitDate || target.lastVisitDate || base.section1.visitDate,
    referralMethod:
      target.referralSource || legacySnapshot.referralSource || SURVEY_TERM_LABELS.defaultReferralMethod,
    deathOrDivorceCertificateFile: target.documentsChecklist?.deathOrDivorceCertificates
      ? 'death_or_divorce_certificate.pdf'
      : undefined,
  };

  const headMember = (target.householdMembers || [])[0];
  const hasAdultIds = Boolean(target.documentsChecklist?.nationalIdsAdults);
  const hasMinorCerts = Boolean(target.documentsChecklist?.birthCertificatesMinors);
  const hasMedicalDoc = Boolean(target.documentsChecklist?.recentMedicalProof);

  const parsedHeadNid = parseEgyptianNationalId(target.nationalId || '');
  base.section2 = {
    fullName: target.primaryName || target.fullName || headMember?.name || '',
    phone: target.phone || '',
    nationalId: target.nationalId || '',
    birthDate: parsedHeadNid.isValid && parsedHeadNid.birthDate ? parsedHeadNid.birthDate : '',
    age:
      parsedHeadNid.isValid && typeof parsedHeadNid.age === 'number'
        ? parsedHeadNid.age
        : headMember?.age || 42,
    gender: parsedHeadNid.isValid && parsedHeadNid.gender ? parsedHeadNid.gender : '',
    maritalStatus: normalizeMaritalStatus(headMember?.maritalStatus),
    educationLevel: normalizeBreadwinnerEducation(headMember?.educationLevel),
    workAbility: normalizeWorkAbility(headMember?.workCapacity),
    currentJob: headMember?.workStatus || '',
    medical: {
      hasIllness: Boolean(target.vulnerability?.hasChronicIllness),
      diseases: target.vulnerability?.hasChronicIllness ? ['مرض آخر'] : [],
      conditionDescription: target.vulnerability?.chronicIllnessDetails || '',
      monthlyTreatmentCost: target.financials?.medicalExpenses || 0,
      healthCoverage: normalizeHealthCoverage('غير مؤمن عليه'),
      latestReportDate: target.lastVisitDate || base.section1.visitDate,
      attachments: { recentMedicalReport: hasMedicalDoc ? 'recent_medical_report.pdf' : undefined },
    },
    identityDocs: {
      nationalIdFront: hasAdultIds ? 'national_id_front.jpg' : undefined,
      nationalIdBack: hasAdultIds ? 'national_id_back.jpg' : undefined,
    },
    deathOrDivorceCertificateFile: target.documentsChecklist?.deathOrDivorceCertificates
      ? 'death_or_divorce_certificate.pdf'
      : undefined,
  };

  const { children, relatives } = hydrateChildrenAndRelatives(target, hasAdultIds, hasMinorCerts);
  base.section3 = { hasChildren: children.length > 0, children };
  base.section4 = { hasOtherRelatives: relatives.length > 0, relatives };

  const hf = target.housingAndFinance;
  const gov = target.governorate || 'القاهرة';
  const rawAddr = hf?.detailedAddress || target.address || '';
  const fullAddr = rawAddr.startsWith(gov)
    ? rawAddr
    : [gov, target.district || '', rawAddr].filter(Boolean).join(' - ');

  const mappedHousingType = hf?.housingStatus
    ? normalizeHousingType(hf.housingStatus)
    : target.vulnerability?.housingCondition === 'owned'
      ? 'ملك'
      : target.vulnerability?.housingCondition === 'rent_stable'
        ? 'إيجار قديم'
        : 'إيجار جديد';

  const isRentHousing = mappedHousingType === 'إيجار قديم' || mappedHousingType === 'إيجار جديد';
  const basicMonthlyIncome = hf?.baseMonthlyIncome ?? target.financials?.directIncome ?? 0;
  const additionalMonthlyIncome = hf?.additionalMonthlyIncome ?? target.financials?.indirectIncome ?? 0;
  const fallbackIncomeDesc =
    hf?.incomeSourcesDescription || legacySnapshot.basicIncomeSources || 'دخل غير منتظم ومعاش تكافل';

  base.section5 = {
    detailedAddress: fullAddr,
    gpsLocation:
      hf?.location ||
      (typeof target.gpsLocation?.latitude === 'number' && typeof target.gpsLocation?.longitude === 'number'
        ? { lat: target.gpsLocation.latitude, lng: target.gpsLocation.longitude }
        : null),
    housingType: mappedHousingType,
    monthlyRentAmount: isRentHousing
      ? hf?.monthlyRent ?? (target.financials?.basicExpenses ? Math.round(target.financials.basicExpenses * 0.45) : 900)
      : 0,
    housingDescription: hf?.housingDescription || legacySnapshot.housingStatus || 'شقة بسيطة تحتاج لدعم',
    basicMonthlyIncome,
    basicIncomeDescription: basicMonthlyIncome > 0 ? fallbackIncomeDesc : '',
    additionalMonthlyIncome,
    additionalIncomeDescription: additionalMonthlyIncome > 0 && basicMonthlyIncome === 0 ? fallbackIncomeDesc : '',
    incomeSourcesDescription: fallbackIncomeDesc,
    hasExpatMember: Boolean(hf?.hasExpatMember),
    expatMembers: [],
    monthlyDebtsAmount: hf?.monthlyDebtsAndInstallments ?? legacySnapshot.monthlyDebtsInstallments ?? 0,
    debtsDescription: hf?.debtsDescription || legacySnapshot.debtsAndObligations || '',
    ownedAssets: hf?.assets?.length ? hf.assets : ['لا يوجد'],
    assetsDescription: hf?.assetsDescription || '',
  };

  const priorityMap: Record<PriorityLevel, 1 | 2 | 3 | 4 | 5> = {
    low: 2,
    medium: 3,
    high: 4,
    critical: 5,
  };
  base.section6 = {
    requestedAidKind: target.assessment?.assistanceType || 'مادية',
    financialAidFrequency: target.assessment?.cashFrequency || 'بشكل دوري',
    proposedFinancialAmount:
      target.assessment?.estimatedAmount ||
      target.recommendedMonthlyAmount ||
      target.financials?.estimatedAssistanceNeed ||
      1500,
    estimatedInKindValue: 0,
    needDescription:
      target.assessment?.needDescription ||
      target.recommendedAssistanceType ||
      'كفالة شهرية لتغطية العجز المعيشي والعلاجي للأسرة',
    caseSummaryDescription:
      target.assessment?.caseSummary || target.caseSummary || legacySnapshot.caseSummary || '',
    additionalNotes: target.researcherJustification || legacySnapshot.additionalNotesAndRemarks || '',
    priorityRating: normalizePriorityRating(
      target.assessment?.priorityLevel ?? priorityMap[target.priority || 'high']
    ),
  };

  return base;
}
