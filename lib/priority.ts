import type { NumericPriorityLevel } from '@/types';

export interface PriorityMeta {
  level: NumericPriorityLevel;
  shortLabel: string;
  badgeText: string;
  headerBadgeText: string;
  badgeClassName: string;
  dotClassName: string;
  tableTextClassName: string;
}

export const PRIORITY_1_TO_5_LABELS: Record<NumericPriorityLevel, string> = {
  5: 'حرجة جداً',
  4: 'عالية',
  3: 'متوسطة',
  2: 'منخفضة',
  1: 'مستقرة',
};

const BASE_BADGE_CLASSES =
  'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium select-none border tracking-tight tabular-nums whitespace-nowrap';

export const PRIORITY_META: Record<NumericPriorityLevel, PriorityMeta> = {
  5: {
    level: 5,
    shortLabel: PRIORITY_1_TO_5_LABELS[5],
    badgeText: `أولوية 5 · ${PRIORITY_1_TO_5_LABELS[5]}`,
    headerBadgeText: `أولوية 5 — ${PRIORITY_1_TO_5_LABELS[5]}`,
    badgeClassName: `${BASE_BADGE_CLASSES} bg-rose-50/70 text-rose-700 border-rose-200/80`,
    dotClassName: 'w-1.5 h-1.5 rounded-full shrink-0 bg-rose-600',
    tableTextClassName: 'text-rose-600 font-semibold',
  },
  4: {
    level: 4,
    shortLabel: PRIORITY_1_TO_5_LABELS[4],
    badgeText: `أولوية 4 · ${PRIORITY_1_TO_5_LABELS[4]}`,
    headerBadgeText: `أولوية 4 — ${PRIORITY_1_TO_5_LABELS[4]}`,
    badgeClassName: `${BASE_BADGE_CLASSES} bg-amber-50/70 text-amber-700 border-amber-200/80`,
    dotClassName: 'w-1.5 h-1.5 rounded-full shrink-0 bg-amber-600',
    tableTextClassName: 'text-slate-600 font-medium',
  },
  3: {
    level: 3,
    shortLabel: PRIORITY_1_TO_5_LABELS[3],
    badgeText: `أولوية 3 · ${PRIORITY_1_TO_5_LABELS[3]}`,
    headerBadgeText: `أولوية 3 — ${PRIORITY_1_TO_5_LABELS[3]}`,
    badgeClassName: `${BASE_BADGE_CLASSES} bg-sky-50/70 text-sky-700 border-sky-200/80`,
    dotClassName: 'w-1.5 h-1.5 rounded-full shrink-0 bg-sky-600',
    tableTextClassName: 'text-slate-500 font-normal',
  },
  2: {
    level: 2,
    shortLabel: PRIORITY_1_TO_5_LABELS[2],
    badgeText: `أولوية 2 · ${PRIORITY_1_TO_5_LABELS[2]}`,
    headerBadgeText: `أولوية 2 — ${PRIORITY_1_TO_5_LABELS[2]}`,
    badgeClassName: `${BASE_BADGE_CLASSES} bg-slate-50 text-slate-600 border-slate-200/80`,
    dotClassName: 'w-1.5 h-1.5 rounded-full shrink-0 bg-slate-400',
    tableTextClassName: 'text-slate-500 font-normal',
  },
  1: {
    level: 1,
    shortLabel: PRIORITY_1_TO_5_LABELS[1],
    badgeText: `أولوية 1 · ${PRIORITY_1_TO_5_LABELS[1]}`,
    headerBadgeText: `أولوية 1 — ${PRIORITY_1_TO_5_LABELS[1]}`,
    badgeClassName: `${BASE_BADGE_CLASSES} bg-slate-50 text-slate-600 border-slate-200/80`,
    dotClassName: 'w-1.5 h-1.5 rounded-full shrink-0 bg-slate-400',
    tableTextClassName: 'text-slate-500 font-normal',
  },
};

export function normalizePriorityLevel(level: number | undefined | null): NumericPriorityLevel {
  if (typeof level !== 'number' || !Number.isFinite(level)) return 1;
  const rounded = Math.round(level);
  if (rounded >= 5) return 5;
  if (rounded <= 1) return 1;
  return rounded as NumericPriorityLevel;
}

export function getPriorityMeta(level: number | undefined | null): PriorityMeta {
  return PRIORITY_META[normalizePriorityLevel(level)];
}
