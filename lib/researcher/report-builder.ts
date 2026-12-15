import type {
  BreadwinnerEducationLevel,
  BreadwinnerMaritalStatus,
  BreadwinnerWorkAbility,
  CaseStudyReport,
  ChildEducationStatus as SurveyChildEducationStatus,
  ChildWorkStatus as SurveyChildWorkStatus,
  HealthCoverageType,
  HousingCondition,
  MemberMedicalAttachments,
  PriorityLevel as AppPriorityLevel,
  RelativeRelationType,
  SurveyAssetCategory,
  SurveyHousingType,
  SurveyPriorityRating,
  UnifiedMobileSurveyData,
} from '@/types';
import {
  AidFrequency,
  AidType,
  AssetType,
  Case,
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
import type { Answers } from '@/lib/researcher/intake-engine';
import { extractDocName, parseGpsPoint } from '@/lib/researcher/case-mappers';
import { computeSurveyProgress } from '@/lib/unified-survey-progress';

const asStr = (v: unknown, fallback = ''): string =>
  typeof v === 'string' && v.trim() ? v.trim() : fallback;
const asNum = (v: unknown, fallback = 0): number => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};
const asArr = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
const asRecord = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

function mapLevelToAppPriority(level: PriorityLevel): AppPriorityLevel {
  if (level >= 5) return 'critical';
  if (level === 4) return 'high';
  if (level === 3) return 'medium';
  return 'low';
}

function mapFieldHousingToSurveyType(ht: string): SurveyHousingType | '' {
  if (ht === HousingType.Owned) return 'ملك';
  if (ht === HousingType.OldRent) return 'إيجار قديم';
  if (ht === HousingType.NewRent) return 'إيجار جديد';
  if (ht === HousingType.Shared) return 'استضافة مجانية';
  if (ht === HousingType.Homeless) return 'لا يوجد';
  return '';
}

function mapFieldHousingToCondition(ht: string): HousingCondition {
  if (ht === HousingType.Owned) return 'owned';
  if (ht === HousingType.OldRent) return 'rent_stable';
  if (ht === HousingType.Informal || ht === HousingType.Homeless) return 'dilapidated_urgent';
  return 'rent_unstable';
}

function mapMaritalToSurvey(raw: string): BreadwinnerMaritalStatus | '' {
  if (raw === MaritalStatus.Married) return 'متزوج/ة';
  if (raw === MaritalStatus.Widowed) return 'أرمل/ة';
  if (raw === MaritalStatus.Divorced) return 'مطلق/ة';
  if (raw === MaritalStatus.Single) return 'أعزب/عزباء';
  return '';
}

function mapHeadEducationToSurvey(raw: string): BreadwinnerEducationLevel | '' {
  if (raw === EducationLevel.Illiterate) return 'لا يقرأ ولا يكتب';
  if (raw === EducationLevel.Literate) return 'يقرأ ويكتب';
  if (raw === EducationLevel.Primary) return 'ابتدائي';
  if (raw === EducationLevel.Preparatory) return 'إعدادي';
  if (raw === EducationLevel.Secondary || raw === EducationLevel.Diploma) return 'ثانوي / دبلوم';
  if (raw === EducationLevel.University) return 'جامعي';
  return '';
}

function mapHeadWorkToSurvey(raw: string): BreadwinnerWorkAbility | '' {
  if (raw === WorkCapacityHead.AbleAndWorking || raw === WorkCapacityOther.AbleAndWorking) {
    return 'قادر ويعمل بشكل دائم';
  }
  if (raw === WorkCapacityHead.AbleNotWorking || raw === WorkCapacityOther.AbleNotWorking) {
    return 'لا يعمل';
  }
  if (
    raw === WorkCapacityHead.UnableIllness ||
    raw === WorkCapacityHead.UnableOldAge ||
    raw === WorkCapacityOther.Unable ||
    raw === WorkCapacityOther.Elderly
  ) {
    return 'غير قادر على العمل';
  }
  return '';
}

function mapChildEduToSurvey(raw: string): SurveyChildEducationStatus | '' {
  if (raw === ChildEducationStatus.PreSchool) return 'أقل من سن الدراسة';
  if (raw === ChildEducationStatus.InSchool) return 'ابتدائي';
  if (raw === ChildEducationStatus.DroppedOut) return 'منقطع عن الدراسة';
  if (raw === ChildEducationStatus.Graduated) return 'خريج';
  return '';
}

function mapChildWorkToSurvey(raw: string): SurveyChildWorkStatus | '' {
  if (raw === WorkCapacityChild.Works) return 'يعمل بشكل دائم';
  if (
    raw === WorkCapacityChild.Student ||
    raw === WorkCapacityChild.Searching ||
    raw === WorkCapacityChild.CannotWork
  ) {
    return 'لا يعمل';
  }
  return '';
}

function mapRelationToSurvey(raw: string): RelativeRelationType | '' {
  if (raw === FamilyRelation.Father) return 'الأب';
  if (raw === FamilyRelation.Mother) return 'الأم';
  if (raw === FamilyRelation.FatherInLaw) return 'الحماة';
  if (raw === FamilyRelation.BrotherSister) return 'الأخ';
  if (raw) return 'قريب آخر';
  return '';
}

function mapCoverageToSurvey(raw: string): HealthCoverageType | '' {
  if (raw === HealthCoverage.HealthInsurance) return 'تأمين صحي حكومي';
  if (raw === HealthCoverage.StateFunded) return 'علاج على نفقة الدولة';
  if (raw === HealthCoverage.Charity) return 'تأمين خاص / نقابة';
  if (raw === HealthCoverage.None) return 'غير مؤمن عليه';
  return '';
}

function mapAssetsToSurvey(list: string[]): SurveyAssetCategory[] {
  const mapped = new Set<SurveyAssetCategory>();
  for (const item of list) {
    if (item === AssetType.None) mapped.add('لا يوجد');
    else if (item === AssetType.AgriculturalLand) mapped.add('أرض');
    else if (item === AssetType.Building) mapped.add('عقار');
    else if (item === AssetType.Vehicle) mapped.add('سيارة');
    else if (item === AssetType.Livestock) mapped.add('ماشية');
    else if (item === AssetType.CommercialActivity) mapped.add('محل');
  }
  return Array.from(mapped);
}

function mapMedicalAttachments(raw: unknown): MemberMedicalAttachments {
  const rec = asRecord(raw);
  return {
    recentMedicalReport: extractDocName(rec['تقرير طبي حديث']),
    treatmentPrescription: extractDocName(rec['روشتة العلاج']),
    labTestsAndRays: extractDocName(rec['تحاليل وأشعة']),
  };
}

function collectUploadedFiles(
  answers: Answers
): NonNullable<CaseStudyReport['attachments']['uploadedFiles']> {
  const files: NonNullable<CaseStudyReport['attachments']['uploadedFiles']> = [];
  for (const [key, val] of Object.entries(answers)) {
    if (!key.endsWith('_docs') && !key.endsWith('_doc')) continue;
    if (!val || typeof val !== 'object' || Array.isArray(val)) continue;
    for (const [docLabel, rawEntry] of Object.entries(val as Record<string, unknown>)) {
      const fileName = extractDocName(rawEntry);
      if (!fileName) continue;
      const dataUrl =
        rawEntry && typeof rawEntry === 'object' && 'dataUrl' in rawEntry
          ? String((rawEntry as { dataUrl?: unknown }).dataUrl || '')
          : undefined;
      const category = key.includes('ill')
        ? 'medicalProof'
        : key.includes('civil')
          ? 'family_records'
          : 'adultIds';
      files.push({
        id: `res-att-${key}-${files.length + 1}`,
        title: docLabel,
        category,
        fileName,
        progress: 100,
        status: 'completed',
        url: dataUrl || undefined,
      });
    }
  }
  return files;
}

export function buildCaseStudyReportFromAnswers(params: {
  existingCase?: Case;
  answers: Answers;
  priority: PriorityLevel;
  gap: number;
  researcherName: string;
  skippedCount?: number;
  totalQuestions?: number;
}): CaseStudyReport {
  const { existingCase, answers, priority, gap, researcherName } = params;
  const nowIso = new Date().toISOString();
  const today = nowIso.slice(0, 10);
  const gps = parseGpsPoint(answers.gps_location);
  const uploadedFiles = collectUploadedFiles(answers);
  const reasons = asArr(answers.aid_reasons);
  const childCount = Math.floor(asNum(answers.children_count, 0));
  const childNames = asArr(answers.children_names);
  const otherCount = Math.floor(asNum(answers.other_count, 0));
  const otherNames = asArr(answers.other_names);
  const rent = asNum(answers.rent, 0);
  const debts = answers.has_debts ? asNum(answers.debts, 0) : 0;
  const headIllCost = answers.head_ill ? asNum(answers.head_ill_cost, 0) : 0;
  const income = asNum(answers.income, 0);
  const extraIncome = asNum(answers.income_extra, 0);
  const headName = asStr(answers.head_name, existingCase?.form.head.fullName ?? 'حالة ميدانية جديدة');
  const address = asStr(answers.address, existingCase?.form.housing.address ?? '');
  const phone = asStr(answers.head_phone, existingCase?.form.head.phone ?? '');
  const housingTypeStr = asStr(answers.housing_type, HousingType.NewRent);
  const summary = asStr(answers.summary, 'تمت المعاينة الميدانية عبر بورتال الباحث.');
  const aidDesc = asStr(answers.aid_desc, '');
  const aidType = asStr(answers.aid_type, AidType.Financial);
  const requestedAmount = asNum(answers.requested_amount, Math.max(0, gap));

  const headDocsRec = asRecord(answers.head_docs);
  const civilDocFile = extractDocName(asRecord(answers.head_civil_doc)['شهادة الوفاة أو قسيمة الطلاق']);

  const expatMembers = Array.isArray(answers.expat_details)
    ? (answers.expat_details as Array<Record<string, unknown>>)
        .map((row, idx) => ({
          memberId: `expat-${idx + 1}`,
          memberName: asStr(row['اسم الشخص'] ?? row.personName),
          memberRelation: 'فرد من الأسرة',
          expatSituationDescription: asStr(row['التفاصيل'] ?? row.details),
        }))
        .filter((e) => e.memberName || e.expatSituationDescription)
    : [];

  const mobileSurvey: UnifiedMobileSurveyData = {
    section1: {
      needReasons: reasons.length > 0 ? reasons : ['فقراء'],
      caseManagerName: researcherName,
      visitorName: researcherName,
      visitDate: today,
      referralMethod: asStr(answers.referral_source, 'بحث ميداني مباشر'),
      deathOrDivorceCertificateFile: civilDocFile,
    },
    section2: {
      fullName: headName,
      phone,
      nationalId: asStr(answers.head_nid, existingCase?.form.head.nationalId ?? ''),
      birthDate: '',
      age: null,
      maritalStatus: mapMaritalToSurvey(asStr(answers.head_marital)),
      educationLevel: mapHeadEducationToSurvey(asStr(answers.head_education)),
      workAbility: mapHeadWorkToSurvey(asStr(answers.head_work)),
      currentJob: asStr(answers.head_job, ''),
      medical: {
        hasIllness: Boolean(answers.head_ill),
        diseases: asArr(answers.head_diseases),
        conditionDescription: asStr(answers.head_ill_desc, ''),
        monthlyTreatmentCost: headIllCost,
        healthCoverage: mapCoverageToSurvey(asStr(answers.head_ill_coverage)),
        latestReportDate: today,
        attachments: mapMedicalAttachments(answers.head_ill_docs),
      },
      identityDocs: {
        nationalIdFront: extractDocName(headDocsRec['صورة البطاقة (أمام)']),
        nationalIdBack: extractDocName(headDocsRec['صورة البطاقة (خلف)']),
        birthCertificate: extractDocName(headDocsRec['شهادة الميلاد']),
      },
      deathOrDivorceCertificateFile: civilDocFile,
    },
    section3: {
      hasChildren: childCount > 0,
      children: Array.from({ length: childCount }, (_, idx) => {
        const docName = extractDocName(
          asRecord(answers[`child_${idx}_docs`])['بطاقة الرقم القومي أو شهادة الميلاد']
        );
        return {
          id: `child-${idx + 1}`,
          name: childNames[idx]?.trim() || `الابن ${idx + 1}`,
          nationalId: asStr(answers[`child_${idx}_nid`], ''),
          birthDate: '',
          age: null,
          educationStatus: mapChildEduToSurvey(asStr(answers[`child_${idx}_edu`])),
          workStatus: mapChildWorkToSurvey(asStr(answers[`child_${idx}_work`])),
          medical: {
            hasIllness: Boolean(answers[`child_${idx}_ill`]),
            diseases: asArr(answers[`child_${idx}_diseases`]),
            conditionDescription: asStr(answers[`child_${idx}_ill_desc`], ''),
            monthlyTreatmentCost: asNum(answers[`child_${idx}_ill_cost`], 0),
            healthCoverage: mapCoverageToSurvey(asStr(answers[`child_${idx}_ill_coverage`])),
            latestReportDate: today,
            attachments: mapMedicalAttachments(answers[`child_${idx}_ill_docs`]),
          },
          identityDocs: {
            birthCertificate: docName,
            nationalIdFront: docName,
          },
        };
      }),
    },
    section4: {
      hasOtherRelatives: otherCount > 0,
      relatives: Array.from({ length: otherCount }, (_, idx) => {
        const docName = extractDocName(
          asRecord(answers[`other_${idx}_docs`])['بطاقة الرقم القومي أو شهادة الميلاد']
        );
        return {
          id: `rel-${idx + 1}`,
          fullNameQuad: otherNames[idx]?.trim() || `التابع ${idx + 1}`,
          relationToBreadwinner: mapRelationToSurvey(asStr(answers[`other_${idx}_relation`])),
          nationalId: asStr(answers[`other_${idx}_nid`], ''),
          birthDate: '',
          age: null,
          maritalStatus: mapMaritalToSurvey(asStr(answers[`other_${idx}_marital`])),
          educationLevel: '',
          workAbility: mapHeadWorkToSurvey(asStr(answers[`other_${idx}_work`])),
          medical: {
            hasIllness: Boolean(answers[`other_${idx}_ill`]),
            diseases: asArr(answers[`other_${idx}_diseases`]),
            conditionDescription: asStr(answers[`other_${idx}_ill_desc`], ''),
            monthlyTreatmentCost: asNum(answers[`other_${idx}_ill_cost`], 0),
            healthCoverage: mapCoverageToSurvey(asStr(answers[`other_${idx}_ill_coverage`])),
            latestReportDate: today,
            attachments: mapMedicalAttachments(answers[`other_${idx}_ill_docs`]),
          },
          identityDocs: {
            nationalIdFront: docName,
          },
        };
      }),
    },
    section5: {
      detailedAddress: address,
      gpsLocation: gps
        ? { lat: gps.lat, lng: gps.lng, accuracy: gps.accuracy, capturedAt: gps.capturedAt }
        : null,
      housingType: mapFieldHousingToSurveyType(housingTypeStr),
      monthlyRentAmount: rent,
      housingDescription: asStr(answers.housing_desc, ''),
      basicMonthlyIncome: income,
      additionalMonthlyIncome: extraIncome,
      incomeSourcesDescription: asStr(answers.income_desc, ''),
      hasExpatMember: Boolean(answers.has_expat),
      expatMembers,
      monthlyDebtsAmount: debts,
      debtsDescription: asStr(answers.debts_desc, ''),
      ownedAssets: mapAssetsToSurvey(asArr(answers.assets)),
      assetsDescription: asStr(answers.assets_desc, ''),
    },
    section6: {
      requestedAidKind: aidType === AidType.InKind ? 'عينية' : 'مادية',
      financialAidFrequency:
        asStr(answers.aid_freq) === AidFrequency.OneTime ? 'مرة واحدة' : 'بشكل دوري',
      proposedFinancialAmount: requestedAmount,
      needDescription: aidDesc,
      caseSummaryDescription: summary,
      additionalNotes: '',
      priorityRating: priority as SurveyPriorityRating,
    },
  };

  const unifiedProgress = computeSurveyProgress(answers);
  const completenessPercentage = unifiedProgress.percentage;

  return {
    id: `study-res-${Date.now()}`,
    caseId: existingCase?.id,
    caseName: headName,
    visitorName: researcherName,
    visitDate: today,
    address,
    contactPhone: phone,
    referralSource: asStr(answers.referral_source, 'بحث ميداني مباشر'),
    priorityLevel: mapLevelToAppPriority(priority),
    housingStatus: mapFieldHousingToCondition(housingTypeStr),
    caseSummary: summary,
    gpsLocation: gps
      ? {
          latitude: gps.lat,
          longitude: gps.lng,
          accuracy: gps.accuracy,
          capturedAt: gps.capturedAt,
          mapsUrl: `https://maps.google.com/?q=${gps.lat},${gps.lng}`,
        }
      : undefined,
    familyMembers: [
      {
        id: 'head',
        orderNumber: 1,
        name: headName,
        relation: 'عائل الأسرة',
        maritalStatus: asStr(answers.head_marital, 'غير محدد'),
        age: '',
        educationLevel: asStr(answers.head_education, ''),
        workCapacity: asStr(answers.head_work, ''),
        currentJob: asStr(answers.head_job, ''),
        isPrimaryCaregiver: true,
      },
    ],
    basicIncomeSources: asStr(answers.income_desc, 'دخل شهري أساسي'),
    basicIncomeAmount: income,
    additionalIncomeSources: extraIncome > 0 ? 'دخل إضافي أو مساعدات' : '',
    additionalIncomeAmount: extraIncome,
    familyAssets: asArr(answers.assets).join('، ') || 'لا يوجد',
    debtsAndObligations: asStr(answers.debts_desc, ''),
    monthlyBasicExpenses: rent,
    monthlyDebtsInstallments: debts,
    netFinancialGap: Math.max(0, gap),
    financialGapDocumentation: `العجز الشهري المحسوب: ${Math.max(0, gap)} ج.م`,
    medicalConditionDescription: asStr(answers.head_ill_desc, ''),
    chronicVerification: answers.head_ill ? 'نعم' : 'لا يوجد',
    monthlyMedicalCosts: headIllCost,
    stateHealthInsuranceDetails: asStr(answers.head_ill_coverage, ''),
    attachments: {
      nationalIdsAdults: uploadedFiles.some((f) => f.category === 'adultIds'),
      birthCertificatesMinors: childCount === 0 || uploadedFiles.length > 0,
      recentMedicalProof:
        !answers.head_ill || uploadedFiles.some((f) => f.category === 'medicalProof'),
      deathOrDivorceCertificates: uploadedFiles.some((f) => f.category === 'family_records'),
      uploadedFiles,
    },
    recommendedAssistanceType: aidType,
    recommendedMonthlyAmount: requestedAmount,
    additionalNotesAndRemarks: aidDesc,
    mobileSurvey,
    completenessPercentage,
    missingItems: unifiedProgress.missingRequiredItems.map((item) => item.question.label),
    status: 'pending_review',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}
