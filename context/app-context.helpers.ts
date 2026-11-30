import {
  BeneficiaryCase,
  Donation,
  MonthlyAllocation,
  ScoringRulesConfig,
  AppUserRole,
  UserSessionProfile,
  ResearcherProfile,
} from '@/types';
import { SEED_CASE_05_DELIVERY_PROOF } from '@/lib/delivery-proof-helpers';
import {
  INITIAL_CASES,
  INITIAL_DONATIONS,
  INITIAL_RESEARCHERS,
} from '@/data/initial-mock-data';
import {
  DEFAULT_SCORING_CONFIG,
  checkVisitOverdueStatus,
  getDataUpdateIntervalDays,
} from '@/services/scoring-engine';
import { generateMonthlyAllocationProposal } from '@/services/allocation-engine';
import { normalizeCaseResearcher } from '@/lib/researcher-relations';
import { normalizeCaseStatus } from '@/lib/case-status';

export function normalizeCaseWithLifecycle(
  c: BeneficiaryCase,
  config: ScoringRulesConfig = DEFAULT_SCORING_CONFIG
): BeneficiaryCase {
  const intervalDays = getDataUpdateIntervalDays(config);
  const rawCanonical =
    String(c.status) === 'pending_exception' &&
    c.vulnerability?.exceptionApproved
      ? 'approved'
      : normalizeCaseStatus(c.status, c.isVisitOverdue);

  if (rawCanonical === 'approved' || rawCanonical === 'needs_update') {
    const visitCheck = checkVisitOverdueStatus(c.lastVisitDate, intervalDays);
    const isOverdue = Boolean(c.lastVisitDate) && visitCheck.isOverdue;
    return normalizeCaseResearcher({
      ...c,
      status: isOverdue ? 'needs_update' : 'approved',
      isVisitOverdue: isOverdue,
    });
  }

  return normalizeCaseResearcher({
    ...c,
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
      'cases-review',
      'research',
      'researcher-profile',
      'researcher-guide',
      'donations',
      'fast-track',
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
    allowedTabs: ['dashboard', 'donations', 'fast-track', 'allocation', 'reports'],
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
  CASES: 'ehsan_cases_v4',
  DONATIONS: 'ehsan_donations_v4',
  VISITS: 'ehsan_visits_v4',
  ALLOCATIONS: 'ehsan_allocations_v4',
  AUDIT: 'ehsan_audit_v4',
  SCORING: 'ehsan_scoring_v4',
  SHARIA_CATEGORIES: 'ehsan_sharia_categories_v1',
  CHRONIC_DISEASES: 'ehsan_chronic_diseases_v1',
  FAST_TRACK_ORDERS: 'ehsan_fast_track_orders_v1',
  CASE_NOTES: 'ehsan_case_notes_v1',
  RESEARCHERS: 'ehsan_researchers_v1',
  RESEARCHER_PROFILES: 'ehsan_researcher_profiles_v1',
  DELIVERED_CUSTODY: 'ehsan_delivered_custody_v1',
  DELIVERY_PROOFS: 'ehsan_delivery_proofs_v1',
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
        ? { ...item, deliveryProof: SEED_CASE_05_DELIVERY_PROOF }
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
