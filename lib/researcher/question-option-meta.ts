import type { LucideIcon } from 'lucide-react';
import { Banknote, HeartPulse, Users } from 'lucide-react';
import { AidReason, PriorityLevel } from '@/types/field-case';

export interface OptionDisplayMeta {
  icon?: LucideIcon;
  description?: string;
}

export const SHORT_ICON_OPTIONS_LIMIT = 5;

export const MULTI_OPTION_META: Record<string, OptionDisplayMeta> = {
  [AidReason.Orphans]: {
    icon: Users,
    description: 'أسرة فقدت العائل',
  },
  [AidReason.Disease]: {
    icon: HeartPulse,
    description: 'مرض يحتاج علاج أو دواء',
  },
  [AidReason.Poor]: {
    icon: Banknote,
    description: 'دخل لا يكفي المعيشة',
  },
};

export interface ResearcherPriorityMeta {
  level: PriorityLevel;
  label: string;
  description: string;
}

export const RESEARCHER_PRIORITY_OPTIONS: ReadonlyArray<ResearcherPriorityMeta> = [
  {
    level: 1,
    label: '1 — مستقرة',
    description: 'وضعها مستقر، وممكن تحتاج دعم موسمي بسيط',
  },
  {
    level: 2,
    label: '2 — منخفضة',
    description: 'دخلها قريب من مصاريفها الأساسية وبتحتاج مساندة خفيفة',
  },
  {
    level: 3,
    label: '3 — متوسطة',
    description: 'محتاجة متابعة ودعم شهري جزئي',
  },
  {
    level: 4,
    label: '4 — عاجلة',
    description: 'عندها عجز شهري واضح أو مصاريف علاج مستمرة',
  },
  {
    level: 5,
    label: '5 — حرجة جداً',
    description: 'حالة طارئة محتاجة تدخل فوري (أيتام أو مرض شديد)',
  },
];

export function getMultiSelectHelperText(questionId: string): string {
  if (questionId === 'aid_reasons') return 'يمكنك اختيار أكثر من سبب';
  return 'يمكنك اختيار أكثر من إجابة';
}

export function shouldShowOptionIcons(optionsCount: number): boolean {
  return optionsCount > 0 && optionsCount <= SHORT_ICON_OPTIONS_LIMIT;
}

export function getOptionMeta(optionLabel: string, optionsCount: number): OptionDisplayMeta | undefined {
  if (!shouldShowOptionIcons(optionsCount)) return undefined;
  return MULTI_OPTION_META[optionLabel];
}
