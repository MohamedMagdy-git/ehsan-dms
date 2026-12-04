import type {
  BreadwinnerEducationLevel,
  BreadwinnerMaritalStatus,
  BreadwinnerWorkAbility,
  ChildEducationStatus,
  ChildWorkStatus,
  CoreNeedReasonCategory,
  DiseaseCategory12,
  HealthCoverageType,
  HousingUtilityOption,
  NeedReasonConfig,
  PayoutScheduleType,
  ReferralSourceConfig,
  RelativeEducationLevel,
  RelativeRelationType,
  RequestedAidKind,
  SupportPackageOption,
  SurveyAssetCategory,
  SurveyHousingType,
  SurveyPriorityRating,
} from '@/types';
import { APPROVED_DISEASE_CATEGORIES } from '@/types';

export type SurveyStepNumber = 1 | 2 | 3 | 4 | 5 | 6;

export interface SurveySectionStepMeta {
  id: SurveyStepNumber;
  shortTitle: string;
  fullTitle: string;
  subtitle: string;
}

/**
 * الأقسام الستة للاستمارة الموحدة (خالية من أي رموز تقنية أو ترقيم مكرر)
 */
export const UNIFIED_SURVEY_SECTIONS: SurveySectionStepMeta[] = [
  {
    id: 1,
    shortTitle: 'أسباب الاحتياج والبيانات الإدارية',
    fullTitle: 'أسباب الاحتياج والبيانات الإدارية',
    subtitle: 'أسباب طلب الدعم، الباحث المسؤول، وطريقة وصول الحالة',
  },
  {
    id: 2,
    shortTitle: 'بيانات عائل الأسرة',
    fullTitle: 'بيانات عائل الأسرة',
    subtitle: 'الهوية، الرقم القومي، الحالة الاجتماعية، التعليم، العمل، والحالة الصحية',
  },
  {
    id: 3,
    shortTitle: 'بيانات الأبناء',
    fullTitle: 'بيانات الأبناء',
    subtitle: 'بيانات الأبناء المقيمين، المرحلة التعليمية، العمل، والحالة الصحية',
  },
  {
    id: 4,
    shortTitle: 'أفراد آخرون مقيمون',
    fullTitle: 'أفراد آخرون مقيمون مع الأسرة',
    subtitle: 'الوالدان أو الأقارب المقيمون مع الأسرة وحالتهم الاجتماعية والصحية',
  },
  {
    id: 5,
    shortTitle: 'السكن والدخل والالتزامات',
    fullTitle: 'السكن والدخل والالتزامات والأملاك',
    subtitle: 'العنوان، الموقع الجغرافي، السكن، مصادر الدخل، الاغتراب، والديون',
  },
  {
    id: 6,
    shortTitle: 'التقييم ونظام الصرف',
    fullTitle: 'التقييم ونظام الصرف والأولوية',
    subtitle: 'نوع المساعدة، نظام الصرف، العجز الشهري المحسوب، وتصنيف الأولوية',
  },
];

export const CORE_NEED_REASON_OPTIONS: Array<{
  id: CoreNeedReasonCategory;
  label: string;
  description: string;
}> = [
  { id: 'أيتام', label: 'أيتام', description: 'أسرة فقدت العائل وبها أطفال قُصّر' },
  { id: 'أمراض', label: 'أمراض', description: 'مرض مزمن يحتاج علاجاً أو جراحة' },
  { id: 'فقراء', label: 'فقراء', description: 'دخل شهري لا يكفي الاحتياجات الأساسية' },
  { id: 'عجز كلي أو جزئي', label: 'عجز كلي أو جزئي', description: 'إعاقة أو عجز يعطل عن العمل' },
  { id: 'غارمات وديون', label: 'غارمات وديون', description: 'ديون معيشية مهددة للمساءلة القانونية' },
  { id: 'ظروف طارئة / كوارث', label: 'ظروف طارئة / كوارث', description: 'حريق، انهيار، أو وفاة مفاجئة' },
];

export const DEFAULT_NEED_REASON_CONFIGS: NeedReasonConfig[] = CORE_NEED_REASON_OPTIONS.map(
  (item, idx) => ({
    id: `nr-sys-${idx + 1}`,
    label: item.label,
    description: item.description,
    isActive: true,
    origin: 'system',
  })
);

export const DEFAULT_REFERRAL_SOURCE_PRESETS: string[] = [
  'ترشيح من المسجد',
  'متطوع',
  'مبادرة مجتمعية',
  'تقديم مباشر',
];

export const DEFAULT_REFERRAL_SOURCE_CONFIGS: ReferralSourceConfig[] =
  DEFAULT_REFERRAL_SOURCE_PRESETS.map((label, idx) => ({
    id: `ref-sys-${idx + 1}`,
    label,
    isActive: true,
    origin: 'system',
  }));

export const MARITAL_STATUS_OPTIONS: BreadwinnerMaritalStatus[] = [
  'متزوج/ة',
  'أرمل/ة',
  'مطلق/ة',
  'منفصل/ة',
  'أعزب/عزباء',
];

export const BREADWINNER_EDUCATION_OPTIONS: BreadwinnerEducationLevel[] = [
  'لا يقرأ ولا يكتب',
  'يقرأ ويكتب',
  'ابتدائي',
  'إعدادي',
  'ثانوي / دبلوم',
  'معهد فوق متوسط',
  'جامعي',
];

export const BREADWINNER_WORK_OPTIONS: BreadwinnerWorkAbility[] = [
  'قادر ويعمل بشكل دائم',
  'قادر ويعمل بشكل غير منتظم',
  'غير قادر على العمل',
  'لا يعمل',
];

export const CHILD_EDUCATION_OPTIONS: ChildEducationStatus[] = [
  'أقل من سن الدراسة',
  'حضانة',
  'ابتدائي',
  'إعدادي',
  'ثانوي / دبلوم',
  'جامعي',
  'خريج',
  'منقطع عن الدراسة',
];

export const CHILD_WORK_OPTIONS: ChildWorkStatus[] = [
  'لا يعمل',
  'يعمل بشكل دائم',
  'يعمل بشكل متقطع / يومية',
];

export const RELATIVE_RELATION_OPTIONS: RelativeRelationType[] = [
  'الأب',
  'الأم',
  'الأخ',
  'الأخت',
  'الحماة',
  'قريب آخر',
];

export const RELATIVE_EDUCATION_OPTIONS: RelativeEducationLevel[] = [
  ...BREADWINNER_EDUCATION_OPTIONS,
  'طالب حالياً',
];

export const RELATIVE_WORK_OPTIONS: BreadwinnerWorkAbility[] = BREADWINNER_WORK_OPTIONS;

export const DISEASE_CATEGORIES_12: DiseaseCategory12[] = [...APPROVED_DISEASE_CATEGORIES];

export const HEALTH_COVERAGE_OPTIONS: HealthCoverageType[] = [
  'تأمين صحي حكومي',
  'علاج على نفقة الدولة',
  'تأمين خاص / نقابة',
  'غير مؤمن عليه',
];

export const HOUSING_TYPE_OPTIONS: SurveyHousingType[] = [
  'ملك',
  'إيجار قديم',
  'إيجار جديد',
  'استضافة مجانية',
  'لا يوجد',
];

export const HOUSING_UTILITY_OPTIONS: Array<{
  value: HousingUtilityOption;
  description: string;
}> = [
  { value: 'مياه مستقلة', description: 'عداد مياه وصنبور خاص بالأسرة' },
  { value: 'كهرباء قانونية', description: 'عداد كارت أو قديم منتظم' },
  { value: 'غاز طبيعي', description: 'شبكة غاز موصلة للشقة' },
  { value: 'صرف صحي آمن', description: 'حمام موصول بشبكة عمومية' },
  { value: 'مرافق مشتركة / من الجيران', description: 'توصيلات عشوائية أو سحب من الغير' },
];

export const ASSET_CATEGORY_OPTIONS: SurveyAssetCategory[] = [
  'لا يوجد',
  'عقار',
  'أرض',
  'سيارة',
  'توك توك',
  'محل',
  'ماشية',
];

export const REQUESTED_AID_KIND_OPTIONS: RequestedAidKind[] = ['مادية', 'عينية'];

export const SUPPORT_PACKAGE_OPTIONS: Array<{
  value: SupportPackageOption;
  description: string;
}> = [
  { value: 'مساعدة نقدية شهرية', description: 'معاش دوري لسد العجز المعيشي' },
  { value: 'كفالة علاجية / أدوية', description: 'تحمل تكاليف علاج شهري أو عمليات' },
  { value: 'سداد ديون / فك كرب', description: 'تسوية مديونيات معيشية موثقة' },
  { value: 'تحسين سكن / تجهيز', description: 'تسقيف، ترميم، توصيل مرافق، أجهزة' },
  { value: 'كرتونة ومواد غذائية', description: 'دعم عيني تمويني دوري أو موسمي' },
];

export const PAYOUT_SCHEDULE_OPTIONS: PayoutScheduleType[] = ['مرة واحدة', 'بشكل دوري'];

export const PRIORITY_RATING_OPTIONS: Array<{
  value: SurveyPriorityRating;
  label: string;
  description: string;
}> = [
  { value: 1, label: '1 — مستقرة', description: 'احتياج بسيط أو دعم موسمي' },
  { value: 2, label: '2 — منخفضة', description: 'الدخل قريب من المصروفات الأساسية' },
  { value: 3, label: '3 — متوسطة', description: 'تحتاج متابعة ودعماً جزئياً' },
  { value: 4, label: '4 — عاجلة', description: 'عجز شهري أو عبء علاجي واضح' },
  { value: 5, label: '5 — حرجة جداً', description: 'تدخل فوري (أيتام أو مرض شديد أو عجز كلي)' },
];

export const SURVEY_TERM_LABELS = {
  payoutSchedule: 'نظام الصرف',
  monthlyDeficit: 'العجز الشهري المحسوب',
  monthlyDeficitDocsPrefix: 'العجز الشهري المحسوب:',
  defaultManagerName: 'أ. هبة الشامي',
  defaultReferralMethod: 'ترشيح من المسجد',
} as const;
