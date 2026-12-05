import React from 'react';
import {
  HandCoins,
  HeartPulse,
  Home,
  Package,
  Pill,
  Scale,
  Shirt,
  ShoppingBasket,
  Wrench,
} from 'lucide-react';
import type {
  FinancialSupportPackageOption,
  InKindSupportPackageOption,
  RequestedAidKind,
} from '@/types';

export interface SupportPackageCardItem {
  value: string;
  description: string;
  icon: React.ReactNode;
}

export const FINANCIAL_PACKAGE_CARDS: Array<{
  value: FinancialSupportPackageOption;
  description: string;
  icon: React.ReactNode;
}> = [
  {
    value: 'مساعدة نقدية شهرية',
    description: 'معاش دوري لسد العجز المعيشي',
    icon: <HandCoins size={18} />,
  },
  {
    value: 'سداد ديون / فك كرب',
    description: 'تسوية مديونيات معيشية موثقة',
    icon: <Scale size={18} />,
  },
  {
    value: 'كفالة علاجية نقدية',
    description: 'مخصص مالي دوري للأدوية والفحوصات',
    icon: <HeartPulse size={18} />,
  },
  {
    value: 'مساهمة تجهيز سكن / زواج',
    description: 'دعم نقدي لتأثيث أو تزويج أيتام',
    icon: <Home size={18} />,
  },
];

export const IN_KIND_PACKAGE_CARDS: Array<{
  value: InKindSupportPackageOption;
  description: string;
  icon: React.ReactNode;
}> = [
  {
    value: 'كرتونة ومواد غذائية',
    description: 'دعم تمويني ولحوم دورية أو موسمية',
    icon: <ShoppingBasket size={18} />,
  },
  {
    value: 'أجهزة وتجهيز منزلي',
    description: 'ثلاجة، غسالة، بوتاجاز، أسِرة',
    icon: <Package size={18} />,
  },
  {
    value: 'ترميم وتسقيف سكن',
    description: 'عزل أسقف، بناء جدران، أبواب وشبابيك',
    icon: <Wrench size={18} />,
  },
  {
    value: 'أدوية ومستلزمات طبية عينية',
    description: 'توفير علاج مباشر أو أجهزة تعويضية',
    icon: <Pill size={18} />,
  },
  {
    value: 'كسوة وبطاطين موسمية',
    description: 'ملابس مدارس، كسوة عيد، بطاطين شتاء',
    icon: <Shirt size={18} />,
  },
];

export const FINANCIAL_PACKAGE_VALUE_SET = new Set<string>(
  FINANCIAL_PACKAGE_CARDS.map((item) => item.value)
);

export const IN_KIND_PACKAGE_VALUE_SET = new Set<string>(
  IN_KIND_PACKAGE_CARDS.map((item) => item.value)
);

export const ALL_PRESET_PACKAGE_VALUES = new Set<string>([
  ...FINANCIAL_PACKAGE_VALUE_SET,
  ...IN_KIND_PACKAGE_VALUE_SET,
]);

export function getPresetPackageCards(aidKind: RequestedAidKind | ''): SupportPackageCardItem[] {
  if (aidKind === 'مادية') return FINANCIAL_PACKAGE_CARDS;
  if (aidKind === 'عينية') return IN_KIND_PACKAGE_CARDS;
  return [];
}
