import type { UnifiedMobileSurveyData } from '@/types';
import type { SurveyPushQuestionFn } from './types';
import { formatMedicalSummaryItems, getMissingMedicalFieldId } from './qa-sections-1-to-2';

export function appendSections3To4Questions(
  ms: UnifiedMobileSurveyData,
  pushQuestion: SurveyPushQuestionFn
) {
  // ثالثاً: بيانات الأبناء
  const hasChildrenChoice = ms.section3.hasChildren === true || ms.section3.hasChildren === false;
  pushQuestion({
    key: 's3_has_children',
    fieldId: 'field-s3-has-children',
    sectionId: 'section3_children',
    question: 'هل لدى عائل الأسرة أبناء؟',
    missingLabel: 'تحديد هل لدى عائل الأسرة أبناء (نعم / لا)',
    hasValue: hasChildrenChoice,
    answerText: ms.section3.hasChildren === null
      ? ''
      : ms.section3.hasChildren
        ? `نعم (${ms.section3.children.length} ${ms.section3.children.length <= 2 ? 'أبناء' : 'أبناء مسجلين'})`
        : 'لا يوجد أبناء',
  });

  if (ms.section3.hasChildren === true) {
    let missingChildFieldId = 'field-s3-children-add';
    const childrenComplete =
      ms.section3.children.length > 0 &&
      ms.section3.children.every((ch, idx) => {
        const prefix = `child_${idx + 1}`;
        const hasName = ch.name.trim().length > 0;
        const hasAge = typeof ch.age === 'number';
        const isMinor = hasAge && (ch.age as number) < 18;
        const hasIdDoc = hasAge && (isMinor
          ? Boolean(ch.identityDocs.birthCertificate)
          : Boolean(ch.identityDocs.nationalIdFront && ch.identityDocs.nationalIdBack));
        const medCheck = formatMedicalSummaryItems(ch.name || 'ابن', ch.medical);
        const ok = hasName && hasAge && hasIdDoc && medCheck.isComplete;
        if (!ok && missingChildFieldId === 'field-s3-children-add') {
          if (!hasName) missingChildFieldId = `field-${prefix}-name`;
          else if (!hasAge) missingChildFieldId = `field-${prefix}-age`;
          else if (!medCheck.isComplete) missingChildFieldId = getMissingMedicalFieldId(prefix, ch.medical);
          else if (isMinor) missingChildFieldId = `field-${prefix}-birth-cert`;
          else missingChildFieldId = !ch.identityDocs.nationalIdFront ? `field-${prefix}-id-front` : `field-${prefix}-id-back`;
        }
        return ok;
      });

    const childLines = ms.section3.children.map((ch, idx) => {
      const hasAge = typeof ch.age === 'number';
      const isMinor = hasAge && (ch.age as number) < 18;
      const docStatus = !hasAge
        ? 'السن غير محدد'
        : isMinor
          ? ch.identityDocs.birthCertificate ? `شهادة الميلاد مرفقة (${ch.identityDocs.birthCertificate})` : 'شهادة الميلاد ناقصة'
          : ch.identityDocs.nationalIdFront && ch.identityDocs.nationalIdBack ? 'صورة البطاقة مرفقة' : 'صورة البطاقة ناقصة';
      const medInfo = ch.medical.hasIllness === null
        ? 'الحالة الصحية غير محددة'
        : ch.medical.hasIllness
          ? `مريض (${ch.medical.diseases.join('، ') || 'غير محدد'} — ${ch.medical.monthlyTreatmentCost} ج.م/شهرياً)`
          : 'سليم صحياً';
      const ageLabel = hasAge ? `${ch.age} سنة (${isMinor ? 'قاصر' : 'بالغ'})` : 'السن غير محدد';
      return `${idx + 1}. ${ch.name || 'بدون اسم'} · ${ageLabel} · التعليم: ${ch.educationStatus || 'غير محدد'} · العمل: ${ch.workStatus || 'غير محدد'} · الصحة: ${medInfo} · الهوية: ${docStatus}`;
    });

    pushQuestion({
      key: 's3_children_details',
      fieldId: missingChildFieldId,
      sectionId: 'section3_children',
      question: 'تفاصيل الأبناء ومرفقات الهوية والحالة الصحية',
      missingLabel: 'نقص بيانات أو شهادات ميلاد وبطاقات الأبناء',
      hasValue: childrenComplete,
      answerText: ms.section3.children.length > 0 ? `تم تسجيل ${ms.section3.children.length} من الأبناء` : '',
      subItems: childLines,
    });
  }

  // رابعاً: أفراد آخرون مقيمون مع الأسرة
  const hasRelChoice = ms.section4.hasOtherRelatives === true || ms.section4.hasOtherRelatives === false;
  pushQuestion({
    key: 's4_has_relatives',
    fieldId: 'field-s4-has-relatives',
    sectionId: 'section4_relatives',
    question: 'هل يعيش مع الأسرة أفراد آخرون؟ (أب، أم، أخ، أخت، حماة...)',
    missingLabel: 'تحديد هل يعيش مع الأسرة أفراد آخرون (نعم / لا)',
    hasValue: hasRelChoice,
    answerText: ms.section4.hasOtherRelatives === null
      ? ''
      : ms.section4.hasOtherRelatives
        ? `نعم (${ms.section4.relatives.length} أفراد)`
        : 'لا يوجد أفراد آخرون',
  });

  if (ms.section4.hasOtherRelatives === true) {
    let missingRelFieldId = 'field-s4-relatives-add';
    const relativesComplete =
      ms.section4.relatives.length > 0 &&
      ms.section4.relatives.every((rel, idx) => {
        const prefix = `relative_${idx + 1}`;
        const hasName = rel.fullNameQuad.trim().length > 0;
        const hasAge = typeof rel.age === 'number';
        const isMinor = hasAge && (rel.age as number) < 18;
        const hasIdDoc = hasAge && (isMinor
          ? Boolean(rel.identityDocs.birthCertificate)
          : Boolean(rel.identityDocs.nationalIdFront && rel.identityDocs.nationalIdBack));
        const medCheck = formatMedicalSummaryItems(rel.fullNameQuad || 'فرد مقيم', rel.medical);
        const ok = hasName && hasAge && hasIdDoc && medCheck.isComplete;
        if (!ok && missingRelFieldId === 'field-s4-relatives-add') {
          if (!hasName) missingRelFieldId = `field-${prefix}-name`;
          else if (!hasAge) missingRelFieldId = `field-${prefix}-age`;
          else if (!medCheck.isComplete) missingRelFieldId = getMissingMedicalFieldId(prefix, rel.medical);
          else if (isMinor) missingRelFieldId = `field-${prefix}-birth-cert`;
          else missingRelFieldId = !rel.identityDocs.nationalIdFront ? `field-${prefix}-id-front` : `field-${prefix}-id-back`;
        }
        return ok;
      });

    const relLines = ms.section4.relatives.map((rel, idx) => {
      const hasAge = typeof rel.age === 'number';
      const isMinor = hasAge && (rel.age as number) < 18;
      const docStatus = !hasAge
        ? 'السن غير محدد'
        : isMinor
          ? rel.identityDocs.birthCertificate ? 'شهادة الميلاد مرفقة' : 'شهادة الميلاد ناقصة'
          : rel.identityDocs.nationalIdFront && rel.identityDocs.nationalIdBack ? 'صورة البطاقة مرفقة' : 'صورة البطاقة ناقصة';
      const medInfo = rel.medical.hasIllness === null
        ? 'الحالة الصحية غير محددة'
        : rel.medical.hasIllness
          ? `مريض (${rel.medical.diseases.join('، ') || 'غير محدد'} — ${rel.medical.monthlyTreatmentCost} ج.م/شهرياً)`
          : 'سليم صحياً';
      const ageLabel = hasAge ? `${rel.age} سنة` : 'السن غير محدد';
      return `${idx + 1}. ${rel.fullNameQuad || 'بدون اسم'} (${rel.relationToBreadwinner || 'غير محدد'}) · ${ageLabel} · ${rel.maritalStatus || 'غير محدد'} · التعليم: ${rel.educationLevel || 'غير محدد'} · العمل: ${rel.workAbility || 'غير محدد'} · الصحة: ${medInfo} · الهوية: ${docStatus}`;
    });

    pushQuestion({
      key: 's4_relatives_details',
      fieldId: missingRelFieldId,
      sectionId: 'section4_relatives',
      question: 'تفاصيل الأفراد الآخرين المقيمين مع الأسرة ومرفقاتهم',
      missingLabel: 'نقص بيانات أو مستندات هوية الأفراد المقيمين',
      hasValue: relativesComplete,
      answerText: ms.section4.relatives.length > 0 ? `تم تسجيل ${ms.section4.relatives.length} من الأفراد المقيمين` : '',
      subItems: relLines,
    });
  }
}
