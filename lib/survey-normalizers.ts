import type { UnifiedMobileSurveyData } from '@/types';
import { SURVEY_TERM_LABELS } from './survey-constants';
import {
  cleanSurveyStr,
  normalizeAidKind,
  normalizeAssets,
  normalizeBreadwinnerEducation,
  normalizeChildEducation,
  normalizeChildWorkStatus,
  normalizeHealthCoverage,
  normalizeHousingType,
  normalizeHousingUtilities,
  normalizeMaritalStatus,
  normalizeNeedReasons,
  normalizePayoutSchedule,
  normalizePriorityRating,
  normalizeRelativeEducation,
  normalizeRelativeRelation,
  normalizeSupportPackages,
  normalizeWorkAbility,
} from './survey-field-normalizers';

export * from './survey-field-normalizers';

export interface NormalizeSurveyOptions {
  preserveEmpty?: boolean;
}

const resolveOptionalBoolean = (val: unknown, preserveEmpty: boolean): boolean | null =>
  preserveEmpty && (val === null || val === undefined) ? null : Boolean(val);
const resolveField = <T,>(
  val: string | undefined,
  preserveEmpty: boolean,
  fn: (v?: string) => T
): T | '' => (preserveEmpty && !cleanSurveyStr(val) ? '' : fn(val));
const toIsoDate = (v: unknown) =>
  /^\d{4}-\d{2}-\d{2}/.test(cleanSurveyStr(v)) ? cleanSurveyStr(v).slice(0, 10) : '';
const toMemberGender = (v: unknown) => (v === 'ذكر' || v === 'أنثى' ? v : '');

/**
 * مطابقة وتوحيد استمارة كاملة مخزنة مسبقاً لضمان توافق الحالات القديمة مع القيم المصرية الحديثة
 */
export function normalizeMobileSurvey(
  raw: UnifiedMobileSurveyData,
  options: NormalizeSurveyOptions = {}
): UnifiedMobileSurveyData {
  const preserveEmpty = Boolean(options.preserveEmpty);
  const clone = JSON.parse(JSON.stringify(raw)) as UnifiedMobileSurveyData;
  const rawAid = cleanSurveyStr(clone.section6?.requestedAidKind);
  const aidKind =
    preserveEmpty && !rawAid ? '' : normalizeAidKind(clone.section6?.requestedAidKind);

  const normalizeOptionalAssets = () => {
    const rawAssets = clone.section5?.ownedAssets;
    if (preserveEmpty && (!Array.isArray(rawAssets) || rawAssets.length === 0)) {
      return [];
    }
    return normalizeAssets(rawAssets);
  };

  const normalizeOptionalReasons = () => {
    const rawReasons = clone.section1?.needReasons;
    if (preserveEmpty && (!Array.isArray(rawReasons) || rawReasons.length === 0)) {
      return [];
    }
    return normalizeNeedReasons(rawReasons);
  };

  return {
    section1: {
      ...clone.section1,
      needReasons: normalizeOptionalReasons(),
      caseManagerName: preserveEmpty
        ? cleanSurveyStr(clone.section1?.caseManagerName)
        : cleanSurveyStr(clone.section1?.caseManagerName) ||
          SURVEY_TERM_LABELS.defaultManagerName,
      visitorName: cleanSurveyStr(clone.section1?.visitorName),
      visitDate: preserveEmpty
        ? cleanSurveyStr(clone.section1?.visitDate)
        : cleanSurveyStr(clone.section1?.visitDate) ||
          new Date().toISOString().split('T')[0],
      referralMethod: preserveEmpty
        ? cleanSurveyStr(clone.section1?.referralMethod)
        : cleanSurveyStr(clone.section1?.referralMethod) ||
          SURVEY_TERM_LABELS.defaultReferralMethod,
    },
    section2: {
      ...clone.section2,
      birthDate: toIsoDate(clone.section2?.birthDate),
      gender: toMemberGender(clone.section2?.gender),
      age:
        clone.section2?.age === null || clone.section2?.age === undefined
          ? preserveEmpty
            ? null
            : 40
          : Number(clone.section2.age),
      maritalStatus: resolveField(clone.section2?.maritalStatus, preserveEmpty, normalizeMaritalStatus),
      educationLevel: resolveField(clone.section2?.educationLevel, preserveEmpty, normalizeBreadwinnerEducation),
      workAbility: resolveField(clone.section2?.workAbility, preserveEmpty, normalizeWorkAbility),
      medical: {
        ...clone.section2.medical,
        hasIllness: resolveOptionalBoolean(clone.section2?.medical?.hasIllness, preserveEmpty),
        healthCoverage: resolveField(clone.section2?.medical?.healthCoverage, preserveEmpty, normalizeHealthCoverage),
      },
    },
    section3: {
      hasChildren:
        preserveEmpty &&
        (clone.section3?.hasChildren === null || clone.section3?.hasChildren === undefined)
          ? null
          : Boolean(
              clone.section3?.hasChildren && (clone.section3?.children?.length || 0) > 0
            ),
      children: (clone.section3?.children || []).map((child) => ({
        ...child,
        birthDate: toIsoDate(child.birthDate),
        gender: toMemberGender(child.gender),
        age:
          child.age === null || child.age === undefined
            ? preserveEmpty
              ? null
              : 10
            : Number(child.age),
        educationStatus: resolveField(child.educationStatus, preserveEmpty, normalizeChildEducation),
        workStatus: resolveField(child.workStatus, preserveEmpty, normalizeChildWorkStatus),
        medical: {
          ...child.medical,
          hasIllness: resolveOptionalBoolean(child.medical?.hasIllness, preserveEmpty),
          healthCoverage: resolveField(child.medical?.healthCoverage, preserveEmpty, normalizeHealthCoverage),
        },
      })),
    },
    section4: {
      hasOtherRelatives:
        preserveEmpty &&
        (clone.section4?.hasOtherRelatives === null ||
          clone.section4?.hasOtherRelatives === undefined)
          ? null
          : Boolean(
              clone.section4?.hasOtherRelatives &&
                (clone.section4?.relatives?.length || 0) > 0
            ),
      relatives: (clone.section4?.relatives || []).map((rel) => ({
        ...rel,
        birthDate: toIsoDate(rel.birthDate),
        gender: toMemberGender(rel.gender),
        age:
          rel.age === null || rel.age === undefined
            ? preserveEmpty
              ? null
              : 35
            : Number(rel.age),
        relationToBreadwinner: resolveField(rel.relationToBreadwinner, preserveEmpty, normalizeRelativeRelation),
        maritalStatus: resolveField(rel.maritalStatus, preserveEmpty, (v) =>
          normalizeMaritalStatus(v, 'أرمل/ة')
        ),
        educationLevel: resolveField(rel.educationLevel, preserveEmpty, normalizeRelativeEducation),
        workAbility: resolveField(rel.workAbility, preserveEmpty, (v) =>
          normalizeWorkAbility(v, 'غير قادر على العمل')
        ),
        medical: {
          ...rel.medical,
          hasIllness: resolveOptionalBoolean(rel.medical?.hasIllness, preserveEmpty),
          healthCoverage: resolveField(rel.medical?.healthCoverage, preserveEmpty, normalizeHealthCoverage),
        },
      })),
    },
    section5: {
      ...clone.section5,
      housingType:
        preserveEmpty && !cleanSurveyStr(clone.section5?.housingType)
          ? ''
          : normalizeHousingType(clone.section5?.housingType),
      housingUtilities: normalizeHousingUtilities(clone.section5?.housingUtilities),
      hasExpatMember: resolveOptionalBoolean(clone.section5?.hasExpatMember, preserveEmpty),
      incomeSourceItems: Array.isArray(clone.section5?.incomeSourceItems)
        ? clone.section5.incomeSourceItems.map((item) => ({
            kind: item.kind,
            customLabel: item.customLabel ? cleanSurveyStr(item.customLabel) : undefined,
            monthlyAmount: Math.max(0, Number(item.monthlyAmount) || 0),
          }))
        : undefined,
      expenseItems: Array.isArray(clone.section5?.expenseItems)
        ? clone.section5.expenseItems.map((item) => ({
            kind: item.kind,
            monthlyAmount: Math.max(0, Number(item.monthlyAmount) || 0),
          }))
        : undefined,
      ownedAssets: normalizeOptionalAssets(),
      housingDocuments: Array.isArray(clone.section5?.housingDocuments)
        ? clone.section5.housingDocuments
            .filter((doc) => doc && typeof doc.name === 'string' && doc.name.trim())
            .map((doc, idx) => ({
              id: doc.id || `hd-${idx + 1}`,
              name: cleanSurveyStr(doc.name),
              size: typeof doc.size === 'number' ? doc.size : undefined,
              type: doc.type ? cleanSurveyStr(doc.type) : undefined,
              url: doc.url ? cleanSurveyStr(doc.url) : undefined,
              progress: 100,
              status: 'completed' as const,
            }))
        : undefined,
    },
    section6: {
      ...clone.section6,
      requestedAidKind: aidKind,
      recommendedSupportPackages: normalizeSupportPackages(
        clone.section6?.recommendedSupportPackages
      ),
      financialAidFrequency:
        preserveEmpty && !cleanSurveyStr(clone.section6?.financialAidFrequency)
          ? undefined
          : normalizePayoutSchedule(
              clone.section6?.financialAidFrequency,
              aidKind === 'عينية' ? 'مرة واحدة' : 'بشكل دوري'
            ),
      priorityRating:
        preserveEmpty && !clone.section6?.priorityRating
          ? null
          : normalizePriorityRating(clone.section6?.priorityRating),
    },
  };
}
