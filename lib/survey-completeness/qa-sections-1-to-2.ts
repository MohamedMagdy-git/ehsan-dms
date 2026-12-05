import type { MemberMedicalBlock, UnifiedMobileSurveyData } from '@/types';
import { validateEgyptianNationalId } from '@/lib/national-id';
import type { SurveyPushQuestionFn } from './types';

export function formatMedicalSummaryItems(
  label: string,
  med: MemberMedicalBlock
): {
  isComplete: boolean;
  missingReason?: string;
  summaryLine: string;
  subLines: string[];
} {
  if (med.hasIllness === null || med.hasIllness === undefined) {
    return { isComplete: false, missingReason: 'تحديد الحالة المرضية (نعم / لا)', summaryLine: '', subLines: [] };
  }
  if (!med.hasIllness) {
    return { isComplete: true, summaryLine: `${label}: لا يعاني من مرض مزمن أو إعاقة`, subLines: [] };
  }
  const hasDiseases = med.diseases.length > 0;
  const hasDesc = med.conditionDescription.trim().length > 0;
  const hasReportDate = Boolean(med.latestReportDate?.trim());
  const hasMedicalAttachment = Boolean(
    med.attachments.recentMedicalReport ||
      med.attachments.treatmentPrescription ||
      med.attachments.labTestsAndRays
  );

  const missingParts: string[] = [];
  if (!hasDiseases) missingParts.push('تحديد المرض');
  if (!hasDesc) missingParts.push('وصف الحالة المرضية');
  if (!hasReportDate) missingParts.push('تاريخ آخر تقرير طبي');
  if (!hasMedicalAttachment) missingParts.push('مرفق التقرير الطبي أو الروشتة');

  const attachedNames = [
    med.attachments.recentMedicalReport ? `تقرير طبي (${med.attachments.recentMedicalReport})` : '',
    med.attachments.treatmentPrescription ? `روشتة (${med.attachments.treatmentPrescription})` : '',
    med.attachments.labTestsAndRays ? `تحاليل وأشعة (${med.attachments.labTestsAndRays})` : '',
    med.attachments.insuranceCard ? `كارت التأمين (${med.attachments.insuranceCard})` : '',
  ].filter(Boolean);

  return {
    isComplete: missingParts.length === 0,
    missingReason:
      missingParts.length > 0 ? `نواقص بيانات مرض (${label}): ${missingParts.join('، ')}` : undefined,
    summaryLine: `نعم — الأمراض: ${med.diseases.join(' · ') || 'غير محدد'} | تكلفة العلاج: ${(
      Number(med.monthlyTreatmentCost) || 0
    ).toLocaleString('en-US')} ج.م/شهرياً`,
    subLines: [
      `وصف الحالة المرضية: ${med.conditionDescription.trim() || 'غير مسجل'}`,
      `التغطية الصحية: ${med.healthCoverage || 'غير محدد'} · تاريخ آخر تقرير طبي: ${
        med.latestReportDate || 'غير مسجل'
      }`,
      `المرفقات الطبية: ${
        attachedNames.length > 0 ? attachedNames.join(' · ') : 'لم يُرفق مستند طبي بعد'
      }`,
    ],
  };
}

export function getMissingMedicalFieldId(
  memberPrefix: string,
  med: MemberMedicalBlock
): string {
  if (med.hasIllness === null || med.hasIllness === undefined) return `field-${memberPrefix}-has-illness`;
  if (!med.hasIllness) return `field-${memberPrefix}-medical-block`;
  if (med.diseases.length === 0) {
    return memberPrefix === 'breadwinner'
      ? 'field-s2-chronic-diseases'
      : `field-${memberPrefix}-medical-diseases`;
  }
  if (!med.conditionDescription.trim()) return `field-${memberPrefix}-medical-description`;
  if (!med.latestReportDate?.trim()) return `field-${memberPrefix}-medical-report-date`;
  const hasMedicalAttachment = Boolean(
    med.attachments.recentMedicalReport ||
      med.attachments.treatmentPrescription ||
      med.attachments.labTestsAndRays
  );
  if (!hasMedicalAttachment) return `field-${memberPrefix}-medical-attachments`;
  return `field-${memberPrefix}-medical-block`;
}

export function appendSections1To2Questions(
  ms: UnifiedMobileSurveyData,
  pushQuestion: SurveyPushQuestionFn
) {
  // أولاً: أسباب المساعدة والبيانات الإدارية
  pushQuestion({
    key: 's1_need_reasons',
    fieldId: 'field-s1-need-reasons',
    sectionId: 'section1_admin_reasons',
    question: 'ما هي أسباب احتياج الأسرة للمساعدة؟',
    missingLabel: 'تحديد أسباب احتياج الأسرة للمساعدة',
    hasValue: ms.section1.needReasons.length > 0,
    answerText: ms.section1.needReasons.join(' · '),
  });

  pushQuestion({
    key: 's1_case_manager',
    fieldId: 'field-s1-case-manager',
    sectionId: 'section1_admin_reasons',
    question: 'مسؤول الحالة',
    missingLabel: 'تعيين مسؤول الحالة (الباحث)',
    hasValue: ms.section1.caseManagerName.trim().length > 0,
    answerText: ms.section1.caseManagerName.trim(),
  });

  pushQuestion({
    key: 's1_visitor_name',
    sectionId: 'section1_admin_reasons',
    question: 'الزائر',
    isOptional: true,
    hasValue: ms.section1.visitorName.trim().length > 0,
    answerText: ms.section1.visitorName.trim(),
  });

  pushQuestion({
    key: 's1_visit_date',
    fieldId: 'field-s1-visit-date',
    sectionId: 'section1_admin_reasons',
    question: 'تاريخ الزيارة',
    missingLabel: 'تسجيل تاريخ الزيارة الميدانية',
    hasValue: ms.section1.visitDate.trim().length > 0,
    answerText: ms.section1.visitDate.trim(),
  });

  pushQuestion({
    key: 's1_referral_method',
    fieldId: 'field-s1-referral-method',
    sectionId: 'section1_admin_reasons',
    question: 'طريقة وصول الحالة',
    missingLabel: 'تحديد طريقة وصول الحالة (مصدر الترشيح)',
    hasValue: ms.section1.referralMethod.trim().length > 0,
    answerText: ms.section1.referralMethod.trim(),
  });

  const needsDeathOrDivorceCert =
    ms.section1.needReasons.includes('أيتام') ||
    ms.section2.maritalStatus === 'أرمل/ة' ||
    ms.section2.maritalStatus === 'مطلق/ة';

  if (needsDeathOrDivorceCert) {
    const certFile =
      ms.section1.deathOrDivorceCertificateFile || ms.section2.deathOrDivorceCertificateFile;
    pushQuestion({
      key: 's1_death_divorce_cert',
      fieldId: 'field-s1-death-divorce-cert',
      sectionId: 'section1_admin_reasons',
      question: 'شهادة الوفاة / قسيمة الطلاق',
      missingLabel:
        ms.section2.maritalStatus === 'مطلق/ة'
          ? 'إرفاق قسيمة الطلاق الرسمية'
          : 'إرفاق شهادة الوفاة',
      hasValue: Boolean(certFile?.trim()),
      answerText: certFile ? `مرفق (${certFile})` : '',
      answerDetail: ms.section1.needReasons.includes('أيتام')
        ? 'مطلوب لتوثيق حالة الأيتام'
        : `مطلوب لتوثيق الحالة الاجتماعية (${ms.section2.maritalStatus})`,
    });
  }

  // ثانياً: بيانات عائل الأسرة
  pushQuestion({
    key: 's2_full_name',
    fieldId: 'field-s2-full-name',
    sectionId: 'section2_breadwinner',
    question: 'اسم عائل الأسرة',
    missingLabel: 'نقص الاسم الكامل لعائل الأسرة',
    hasValue: ms.section2.fullName.trim().length > 0,
    answerText: ms.section2.fullName.trim(),
  });

  pushQuestion({
    key: 's2_phone',
    fieldId: 'field-s2-phone',
    sectionId: 'section2_breadwinner',
    question: 'رقم التليفون',
    missingLabel: 'نقص رقم التليفون للعائل',
    hasValue: ms.section2.phone.trim().length >= 10,
    answerText: ms.section2.phone.trim(),
  });

  const hasValidNid =
    ms.section2.nationalId.trim().length === 14 &&
    validateEgyptianNationalId(ms.section2.nationalId.trim());
  const ageLabel =
    typeof ms.section2.age === 'number'
      ? `${ms.section2.age} سنة (${ms.section2.age < 18 ? 'قاصر' : 'بالغ'})`
      : 'غير محدد';
  pushQuestion({
    key: 's2_national_id_age',
    fieldId: 'field-s2-national-id',
    sectionId: 'section2_breadwinner',
    question: 'الرقم القومي وتاريخ الميلاد والسن',
    missingLabel: 'نقص الرقم القومي للعائل (14 رقماً)',
    hasValue: hasValidNid || (ms.section2.nationalId.trim().length === 14 && typeof ms.section2.age === 'number' && ms.section2.age > 0),
    answerText: `الرقم القومي: ${ms.section2.nationalId || 'غير مسجل'} · السن: ${ageLabel}`,
    answerDetail: ms.section2.birthDate ? `تاريخ الميلاد: ${ms.section2.birthDate}` : undefined,
  });

  pushQuestion({
    key: 's2_marital_status',
    fieldId: 'field-s2-marital-status',
    sectionId: 'section2_breadwinner',
    question: 'الحالة الاجتماعية لعائل الأسرة',
    missingLabel: 'تحديد الحالة الاجتماعية للعائل',
    hasValue: ms.section2.maritalStatus.trim().length > 0,
    answerText: ms.section2.maritalStatus,
  });

  pushQuestion({
    key: 's2_education_work',
    fieldId: !ms.section2.educationLevel.trim() ? 'field-s2-education-level' : 'field-s2-work-ability',
    sectionId: 'section2_breadwinner',
    question: 'المستوى التعليمي والقدرة على العمل',
    missingLabel: 'تحديد التعليم والقدرة على العمل للعائل',
    hasValue:
      ms.section2.educationLevel.trim().length > 0 && ms.section2.workAbility.trim().length > 0,
    answerText: `التعليم: ${ms.section2.educationLevel || 'غير محدد'} · العمل: ${
      ms.section2.workAbility || 'غير محدد'
    }`,
    answerDetail: ms.section2.currentJob
      ? `المهنة / العمل الحالي: ${ms.section2.currentJob}`
      : undefined,
  });

  const breadwinnerMed = formatMedicalSummaryItems('عائل الأسرة', ms.section2.medical);
  pushQuestion({
    key: 's2_medical_block',
    fieldId: getMissingMedicalFieldId('breadwinner', ms.section2.medical),
    sectionId: 'section2_breadwinner',
    question: 'هل يعاني عائل الأسرة من مرض مزمن أو إعاقة؟',
    missingLabel: breadwinnerMed.missingReason || 'استكمال بيانات الحالة المرضية للعائل',
    hasValue: breadwinnerMed.isComplete,
    answerText: breadwinnerMed.summaryLine,
    answerDetail: breadwinnerMed.missingReason,
    subItems: breadwinnerMed.subLines.length > 0 ? breadwinnerMed.subLines : undefined,
  });

  const hasBreadwinnerIdentityDoc = Boolean(ms.section2.identityDocs.nationalIdFront && ms.section2.identityDocs.nationalIdBack);
  pushQuestion({
    key: 's2_identity_docs',
    fieldId: !ms.section2.identityDocs.nationalIdFront ? 'field-breadwinner-id-front' : 'field-breadwinner-id-back',
    sectionId: 'section2_breadwinner',
    question: 'مرفقات هوية عائل الأسرة (البطاقة — وش وضهر)',
    missingLabel: 'نقص صورة بطاقة العائل (وش وضهر)',
    hasValue: hasBreadwinnerIdentityDoc,
    answerText: hasBreadwinnerIdentityDoc ? `مرفق (وش: ${ms.section2.identityDocs.nationalIdFront} · ضهر: ${ms.section2.identityDocs.nationalIdBack})` : '',
  });
}
