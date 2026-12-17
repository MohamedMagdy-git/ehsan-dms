import type {
  BeneficiaryCase,
  ScoringRulesConfig,
  AssistanceReason,
  DiseaseCategory,
  MemberProfile,
  HousingOwnershipStatus,
} from '@/types';
import {
  DEFAULT_SCORING_CONFIG,
  checkVisitOverdueStatus,
  getDataUpdateIntervalDays,
  calculateSuggestedPriority,
  mapLegacyPriorityToNumeric,
} from '@/services/scoring-engine';
import { normalizeCaseResearcher } from '@/lib/researcher-relations';
import { normalizeCaseStatus } from '@/lib/case-status';
import { parseEgyptianNationalId } from '@/lib/national-id';
import { syncCaseFromMobileSurvey } from '@/context/case-sync-helpers';

export {
  ROLE_PROFILES,
  STORAGE_KEYS,
  DEFAULT_ORGANIZATION_BRANDING,
  DEFAULT_RESEARCHERS,
  buildInitialResearcherProfiles,
  buildUnifiedSeedFinancials,
} from './app-seed-helpers';

function inferDiseasesFromText(text?: string): DiseaseCategory[] {
  const t = String(text || '');
  const list: DiseaseCategory[] = [];
  if (t.includes('سكر')) list.push('سكر');
  if (t.includes('ضغط')) list.push('ضغط');
  if (t.includes('قلب') || t.includes('شرايين')) list.push('قلب');
  if (t.includes('كلوي') || t.includes('كلى') || t.includes('غسيل')) list.push('كلى');
  if (t.includes('كبد')) list.push('كبد');
  if (t.includes('أورام') || t.includes('سرطان')) list.push('سرطان');
  if (t.includes('صدر') || t.includes('رئوي') || t.includes('ربو') || t.includes('درن')) list.push('صدر وربو');
  if (t.includes('غضروفي') || t.includes('خشونة') || t.includes('روماتويد') || t.includes('مفاصل') || t.includes('عظام')) list.push('عظام');
  if (t.includes('أعصاب') || t.includes('جلطة') || t.includes('توحد')) list.push('أعصاب');
  if (t.includes('نظر') || t.includes('شبكية') || t.includes('عيون')) list.push('عيون');
  if (t.includes('بتر') || t.includes('ضمور') || t.includes('قعيد') || t.includes('إعاقة')) list.push('إعاقة');
  if (list.length === 0 && t && !t.includes('سليم') && !t.includes('سليمة') && !t.includes('مستقرة') && !t.includes('غير معلوم')) {
    list.push('مرض آخر');
  }
  return list;
}

function buildValidAdultNid(age: number, index: number): string {
  const birthYear = Math.max(1945, Math.min(2007, 2026 - age));
  const century = birthYear >= 2000 ? '3' : '2';
  const yy = String(birthYear % 100).padStart(2, '0');
  const mm = String(((index % 9) + 1)).padStart(2, '0');
  const dd = String(((index % 20) + 5)).padStart(2, '0');
  const seq = String(1000 + index * 17).slice(0, 4);
  return `${century}${yy}${mm}${dd}01${seq}5`;
}

export function ensureUnifiedCaseModel(rawCase: BeneficiaryCase): BeneficiaryCase {
  const c = rawCase.surveyAnswers?.mobileSurvey
    ? syncCaseFromMobileSurvey(rawCase, rawCase.surveyAnswers.mobileSurvey)
    : rawCase;
  const isDraftCase = c.id === 'case-10' || c.status === 'draft';
  const isExceptionIncompleteCase = c.id === 'case-04';
  const isOverdueCase = c.id === 'case-06';

  // 1. أسباب المساعدة
  const assistanceReasons: AssistanceReason[] =
    Array.isArray(c.assistanceReasons) && c.assistanceReasons.length > 0
      ? c.assistanceReasons
      : [
          ...(c.vulnerability?.isOrphanHousehold ? (['أيتام'] as const) : []),
          ...(c.vulnerability?.hasChronicIllness ? (['أمراض'] as const) : []),
          ...(c.financials?.netFinancialGap > 0 ||
          (!c.vulnerability?.isOrphanHousehold && !c.vulnerability?.hasChronicIllness)
            ? (['فقراء'] as const)
            : []),
        ];

  // 2. طريقة الوصول
  const referralSource =
    c.referralSource ||
    c.surveyAnswers?.mobileSurvey?.section1?.referralMethod ||
    (isDraftCase ? '' : 'ترشيح من المسجد');

  // 3. أفراد الأسرة الموحدين (MemberProfile[])
  const members: MemberProfile[] =
    Array.isArray(c.members) && c.members.length > 0
      ? c.members
      : (c.householdMembers || []).map((hm, idx) => {
          const isHead = idx === 0;
          const relText = hm.relation || '';
          const isChild =
            !isHead && (relText.includes('ابن') || relText.includes('ابنة'));
          const role = isHead ? 'head' : isChild ? 'child' : 'other';

          const rawNid = isHead ? c.nationalId : buildValidAdultNid(hm.age, idx + 1);
          const parsedNid = parseEgyptianNationalId(rawNid);
          const isMinor = hm.age < 18;
          const birthDate = parsedNid.isValid
            ? parsedNid.birthDate
            : `${2026 - hm.age}-05-15`;

          const diseases = inferDiseasesFromText(
            hm.healthStatus || (isHead ? c.vulnerability?.chronicIllnessDetails : '')
          );
          const hasDisease = diseases.length > 0;

          const maritalStatus =
            hm.maritalStatus ||
            (relText.includes('أرملة')
              ? 'أرمل/ة'
              : relText.includes('مطلقة') || relText.includes('معيلة')
                ? 'مطلق/ة'
                : isMinor
                  ? 'أعزب / عزباء'
                  : 'متزوج/ة');

          const workAbility =
            hm.workCapacity ||
            (role === 'head'
              ? c.vulnerability?.workCapacity === 'none'
                ? 'غير قادر — مرض'
                : c.vulnerability?.workCapacity === 'partial'
                  ? 'قادر جزئياً'
                  : 'قادر على العمل'
              : role === 'child'
                ? isMinor
                  ? 'غير قادر على العمل'
                  : 'يعمل'
                : 'قادر ولا يعمل');

          const reportDate = isOverdueCase
            ? '2026-02-10'
            : c.lastVisitDate || '2026-09-01';

          const missingHeadBackId = isExceptionIncompleteCase && isHead;
          const missingMinorBirthCert =
            (isExceptionIncompleteCase && hm.id === 'm44') || isDraftCase;

          return {
            id: hm.id || `${c.id}-m-${idx + 1}`,
            role,
            fullName: isHead ? c.primaryName || hm.name : hm.name,
            relation:
              role === 'other'
                ? 'أب / أم'
                : role === 'child'
                  ? 'ابن / ابنة'
                  : 'عائل الأسرة',
            nationalId: isMinor ? undefined : parsedNid.isValid ? rawNid : buildValidAdultNid(hm.age, idx + 2),
            birthDate,
            age: hm.age,
            isMinor,
            maritalStatus,
            educationLevel: isDraftCase ? '' : hm.educationLevel || 'ابتدائي',
            workAbility: isDraftCase ? '' : workAbility,
            currentJob: hm.workStatus || 'لا يعمل',
            isExpat: false,
            identityDocs: isDraftCase
              ? {}
              : isMinor
                ? missingMinorBirthCert
                  ? {}
                  : { birthCertificate: `birth_cert_${hm.id}.pdf` }
                : {
                    idFront: `id_front_${hm.id}.jpg`,
                    ...(missingHeadBackId ? {} : { idBack: `id_back_${hm.id}.jpg` }),
                  },
            medical: {
              hasDisease,
              diseases,
              description: hasDisease
                ? hm.healthStatus || c.vulnerability?.chronicIllnessDetails || 'حالة مرضية مزمنة'
                : undefined,
              monthlyTreatmentCost:
                hasDisease && isHead
                  ? c.financials?.medicalExpenses || 600
                  : hasDisease
                    ? 400
                    : 0,
              coverage: hasDisease ? 'علاج على نفقة الدولة' : undefined,
              reportDate: hasDisease ? reportDate : undefined,
              medicalDocs: hasDisease
                ? {
                    medicalReport: `medical_report_${hm.id}.pdf`,
                    prescription: `prescription_${hm.id}.pdf`,
                  }
                : undefined,
            },
          };
        });

  // 4. السكن والموقع والدخل والالتزامات
  const housingStatusMap: Record<string, HousingOwnershipStatus> = {
    owned: 'ملك',
    rent_stable: 'إيجار قديم',
    rent_unstable: 'إيجار جديد',
    dilapidated_urgent: 'إيجار قديم',
  };
  const mappedHousingStatus =
    housingStatusMap[c.vulnerability?.housingCondition] || 'إيجار جديد';

  const housingAndFinance = c.housingAndFinance || {
    detailedAddress: `${c.address} — ${c.district}`,
    location: c.gpsLocation
      ? { lat: c.gpsLocation.latitude, lng: c.gpsLocation.longitude }
      : null,
    housingStatus: mappedHousingStatus,
    monthlyRent: mappedHousingStatus === 'ملك' ? 0 : 900,
    housingDescription: isDraftCase
      ? ''
      : c.caseSummary || c.notes || 'وحدة سكنية متواضعة تمت معاينتها ميدانياً',
    baseMonthlyIncome: c.financials?.directIncome ?? 0,
    additionalMonthlyIncome:
      (c.financials?.indirectIncome || 0) + (c.financials?.externalAid || 0),
    incomeSourcesDescription: isDraftCase
      ? ''
      : c.surveyAnswers?.mobileSurvey?.section5?.incomeSourcesDescription ||
        (c.financials?.directIncome > 0
          ? 'معاش تكافل وكرامة / تأمينات'
          : 'اعتماد على المساعدات ويوميات غير منتظمة'),
    hasExpatMember: isDraftCase ? undefined : false,
    monthlyDebtsAndInstallments: 0,
    debtsDescription: 'لا توجد أقساط بنكية مسجلة',
    assets:
      isDraftCase || isExceptionIncompleteCase
        ? []
        : c.id === 'case-08'
          ? ['توك توك']
          : ['لا يوجد'],
    assetsDescription:
      c.id === 'case-08'
        ? 'توك توك يعمل عليه الابن بالوردية'
        : 'لا توجد أصول أو عقارات',
  };

  // 5. مستندات الحالة الاجتماعية
  const headMarital = String(members[0]?.maritalStatus || '');
  const civilDocs =
    c.civilDocs ||
    (headMarital.includes('أرمل') || c.vulnerability?.isOrphanHousehold
      ? { deathCertificate: `death_cert_${c.id}.pdf` }
      : headMarital.includes('مطلق')
        ? { divorceCertificate: `divorce_cert_${c.id}.pdf` }
        : {});

  // 6. التقييم ونوع المساعدة والأولوية (1–5)
  const partialForPriority: Partial<BeneficiaryCase> = {
    ...c,
    assistanceReasons,
    members,
    housingAndFinance,
  };
  const suggestedPriorityLevel = calculateSuggestedPriority(partialForPriority);
  const priorityLevel =
    c.assessment?.priorityLevel ??
    mapLegacyPriorityToNumeric(c.priority, c.priorityScore);

  const assessment = c.assessment || {
    assistanceType: 'مادية',
    cashFrequency: 'بشكل دوري',
    estimatedAmount:
      c.financials?.estimatedAssistanceNeed ||
      c.recommendedMonthlyAmount ||
      c.financials?.netFinancialGap ||
      1500,
    needDescription: c.researcherJustification || c.notes,
    caseSummary: c.caseSummary || c.notes,
    suggestedPriorityLevel,
    priorityLevel,
    skippedQuestions: isExceptionIncompleteCase
      ? [
          {
            stepId: 'step-identity',
            section: 'مرفقات الهوية',
            label: 'تجديد وصورة ظهر بطاقة الرقم القومي للعائل',
            memberName: 'محمد شعبان',
          },
          {
            stepId: 'step-children',
            section: 'بيانات الأبناء',
            label: 'شهادة ميلاد الطفلة (ساقط قيد قيد الاستخراج)',
            memberName: 'شهد محمد',
          },
          {
            stepId: 'step-housing-finance',
            section: 'الأصول والممتلكات',
            label: 'تأكيد حصر أملاك الأسرة',
          },
        ]
      : [],
  };

  return {
    ...c,
    assistanceReasons,
    referralSource,
    members,
    housingAndFinance,
    civilDocs,
    assessment,
  };
}

export function normalizeCaseWithLifecycle(
  c: BeneficiaryCase,
  config: ScoringRulesConfig = DEFAULT_SCORING_CONFIG
): BeneficiaryCase {
  const enriched = ensureUnifiedCaseModel(c);
  const intervalDays = getDataUpdateIntervalDays(config);
  const rawCanonical =
    String(enriched.status) === 'pending_exception' &&
    enriched.vulnerability?.exceptionApproved
      ? 'approved'
      : normalizeCaseStatus(enriched.status, enriched.isVisitOverdue);

  if (rawCanonical === 'approved' || rawCanonical === 'needs_update') {
    const visitCheck = checkVisitOverdueStatus(enriched.lastVisitDate, intervalDays);
    const isOverdue = Boolean(enriched.lastVisitDate) && visitCheck.isOverdue;
    return normalizeCaseResearcher({
      ...enriched,
      status: isOverdue ? 'needs_update' : 'approved',
      isVisitOverdue: isOverdue,
    });
  }

  return normalizeCaseResearcher({
    ...enriched,
    status: rawCanonical,
    isVisitOverdue: false,
  });
}
