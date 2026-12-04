import type {
  BreadwinnerEducationLevel,
  BreadwinnerMaritalStatus,
  BreadwinnerWorkAbility,
  ChildEducationStatus,
  ChildWorkStatus,
  HealthCoverageType,
  HousingUtilityOption,
  NeedReasonCategory,
  PayoutScheduleType,
  RelativeEducationLevel,
  RelativeRelationType,
  RequestedAidKind,
  SupportPackageOption,
  SurveyAssetCategory,
  SurveyHousingType,
  SurveyPriorityRating,
} from '@/types';
import {
  ASSET_CATEGORY_OPTIONS,
  BREADWINNER_EDUCATION_OPTIONS,
  BREADWINNER_WORK_OPTIONS,
  CHILD_EDUCATION_OPTIONS,
  CHILD_WORK_OPTIONS,
  HEALTH_COVERAGE_OPTIONS,
  HOUSING_TYPE_OPTIONS,
  HOUSING_UTILITY_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  PAYOUT_SCHEDULE_OPTIONS,
  RELATIVE_EDUCATION_OPTIONS,
  RELATIVE_RELATION_OPTIONS,
} from './survey-constants';

export const cleanSurveyStr = (raw?: unknown): string => String(raw ?? '').trim();

export function normalizeMaritalStatus(
  raw?: string,
  fallback: BreadwinnerMaritalStatus = 'متزوج/ة'
): BreadwinnerMaritalStatus {
  const v = cleanSurveyStr(raw);
  if (!v) return fallback;
  if ((MARITAL_STATUS_OPTIONS as string[]).includes(v)) return v as BreadwinnerMaritalStatus;
  if (v.includes('مهجور') || v.includes('منفصل')) return 'منفصل/ة';
  if (v.includes('أرمل')) return 'أرمل/ة';
  if (v.includes('مطلق')) return 'مطلق/ة';
  if (v.includes('أعزب') || v.includes('عزباء')) return 'أعزب/عزباء';
  if (v.includes('متزوج')) return 'متزوج/ة';
  return fallback;
}

export function normalizeBreadwinnerEducation(
  raw?: string,
  fallback: BreadwinnerEducationLevel = 'ثانوي / دبلوم'
): BreadwinnerEducationLevel {
  const v = cleanSurveyStr(raw);
  if (!v) return fallback;
  if ((BREADWINNER_EDUCATION_OPTIONS as string[]).includes(v)) return v as BreadwinnerEducationLevel;
  if (v === 'أمي' || v === 'أمية' || v.includes('لا يقرأ')) return 'لا يقرأ ولا يكتب';
  if (v.includes('يقرأ ويكتب')) return 'يقرأ ويكتب';
  if (v.includes('ابتدائي')) return 'ابتدائي';
  if (v.includes('إعدادي')) return 'إعدادي';
  if (v === 'فوق متوسط' || v.includes('معهد')) return 'معهد فوق متوسط';
  if (v === 'متوسط' || v.includes('ثانوي') || v.includes('دبلوم')) return 'ثانوي / دبلوم';
  if (v.includes('جامع')) return 'جامعي';
  return fallback;
}

export function normalizeChildEducation(
  raw?: string,
  fallback: ChildEducationStatus = 'ابتدائي'
): ChildEducationStatus {
  const v = cleanSurveyStr(raw);
  if (!v) return fallback;
  if ((CHILD_EDUCATION_OPTIONS as string[]).includes(v)) return v as ChildEducationStatus;
  if (v === 'غير ملتحق' || v.includes('أقل من سن')) return 'أقل من سن الدراسة';
  if (v.includes('حضانة') || v.includes('رياض أطفال')) return 'حضانة';
  if (v.includes('ابتدائي')) return 'ابتدائي';
  if (v.includes('إعدادي')) return 'إعدادي';
  if (v.includes('ثانوي') || v.includes('دبلوم') || v === 'متوسط') return 'ثانوي / دبلوم';
  if (v.includes('جامع')) return 'جامعي';
  if (v === 'أنهى تعليمه' || v.includes('خريج')) return 'خريج';
  if (v === 'متسرب من التعليم' || v === 'لا يدرس' || v.includes('منقطع')) return 'منقطع عن الدراسة';
  return fallback;
}

export function normalizeRelativeEducation(
  raw?: string,
  fallback: RelativeEducationLevel = 'لا يقرأ ولا يكتب'
): RelativeEducationLevel {
  const v = cleanSurveyStr(raw);
  if (!v) return fallback;
  if ((RELATIVE_EDUCATION_OPTIONS as string[]).includes(v)) return v as RelativeEducationLevel;
  if (v === 'طالب' || v.includes('طالب حالياً')) return 'طالب حالياً';
  return normalizeBreadwinnerEducation(v, 'لا يقرأ ولا يكتب');
}

export function normalizeWorkAbility(
  raw?: string,
  fallback: BreadwinnerWorkAbility = 'قادر ويعمل بشكل غير منتظم'
): BreadwinnerWorkAbility {
  const v = cleanSurveyStr(raw);
  if (!v) return fallback;
  if ((BREADWINNER_WORK_OPTIONS as string[]).includes(v)) return v as BreadwinnerWorkAbility;
  if (v.includes('دائم') || v === 'قادر على العمل' || v === 'قادر ويعمل') return 'قادر ويعمل بشكل دائم';
  if (v.includes('غير منتظم') || v.includes('جزئياً') || v.includes('يومية')) return 'قادر ويعمل بشكل غير منتظم';
  if (v.includes('غير قادر') || v.includes('عاجز')) return 'غير قادر على العمل';
  if (v.includes('لا يعمل') || v.includes('قادر ولا يعمل')) return 'لا يعمل';
  return fallback;
}

export function normalizeChildWorkStatus(
  raw?: string,
  fallback: ChildWorkStatus = 'لا يعمل'
): ChildWorkStatus {
  const v = cleanSurveyStr(raw);
  if (!v) return fallback;
  if ((CHILD_WORK_OPTIONS as string[]).includes(v)) return v as ChildWorkStatus;
  if (v.includes('متقطع') || v.includes('يومية')) return 'يعمل بشكل متقطع / يومية';
  if (v === 'يعمل' || v.includes('دائم')) return 'يعمل بشكل دائم';
  return 'لا يعمل';
}

export function normalizeHealthCoverage(
  raw?: string,
  fallback: HealthCoverageType = 'غير مؤمن عليه'
): HealthCoverageType {
  const v = cleanSurveyStr(raw);
  if (!v) return fallback;
  if ((HEALTH_COVERAGE_OPTIONS as string[]).includes(v)) return v as HealthCoverageType;
  if (v.includes('نفقة الدولة')) return 'علاج على نفقة الدولة';
  if (v.includes('خاص') || v.includes('نقابة')) return 'تأمين خاص / نقابة';
  if (v === 'تأمين صحي' || v.includes('حكومي')) return 'تأمين صحي حكومي';
  if (v.includes('لا يوجد') || v.includes('غير مؤمن')) return 'غير مؤمن عليه';
  return fallback;
}

export function normalizeHousingType(
  raw?: string,
  fallback: SurveyHousingType = 'إيجار جديد'
): SurveyHousingType {
  const v = cleanSurveyStr(raw);
  if (!v) return fallback;
  if ((HOUSING_TYPE_OPTIONS as string[]).includes(v)) return v as SurveyHousingType;
  if (v.includes('ملك')) return 'ملك';
  if (v.includes('قديم')) return 'إيجار قديم';
  if (v.includes('استضافة')) return 'استضافة مجانية';
  if (v === 'لا يوجد') return 'لا يوجد';
  return fallback;
}

export function normalizeRelativeRelation(
  raw?: string,
  fallback: RelativeRelationType = 'قريب آخر'
): RelativeRelationType {
  const v = cleanSurveyStr(raw);
  if (!v) return fallback;
  if ((RELATIVE_RELATION_OPTIONS as string[]).includes(v)) return v as RelativeRelationType;
  if (v === 'أب' || v.includes('الأب')) return 'الأب';
  if (v === 'أم' || v.includes('الأم')) return 'الأم';
  if (v === 'أخ' || v.includes('الأخ')) return 'الأخ';
  if (v === 'أخت' || v.includes('الأخت')) return 'الأخت';
  if (v.includes('حماة')) return 'الحماة';
  return fallback;
}

export function normalizeAssets(raw?: unknown[]): SurveyAssetCategory[] {
  if (!Array.isArray(raw) || raw.length === 0) return ['لا يوجد'];
  const valid = raw
    .map((item) => cleanSurveyStr(item))
    .filter((item): item is SurveyAssetCategory =>
      (ASSET_CATEGORY_OPTIONS as string[]).includes(item)
    );
  return valid.length > 0 ? valid : ['لا يوجد'];
}

export function canonicalizeNeedReasonLabel(raw?: unknown): string {
  const v = cleanSurveyStr(raw);
  if (!v) return '';
  if (
    v === 'غارمون' ||
    v === 'غارمات' ||
    v === 'ديون' ||
    v === 'غارمات / ديون' ||
    v === 'غارمون / ديون'
  ) {
    return 'غارمات وديون';
  }
  if (v === 'عرض') {
    return 'ظروف طارئة / كوارث';
  }
  return v;
}

export function normalizeNeedReasons(raw?: unknown[]): NeedReasonCategory[] {
  if (!Array.isArray(raw) || raw.length === 0) return ['فقراء'];
  const cleaned = Array.from(
    new Set(raw.map((r) => canonicalizeNeedReasonLabel(r)).filter(Boolean))
  );
  return cleaned.length > 0 ? cleaned : ['فقراء'];
}

export function normalizeHousingUtilities(raw?: unknown[]): HousingUtilityOption[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const allowed = new Set<string>(HOUSING_UTILITY_OPTIONS.map((o) => o.value));
  return Array.from(
    new Set(
      raw
        .map((item) => cleanSurveyStr(item))
        .filter((item): item is HousingUtilityOption => allowed.has(item))
    )
  );
}

export function normalizeSupportPackages(raw?: unknown[]): SupportPackageOption[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  return Array.from(
    new Set(raw.map((item) => cleanSurveyStr(item)).filter(Boolean))
  );
}

export function normalizePayoutSchedule(
  raw?: string,
  fallback: PayoutScheduleType = 'بشكل دوري'
): PayoutScheduleType {
  const v = cleanSurveyStr(raw);
  if ((PAYOUT_SCHEDULE_OPTIONS as string[]).includes(v)) return v as PayoutScheduleType;
  if (v.includes('مرة')) return 'مرة واحدة';
  return fallback;
}

export function normalizeAidKind(raw?: string): RequestedAidKind {
  return cleanSurveyStr(raw) === 'عينية' ? 'عينية' : 'مادية';
}

export function normalizePriorityRating(raw?: unknown): SurveyPriorityRating {
  const n = Number(raw);
  if (n >= 5) return 5;
  if (n === 4) return 4;
  if (n === 3) return 3;
  if (n === 2) return 2;
  if (n === 1) return 1;
  return 4;
}
