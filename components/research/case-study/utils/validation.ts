import type { UnifiedMobileSurveyData } from '@/types';
import type { SurveyStepNumber } from '@/lib/survey-constants';
import { validateEgyptianPhone, validateStudyNationalId } from './study-validation';

export function isSectionStepValid(
  stepIndex: number,
  survey: UnifiedMobileSurveyData
): { valid: boolean; message?: string } {
  switch (stepIndex) {
    case 1: {
      if (survey.section1.needReasons.length === 0) {
        return { valid: false, message: 'يرجى اختيار سبب واحد على الأقل من أسباب احتياج الأسرة' };
      }
      if (!survey.section1.caseManagerName.trim()) {
        return { valid: false, message: 'يرجى تحديد مسؤول الحالة' };
      }
      if (!survey.section1.visitDate.trim()) {
        return { valid: false, message: 'يرجى تحديد تاريخ الزيارة' };
      }
      if (!survey.section1.referralMethod.trim()) {
        return { valid: false, message: 'يرجى تحديد طريقة وصول الحالة' };
      }
      return { valid: true };
    }
    case 2: {
      if (!survey.section2.fullName.trim()) {
        return { valid: false, message: 'يرجى إدخال اسم عائل الأسرة' };
      }
      const phoneCheck = validateEgyptianPhone(survey.section2.phone);
      if (!phoneCheck.isValid) {
        return { valid: false, message: phoneCheck.errorMessage };
      }
      if (survey.section2.nationalId.trim()) {
        const nidCheck = validateStudyNationalId(survey.section2.nationalId);
        if (!nidCheck.isValid) {
          return { valid: false, message: nidCheck.errorMessage };
        }
      }
      if (survey.section2.age === null) {
        return { valid: false, message: 'يرجى إدخال سن عائل الأسرة أو الرقم القومي' };
      }
      if (!survey.section2.maritalStatus.trim()) {
        return { valid: false, message: 'يرجى اختيار الحالة الاجتماعية لعائل الأسرة' };
      }
      if (!survey.section2.educationLevel.trim()) {
        return { valid: false, message: 'يرجى اختيار المستوى التعليمي لعائل الأسرة' };
      }
      if (!survey.section2.workAbility.trim()) {
        return { valid: false, message: 'يرجى تحديد القدرة على العمل لعائل الأسرة' };
      }
      if (survey.section2.medical.hasIllness === null) {
        return { valid: false, message: 'يرجى تحديد ما إذا كان عائل الأسرة يعاني من مرض مزمن' };
      }
      return { valid: true };
    }
    case 3: {
      if (survey.section3.hasChildren === null) {
        return { valid: false, message: 'يرجى تحديد ما إذا كان لدى عائل الأسرة أبناء' };
      }
      if (
        survey.section3.hasChildren &&
        (survey.section3.children.length === 0 ||
          survey.section3.children.some(
            (c) => !c.name.trim() || c.age === null || c.medical.hasIllness === null
          ))
      ) {
        return { valid: false, message: 'يرجى استكمال بيانات الأبناء (الاسم والسن والحالة الصحية)' };
      }
      return { valid: true };
    }
    case 4: {
      if (survey.section4.hasOtherRelatives === null) {
        return { valid: false, message: 'يرجى تحديد ما إذا كان يعيش مع الأسرة أفراد آخرون' };
      }
      if (
        survey.section4.hasOtherRelatives &&
        (survey.section4.relatives.length === 0 ||
          survey.section4.relatives.some(
            (r) => !r.fullNameQuad.trim() || r.age === null || r.medical.hasIllness === null
          ))
      ) {
        return { valid: false, message: 'يرجى استكمال بيانات الأفراد المقيمين (الاسم والسن والحالة الصحية)' };
      }
      return { valid: true };
    }
    case 5: {
      if (!survey.section5.detailedAddress.trim()) {
        return { valid: false, message: 'يرجى كتابة العنوان بالتفصيل' };
      }
      if (!survey.section5.housingType.trim()) {
        return { valid: false, message: 'يرجى تحديد نوع السكن' };
      }
      if (survey.section5.hasExpatMember === null) {
        return { valid: false, message: 'يرجى تحديد هل يوجد فرد مغترب بالأسرة' };
      }
      if (
        survey.section5.hasExpatMember &&
        (survey.section5.expatMembers.length === 0 ||
          survey.section5.expatMembers.some((e) => !e.expatSituationDescription.trim()))
      ) {
        return { valid: false, message: 'يرجى استكمال بيانات الفرد المغترب بالأسرة' };
      }
      if (survey.section5.ownedAssets.length === 0) {
        return { valid: false, message: 'يرجى تحديد أملاك الأسرة أو اختيار لا يوجد' };
      }
      return { valid: true };
    }
    case 6: {
      if (!survey.section6.requestedAidKind) {
        return { valid: false, message: 'يرجى تحديد نوع المساعدة المطلوبة' };
      }
      if (!survey.section6.needDescription.trim()) {
        return { valid: false, message: 'يرجى كتابة وصف الاحتياج' };
      }
      if (!survey.section6.caseSummaryDescription.trim()) {
        return { valid: false, message: 'يرجى كتابة ملخص وصف الحالة قبل الإرسال' };
      }
      if (survey.section6.priorityRating === null) {
        return { valid: false, message: 'يرجى تحديد تصنيف أولوية الحالة' };
      }
      return { valid: true };
    }
    default:
      return { valid: true };
  }
}

export function isSurveySectionCompleted(
  step: SurveyStepNumber,
  survey: UnifiedMobileSurveyData
): boolean {
  switch (step) {
    case 1:
      return (
        survey.section1.needReasons.length > 0 &&
        Boolean(survey.section1.caseManagerName.trim()) &&
        Boolean(survey.section1.visitDate.trim()) &&
        Boolean(survey.section1.referralMethod.trim())
      );
    case 2: {
      const med = survey.section2.medical;
      const medValid =
        med.hasIllness === false ||
        (med.hasIllness === true &&
          med.diseases.length > 0 &&
          Boolean(med.conditionDescription.trim()) &&
          Boolean(med.latestReportDate?.trim()));
      return (
        Boolean(survey.section2.fullName.trim()) &&
        Boolean(survey.section2.phone.trim()) &&
        survey.section2.age !== null &&
        Boolean(survey.section2.maritalStatus.trim()) &&
        Boolean(survey.section2.educationLevel.trim()) &&
        Boolean(survey.section2.workAbility.trim()) &&
        medValid
      );
    }
    case 3:
      return (
        survey.section3.hasChildren === false ||
        (survey.section3.hasChildren === true &&
          survey.section3.children.length > 0 &&
          survey.section3.children.every(
            (c) =>
              Boolean(c.name.trim()) &&
              c.age !== null &&
              c.medical.hasIllness !== null
          ))
      );
    case 4:
      return (
        survey.section4.hasOtherRelatives === false ||
        (survey.section4.hasOtherRelatives === true &&
          survey.section4.relatives.length > 0 &&
          survey.section4.relatives.every(
            (r) =>
              Boolean(r.fullNameQuad.trim()) &&
              r.age !== null &&
              r.medical.hasIllness !== null
          ))
      );
    case 5:
      return (
        Boolean(survey.section5.detailedAddress.trim()) &&
        Boolean(survey.section5.housingType.trim()) &&
        survey.section5.hasExpatMember !== null &&
        (!survey.section5.hasExpatMember ||
          (survey.section5.expatMembers.length > 0 &&
            survey.section5.expatMembers.every((e) =>
              Boolean(e.expatSituationDescription.trim())
            ))) &&
        survey.section5.ownedAssets.length > 0
      );
    case 6:
      return (
        Boolean(survey.section6.requestedAidKind) &&
        Boolean(survey.section6.needDescription.trim()) &&
        Boolean(survey.section6.caseSummaryDescription.trim()) &&
        survey.section6.priorityRating !== null
      );
    default:
      return false;
  }
}

export {
  computeSurveyFinancialSummary,
  computeSurveyMedicalAndGap,
} from './financial-summary';
