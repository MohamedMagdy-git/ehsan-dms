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

/**
 * مطابقة وتوحيد استمارة كاملة مخزنة مسبقاً لضمان توافق الحالات القديمة مع القيم المصرية الحديثة
 */
export function normalizeMobileSurvey(
  raw: UnifiedMobileSurveyData
): UnifiedMobileSurveyData {
  const clone = JSON.parse(JSON.stringify(raw)) as UnifiedMobileSurveyData;
  const aidKind = normalizeAidKind(clone.section6?.requestedAidKind);

  return {
    section1: {
      ...clone.section1,
      needReasons: normalizeNeedReasons(clone.section1?.needReasons),
      caseManagerName:
        cleanSurveyStr(clone.section1?.caseManagerName) ||
        SURVEY_TERM_LABELS.defaultManagerName,
      visitorName: cleanSurveyStr(clone.section1?.visitorName),
      visitDate:
        cleanSurveyStr(clone.section1?.visitDate) ||
        new Date().toISOString().split('T')[0],
      referralMethod:
        cleanSurveyStr(clone.section1?.referralMethod) ||
        SURVEY_TERM_LABELS.defaultReferralMethod,
    },
    section2: {
      ...clone.section2,
      maritalStatus: normalizeMaritalStatus(clone.section2?.maritalStatus),
      educationLevel: normalizeBreadwinnerEducation(clone.section2?.educationLevel),
      workAbility: normalizeWorkAbility(clone.section2?.workAbility),
      medical: {
        ...clone.section2.medical,
        healthCoverage: normalizeHealthCoverage(clone.section2?.medical?.healthCoverage),
      },
    },
    section3: {
      hasChildren: Boolean(
        clone.section3?.hasChildren && (clone.section3?.children?.length || 0) > 0
      ),
      children: (clone.section3?.children || []).map((child) => ({
        ...child,
        educationStatus: normalizeChildEducation(child.educationStatus),
        workStatus: normalizeChildWorkStatus(child.workStatus),
        medical: {
          ...child.medical,
          healthCoverage: normalizeHealthCoverage(child.medical?.healthCoverage),
        },
      })),
    },
    section4: {
      hasOtherRelatives: Boolean(
        clone.section4?.hasOtherRelatives &&
          (clone.section4?.relatives?.length || 0) > 0
      ),
      relatives: (clone.section4?.relatives || []).map((rel) => ({
        ...rel,
        relationToBreadwinner: normalizeRelativeRelation(rel.relationToBreadwinner),
        maritalStatus: normalizeMaritalStatus(rel.maritalStatus, 'أرمل/ة'),
        educationLevel: normalizeRelativeEducation(rel.educationLevel),
        workAbility: normalizeWorkAbility(rel.workAbility, 'غير قادر على العمل'),
        medical: {
          ...rel.medical,
          healthCoverage: normalizeHealthCoverage(rel.medical?.healthCoverage),
        },
      })),
    },
    section5: {
      ...clone.section5,
      housingType: normalizeHousingType(clone.section5?.housingType),
      housingUtilities: normalizeHousingUtilities(clone.section5?.housingUtilities),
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
      ownedAssets: normalizeAssets(clone.section5?.ownedAssets),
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
      financialAidFrequency: normalizePayoutSchedule(
        clone.section6?.financialAidFrequency,
        aidKind === 'عينية' ? 'مرة واحدة' : 'بشكل دوري'
      ),
      priorityRating: normalizePriorityRating(clone.section6?.priorityRating),
    },
  };
}
