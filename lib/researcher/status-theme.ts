import type { LucideIcon } from 'lucide-react';
import {
  CheckCircle2,
  Clock,
  FileWarning,
  PenLine,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { CanonicalCaseStatus } from '@/lib/case-status';

export interface ResearcherStatusTheme {
  cardBg: string;
  filterBg: string;
  countText: string;
  labelText: string;
  activeRing: string;
  badgeClassName: string;
  helperText: string;
  icon: LucideIcon;
}

const BADGE_BASE =
  'inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border-0';

export const RESEARCHER_STATUS_THEME: Record<CanonicalCaseStatus, ResearcherStatusTheme> = {
  draft: {
    cardBg: 'bg-slate-100/80',
    filterBg: 'bg-slate-200/70',
    countText: 'text-slate-700',
    labelText: 'text-slate-500',
    activeRing: 'ring-slate-400/80',
    badgeClassName: `${BADGE_BASE} bg-slate-100/80 text-slate-500`,
    helperText: 'حالات لسه بتسجل بياناتها ومحفوظة عندك على الجهاز قبل ما تبعتها',
    icon: PenLine,
  },
  pending_review: {
    cardBg: 'bg-slate-200/75',
    filterBg: 'bg-slate-200',
    countText: 'text-slate-800',
    labelText: 'text-slate-700',
    activeRing: 'ring-slate-500/70',
    badgeClassName: `${BADGE_BASE} bg-slate-200/75 text-slate-700`,
    helperText: 'أبحاث خلصتها وبعتّها، ومستنية مراجعة واعتماد المدير',
    icon: Clock,
  },
  needs_revision: {
    cardBg: 'bg-amber-50',
    filterBg: 'bg-amber-100/85',
    countText: 'text-amber-900',
    labelText: 'text-amber-700',
    activeRing: 'ring-amber-500/80',
    badgeClassName: `${BADGE_BASE} bg-amber-50 text-amber-700`,
    helperText: 'حالات محتاجة تكمل فيها بيانات أو مستندات ناقصة وترجع تبعتها',
    icon: FileWarning,
  },
  approved: {
    cardBg: 'bg-[#F0F7F7]',
    filterBg: 'bg-[#E2EFEF]',
    countText: 'text-[#005756]',
    labelText: 'text-[#005756]',
    activeRing: 'ring-[#005756]',
    badgeClassName: `${BADGE_BASE} bg-[#F0F7F7] text-[#005756]`,
    helperText: 'حالات اتراجعت واتقبلت رسمياً وجاهزة لصرف المساعدة',
    icon: CheckCircle2,
  },
  needs_update: {
    cardBg: 'bg-amber-50/80',
    filterBg: 'bg-amber-100/75',
    countText: 'text-amber-900',
    labelText: 'text-amber-700',
    activeRing: 'ring-amber-500/80',
    badgeClassName: `${BADGE_BASE} bg-amber-50/80 text-amber-700`,
    helperText: 'حالات عدّى عليها وقت ومحتاجة زيارة متابعة لتحديث وضع الأسرة',
    icon: RefreshCw,
  },
  deleted: {
    cardBg: 'bg-rose-50/90',
    filterBg: 'bg-rose-100/75',
    countText: 'text-rose-900',
    labelText: 'text-rose-700',
    activeRing: 'ring-rose-400/80',
    badgeClassName: `${BADGE_BASE} bg-rose-50/90 text-rose-700`,
    helperText: 'حالات تم استبعادها أو إلغاؤها من السجل',
    icon: Trash2,
  },
};

export function getResearcherStatusTheme(status: CanonicalCaseStatus): ResearcherStatusTheme {
  return RESEARCHER_STATUS_THEME[status];
}
