export type CanonicalCaseStatus =
  | 'draft'
  | 'pending_review'
  | 'needs_revision'
  | 'approved'
  | 'needs_update'
  | 'deleted';

export interface CaseStatusMeta {
  id: CanonicalCaseStatus;
  label: string;
  description: string;
  colorClassName: string;
  badgeClassName: string;
}

export const CASE_STATUS_META: Record<CanonicalCaseStatus, CaseStatusMeta> = {
  draft: {
    id: 'draft',
    label: 'مسودة',
    description: 'حالة مسجلة قيد تجهيز واستكمال البحث الميداني قبل إرسالها للاعتماد.',
    colorClassName: 'bg-slate-100 text-slate-500',
    badgeClassName:
      'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-500',
  },
  pending_review: {
    id: 'pending_review',
    label: 'قيد المراجعة',
    description: 'تم إرسال تقرير البحث الميداني وهي الآن بانتظار مراجعة واعتماد الإدارة.',
    colorClassName: 'bg-slate-100 text-slate-700',
    badgeClassName:
      'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700',
  },
  needs_revision: {
    id: 'needs_revision',
    label: 'استكمال البيانات',
    description: 'أعادت الإدارة الملف للباحث الميداني لاستيفاء نواقص أو توضيح ملاحظات محددة.',
    colorClassName: 'bg-amber-50 text-amber-700',
    badgeClassName:
      'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700',
  },
  approved: {
    id: 'approved',
    label: 'معتمدة',
    description: 'حالة معتمدة رسمياً ومؤهلة للإدراج في كشوف الصرف والمساعدات.',
    colorClassName: 'bg-[var(--brand-tint)] text-[var(--brand-primary)]',
    badgeClassName:
      'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--brand-tint)] text-[var(--brand-primary)]',
  },
  needs_update: {
    id: 'needs_update',
    label: 'تحديث البيانات',
    description: 'حالة معتمدة حلّ موعد تحديث بياناتها الدوري (بعد مرور 180 يوماً على آخر بحث).',
    colorClassName: 'bg-amber-50 text-amber-700',
    badgeClassName:
      'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700',
  },
  deleted: {
    id: 'deleted',
    label: 'محذوفة',
    description: 'حالة مستبعدة أو مغلقة لعدم انطباق شروط الاستحقاق أو زوال سبب الاحتياج.',
    colorClassName: 'bg-rose-50 text-rose-700',
    badgeClassName:
      'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700',
  },
};

export const CANONICAL_CASE_STATUS_OPTIONS: Array<{
  value: CanonicalCaseStatus;
  label: string;
  description: string;
}> = [
  {
    value: 'draft',
    label: CASE_STATUS_META.draft.label,
    description: CASE_STATUS_META.draft.description,
  },
  {
    value: 'pending_review',
    label: CASE_STATUS_META.pending_review.label,
    description: CASE_STATUS_META.pending_review.description,
  },
  {
    value: 'needs_revision',
    label: CASE_STATUS_META.needs_revision.label,
    description: CASE_STATUS_META.needs_revision.description,
  },
  {
    value: 'approved',
    label: CASE_STATUS_META.approved.label,
    description: CASE_STATUS_META.approved.description,
  },
  {
    value: 'needs_update',
    label: CASE_STATUS_META.needs_update.label,
    description: CASE_STATUS_META.needs_update.description,
  },
  {
    value: 'deleted',
    label: CASE_STATUS_META.deleted.label,
    description: CASE_STATUS_META.deleted.description,
  },
];

export function normalizeCaseStatus(
  status: string | undefined | null,
  isVisitOverdue?: boolean
): CanonicalCaseStatus {
  switch (status) {
    case 'draft':
    case 'pending_field_research':
    case 'under_review':
    case 'مسودة':
      return 'draft';
    case 'pending_review':
    case 'pending_exception':
    case 'قيد المراجعة':
      return 'pending_review';
    case 'needs_revision':
    case 'استكمال البيانات':
      return 'needs_revision';
    case 'needs_update':
    case 'تحديث البيانات':
      return 'needs_update';
    case 'approved':
    case 'active_eligible':
    case 'active':
    case 'معتمدة':
      return isVisitOverdue ? 'needs_update' : 'approved';
    case 'deleted':
    case 'closed':
    case 'temporarily_suspended':
    case 'excluded_current_month':
    case 'محذوفة':
      return 'deleted';
    default:
      return 'draft';
  }
}

export function getCaseStatusMeta(
  status: string | undefined | null,
  isVisitOverdue?: boolean
): CaseStatusMeta {
  const canonical = normalizeCaseStatus(status, isVisitOverdue);
  return CASE_STATUS_META[canonical];
}

export const DEFAULT_DATA_UPDATE_INTERVAL_DAYS = 180;

export function getDataUpdateIntervalDays(config?: {
  dataUpdateIntervalDays?: number;
  overdueVisitMonths?: number;
}): number {
  if (
    typeof config?.dataUpdateIntervalDays === 'number' &&
    config.dataUpdateIntervalDays > 0
  ) {
    return Math.round(config.dataUpdateIntervalDays);
  }
  if (
    typeof config?.overdueVisitMonths === 'number' &&
    config.overdueVisitMonths > 0
  ) {
    return Math.round(config.overdueVisitMonths * 30);
  }
  return DEFAULT_DATA_UPDATE_INTERVAL_DAYS;
}

export function formatCaseCountArabic(count: number): string {
  const safeCount = Math.max(0, Math.round(count));
  if (safeCount === 1) return 'حالة واحدة';
  if (safeCount === 2) return 'حالتان';
  if (safeCount >= 3 && safeCount <= 10) return `${safeCount} حالات`;
  return `${safeCount} حالة`;
}

export interface NextCaseLifecycleAction {
  hasApprovedCase: boolean;
  approvedCount: number;
  targetStatus: CanonicalCaseStatus | null;
  count: number;
  description: string;
  actionLabel: string;
}

export function getNextCaseLifecycleAction(
  cases: Array<{ status?: string | null; isVisitOverdue?: boolean }>
): NextCaseLifecycleAction {
  const statusCounts: Record<CanonicalCaseStatus, number> = {
    approved: 0,
    pending_review: 0,
    needs_revision: 0,
    needs_update: 0,
    draft: 0,
    deleted: 0,
  };

  for (const c of cases) {
    const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
    if (canonical !== 'deleted') {
      statusCounts[canonical] += 1;
    }
  }

  const approvedCount = statusCounts.approved;
  const hasApprovedCase = approvedCount > 0;

  if (statusCounts.pending_review > 0) {
    const count = statusCounts.pending_review;
    return {
      hasApprovedCase,
      approvedCount,
      targetStatus: 'pending_review',
      count,
      description:
        count === 2
          ? `${formatCaseCountArabic(count)} بانتظار مراجعتك واعتمادهما`
          : `${formatCaseCountArabic(count)} بانتظار مراجعتك واعتمادها`,
      actionLabel: 'فحص واعتماد',
    };
  }

  if (statusCounts.needs_revision > 0) {
    const count = statusCounts.needs_revision;
    return {
      hasApprovedCase,
      approvedCount,
      targetStatus: 'needs_revision',
      count,
      description: `${formatCaseCountArabic(count)} بانتظار استكمال الباحث`,
      actionLabel: 'متابعة التعديل',
    };
  }

  if (statusCounts.needs_update > 0) {
    const count = statusCounts.needs_update;
    return {
      hasApprovedCase,
      approvedCount,
      targetStatus: 'needs_update',
      count,
      description:
        count === 2
          ? `${formatCaseCountArabic(count)} تحتاجان تحديث البيانات`
          : `${formatCaseCountArabic(count)} تحتاج تحديث البيانات`,
      actionLabel: 'متابعة التحديث',
    };
  }

  if (statusCounts.draft > 0) {
    const count = statusCounts.draft;
    return {
      hasApprovedCase,
      approvedCount,
      targetStatus: 'draft',
      count,
      description: `${formatCaseCountArabic(count)} بانتظار إتمام البحث الميداني`,
      actionLabel: 'متابعة البحث',
    };
  }

  return {
    hasApprovedCase,
    approvedCount,
    targetStatus: null,
    count: 0,
    description: 'تأهيل أول أسرة في سجل الحالات',
    actionLabel: 'تسجيل حالة',
  };
}
