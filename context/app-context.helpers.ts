import {
  BeneficiaryCase,
  Donation,
  MonthlyAllocation,
  ScoringRulesConfig,
  AppUserRole,
  UserSessionProfile,
  ResearcherProfile,
  AssistanceReason,
  DiseaseCategory,
  MemberProfile,
  HousingOwnershipStatus,
  OrganizationBrandingInfo,
} from '@/types';
import { SEED_CASE_05_DELIVERED_DATE } from '@/lib/delivery-proof-helpers';
import {
  INITIAL_CASES,
  INITIAL_DONATIONS,
  INITIAL_RESEARCHERS,
} from '@/data/initial-mock-data';
import {
  DEFAULT_SCORING_CONFIG,
  checkVisitOverdueStatus,
  getDataUpdateIntervalDays,
  calculateSuggestedPriority,
  mapLegacyPriorityToNumeric,
} from '@/services/scoring-engine';
import { generateMonthlyAllocationProposal } from '@/services/allocation-engine';
import { normalizeCaseResearcher } from '@/lib/researcher-relations';
import { normalizeCaseStatus } from '@/lib/case-status';
import { parseEgyptianNationalId } from '@/lib/national-id';
import { syncCaseFromMobileSurvey } from '@/context/case-sync-helpers';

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

export const ROLE_PROFILES: Record<AppUserRole, UserSessionProfile> = {
  admin: {
    role: 'admin',
    name: 'أحمد الجزار',
    title: 'مدير الجمعية والنظام',
    avatarInitial: 'أ',
    badgeLabel: 'مدير المنظومة',
    defaultTab: 'dashboard',
    allowedTabs: [
      'dashboard',
      'cases',
      'research',
      'researcher-profile',
      'researcher-guide',
      'donations',
      'allocation',
      'donor-portal',
      'reports',
      'settings',
    ],
    description: 'صلاحيات كاملة على الخزينة، التخصيص، الاعتماد، والسجلات الإدارية',
  },
  finance: {
    role: 'finance',
    name: 'أ. محمود صبري',
    title: 'المسؤول المالي وأمين الصندوق',
    avatarInitial: 'م',
    badgeLabel: 'المسؤول المالي',
    defaultTab: 'dashboard',
    allowedTabs: ['dashboard', 'donations', 'allocation', 'reports'],
    description: 'إدارة حركة الخزينة والتبرعات، تدقيق الميزانية، وتصدير التقارير المالية',
  },
  researcher: {
    role: 'researcher',
    name: 'د. طارق المنشاوي',
    title: 'استشاري تقييم الحالات الطبية وباحث ميداني',
    avatarInitial: 'ط',
    badgeLabel: 'باحث ميداني',
    defaultTab: 'dashboard',
    allowedTabs: [
      'dashboard',
      'research',
      'my-custody',
      'researcher-profile',
      'researcher-guide',
    ],
    description: 'متابعة الحالات المسندة، تنفيذ الزيارات الميدانية، وكشف عهدة التسليم',
  },
  donor: {
    role: 'donor',
    name: 'م. أحمد حسام',
    title: 'متبرع ومساهم كريم',
    avatarInitial: 'ح',
    badgeLabel: 'متبرع',
    defaultTab: 'donor-portal',
    allowedTabs: ['donor-portal'],
    description: 'بوابة الشفافية لمتابعة أثر التبرعات والحالات المكفولة بخصوصية تامة',
  },
};

export const STORAGE_KEYS = {
  CASES: 'ehsan_cases_v5',
  DONATIONS: 'ehsan_donations_v4',
  VISITS: 'ehsan_visits_v4',
  ALLOCATIONS: 'ehsan_allocations_v4',
  AUDIT: 'ehsan_audit_v4',
  SCORING: 'ehsan_scoring_v4',
  CHRONIC_DISEASES: 'ehsan_chronic_diseases_v2',
  NEED_REASONS: 'ehsan_need_reasons_v1',
  REFERRAL_SOURCES: 'ehsan_referral_sources_v1',
  CASE_NOTES: 'ehsan_case_notes_v1',
  RESEARCHERS: 'ehsan_researchers_v1',
  RESEARCHER_PROFILES: 'ehsan_researcher_profiles_v1',
  DELIVERED_CUSTODY: 'ehsan_delivered_custody_v1',
  DELIVERY_DATES: 'ehsan_delivery_dates_v1',
  ORGANIZATION_BRANDING: 'ehsan_organization_branding_v1',
};

export const DEFAULT_ORGANIZATION_BRANDING: OrganizationBrandingInfo = {
  associationName: '',
  registrationNumber: '',
  governorateOrBranch: '',
};

export const DEFAULT_RESEARCHERS: string[] = Array.from(
  new Set([
    ...INITIAL_RESEARCHERS.map((r) => r.name),
    ...INITIAL_CASES.map((c) => c.assignedResearcher),
    'أ. هبة الشامي',
    'أ. وائل فتحي',
    'د. طارق المنشاوي',
    'أ. دينا كمال',
    'م. كريم عادل',
    'أ. مريم القاضي',
  ].filter(Boolean))
);

export function buildInitialResearcherProfiles(): ResearcherProfile[] {
  const base: ResearcherProfile[] = INITIAL_RESEARCHERS.map((r) => ({
    ...r,
    status: r.status || 'active',
  }));
  const knownNames = new Set(base.map((r) => r.name.trim()));
  let extraIdx = 1;
  DEFAULT_RESEARCHERS.forEach((rawName) => {
    const normalized = rawName.trim();
    if (normalized && !knownNames.has(normalized)) {
      knownNames.add(normalized);
      base.push({
        id: `res-extra-${extraIdx++}`,
        name: normalized,
        roleTitle: 'باحث ميداني معتمد',
        phone: '01000000000',
        email: 'researcher@ehsan-initiative.org',
        assignedDistricts: ['القاهرة الكبرى'],
        joinedDate: '2025-01-15',
        totalVisitsConducted: 0,
        activeAssignedCasesCount: 0,
        pendingVisitsCount: 0,
        completionRate: 100,
        bio: 'باحث ميداني معتمد لمتابعة الأسر المستحقة وتوثيق الزيارات الدورية في منظومة إحسان.',
        status: 'active',
      });
    }
  });
  return base;
}

/**
 * دالة التأسيس الموحدة للإصدار الأول (Phase 1):
 * - الخزينة الموحدة تبدأ بكامل التبرعات المستلمة (188,000 ج.م) بدون أي فصل مقيد/غير مقيد أو صرف فوري.
 * - تبدأ دورة «كفالات أكتوبر 2026» معتمدة رسمياً مع خصم مبالغها بدقة من التبرعات المستلمة،
 *   وتبقى دورة «كفالات نوفمبر 2026» كمسودة مفتوحة بالرصيد المتبقي الفعلي بالخزينة الموحدة،
 *   مما يضمن تطابق المعادلة الذهبية وعمل كشف عهدة الباحث (د. طارق) فوراً من الدورات الشهرية فقط.
 */
export function buildUnifiedSeedFinancials(
  seededCases: BeneficiaryCase[],
  config: ScoringRulesConfig = DEFAULT_SCORING_CONFIG
): {
  seededDonations: Donation[];
  seededAllocations: Record<string, MonthlyAllocation>;
} {
  const baseDonations: Donation[] = INITIAL_DONATIONS.map((d) => ({
    ...d,
    restrictionType: 'unrestricted',
    allocatedAmount: 0,
    remainingAmount: d.amount,
  }));

  const receivedTotal = baseDonations
    .filter((d) => d.status === 'received')
    .reduce((sum, d) => sum + d.amount, 0);

  const octDraft = generateMonthlyAllocationProposal({
    period: '2026-10',
    periodLabel: 'أكتوبر 2026',
    batchTitle: 'كفالات أكتوبر 2026',
    cycleType: 'regular',
    periodDate: '2026-10-15',
    executionDate: '2026-10-15',
    coverageMonths: 1,
    cases: seededCases,
    donations: baseDonations,
    customTotalBudget: receivedTotal,
    config,
  });

  const octAllocatedTotal = octDraft.summary.totalAllocated;
  const remainingTreasuryAfterOct = Math.max(0, receivedTotal - octAllocatedTotal);

  // خصم إجمالي دورة أكتوبر المعتمدة من التبرعات المستلمة في الخزينة الموحدة بالتتابع
  let remainingToDeduct = octAllocatedTotal;
  const seededDonations = baseDonations.map((d) => {
    if (d.status !== 'received' || remainingToDeduct <= 0) return d;
    const deduct = Math.min(remainingToDeduct, d.amount);
    remainingToDeduct -= deduct;
    return {
      ...d,
      allocatedAmount: deduct,
      remainingAmount: Math.max(0, d.amount - deduct),
    };
  });

  const octApproved: MonthlyAllocation = {
    ...octDraft,
    items: octDraft.items.map((item) =>
      item.caseId === 'case-05'
        ? { ...item, deliveredDate: SEED_CASE_05_DELIVERED_DATE }
        : item
    ),
    status: 'approved',
    generatedDate: '2026-10-14T10:00:00.000Z',
    approvedDate: '2026-10-15 11:00',
    approvedBy: 'أ. أحمد الجزار (رئيس المبادرة)',
    sessionMinutesNumber: 'محضر رقم 10/2026-إد',
    sessionMinutesDate: '2026-10-14',
    treasuryDeduction: {
      approvedUnrestricted: octAllocatedTotal,
      approvedRestricted: 0,
      totalDeducted: octAllocatedTotal,
      carriedOverSurplus: remainingTreasuryAfterOct,
      nextPeriod: '2026-11',
      nextPeriodLabel: 'كفالات نوفمبر 2026',
    },
  };

  const novDraft = generateMonthlyAllocationProposal({
    period: '2026-11',
    periodLabel: 'نوفمبر 2026',
    batchTitle: 'كفالات نوفمبر 2026',
    cycleType: 'regular',
    periodDate: '2026-11-15',
    executionDate: '2026-11-15',
    coverageMonths: 1,
    cases: seededCases,
    donations: seededDonations,
    customTotalBudget: remainingTreasuryAfterOct,
    config,
    carriedOverFromPreviousPeriod: {
      previousPeriod: '2026-10',
      previousPeriodLabel: 'كفالات أكتوبر 2026',
      carriedOverAmount: remainingTreasuryAfterOct,
    },
  });
  novDraft.generatedDate = '2026-11-14T10:00:00.000Z';
  novDraft.sessionMinutesNumber = 'محضر رقم 11/2026-إد';
  novDraft.sessionMinutesDate = '2026-11-14';

  return {
    seededDonations,
    seededAllocations: {
      '2026-10': octApproved,
      '2026-11': novDraft,
    },
  };
}
