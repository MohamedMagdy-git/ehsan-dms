import type { MemberMedicalAttachments } from '@/types';
import {
  AssetType,
  ChildEducationStatus,
  DiseaseType,
  EducationLevel,
  FamilyRelation,
  HealthCoverage,
  HousingType,
  MaritalStatus,
  WorkCapacityChild,
  WorkCapacityHead,
  WorkCapacityOther,
} from '@/types/field-case';

export function mapSurveyMaritalToField(raw?: string | null): MaritalStatus | '' {
  const v = (raw || '').trim();
  if (!v) return '';
  if (v === 'متزوج/ة') return MaritalStatus.Married;
  if (v === 'أرمل/ة') return MaritalStatus.Widowed;
  if (v === 'مطلق/ة' || v === 'منفصل/ة') return MaritalStatus.Divorced;
  if (v === 'أعزب/عزباء' || v === 'أعزب/آنسة') return MaritalStatus.Single;
  return '';
}

export function mapSurveyEducationToField(raw?: string | null): EducationLevel | '' {
  const v = (raw || '').trim();
  if (!v) return '';
  if (v === 'لا يقرأ ولا يكتب' || v === 'أمي') return EducationLevel.Illiterate;
  if (v === 'يقرأ ويكتب') return EducationLevel.Literate;
  if (v === 'ابتدائي') return EducationLevel.Primary;
  if (v === 'إعدادي') return EducationLevel.Preparatory;
  if (v === 'ثانوي') return EducationLevel.Secondary;
  if (v === 'ثانوي / دبلوم' || v === 'معهد فوق متوسط' || v === 'دبلوم فني') {
    return EducationLevel.Diploma;
  }
  if (v === 'جامعي') return EducationLevel.University;
  return '';
}

export function mapSurveyHeadWorkToField(raw?: string | null): WorkCapacityHead | '' {
  const v = (raw || '').trim();
  if (!v) return '';
  if (v === 'قادر ويعمل بشكل دائم' || v === 'قادر ويعمل بشكل غير منتظم' || v === 'قادر ويعمل') {
    return WorkCapacityHead.AbleAndWorking;
  }
  if (v === 'لا يعمل' || v === 'قادر ولا يعمل') return WorkCapacityHead.AbleNotWorking;
  if (v === 'عاجز لكبر سن') return WorkCapacityHead.UnableOldAge;
  if (v === 'غير قادر على العمل' || v === 'عاجز لمرض') return WorkCapacityHead.UnableIllness;
  return '';
}

export function mapSurveyChildEduToField(raw?: string | null): ChildEducationStatus | '' {
  const v = (raw || '').trim();
  if (!v) return '';
  if (v === 'أقل من سن الدراسة' || v === 'قبل سن التعليم') return ChildEducationStatus.PreSchool;
  if (v === 'منقطع عن الدراسة' || v === 'تسرب من التعليم') return ChildEducationStatus.DroppedOut;
  if (v === 'خريج' || v === 'تخرج') return ChildEducationStatus.Graduated;
  if (
    v === 'حضانة' ||
    v === 'ابتدائي' ||
    v === 'إعدادي' ||
    v === 'ثانوي / دبلوم' ||
    v === 'جامعي' ||
    v === 'في التعليم'
  ) {
    return ChildEducationStatus.InSchool;
  }
  return '';
}

export function mapSurveyChildWorkToField(
  raw?: string | null,
  mappedEdu?: ChildEducationStatus | ''
): WorkCapacityChild | '' {
  const v = (raw || '').trim();
  if (!v) return '';
  if (v === 'يعمل بشكل دائم' || v === 'يعمل بشكل متقطع / يومية' || v === 'يعمل') {
    return WorkCapacityChild.Works;
  }
  if (v === 'طالب متفرغ') return WorkCapacityChild.Student;
  if (v === 'يبحث عن عمل') return WorkCapacityChild.Searching;
  if (v === 'لا يقدر على العمل') return WorkCapacityChild.CannotWork;
  if (v === 'لا يعمل') {
    return mappedEdu === ChildEducationStatus.InSchool ||
      mappedEdu === ChildEducationStatus.PreSchool
      ? WorkCapacityChild.Student
      : WorkCapacityChild.Searching;
  }
  return '';
}

export function mapSurveyRelationToField(raw?: string | null): FamilyRelation | '' {
  const v = (raw || '').trim();
  if (!v) return '';
  if (v === 'الأب' || v === 'أب') return FamilyRelation.Father;
  if (v === 'الأم' || v === 'أم') return FamilyRelation.Mother;
  if (v === 'الحماة' || v === 'حما / حماة') return FamilyRelation.FatherInLaw;
  if (v === 'الأخ' || v === 'الأخت' || v === 'أخ / أخت') return FamilyRelation.BrotherSister;
  if (v === 'جد / جدة') return FamilyRelation.Grandparent;
  if (v === 'حفيد / حفيدة') return FamilyRelation.Grandchild;
  return FamilyRelation.Other;
}

export function mapSurveyOtherWorkToField(raw?: string | null): WorkCapacityOther | '' {
  const v = (raw || '').trim();
  if (!v) return '';
  if (v === 'قادر ويعمل بشكل دائم' || v === 'قادر ويعمل بشكل غير منتظم' || v === 'قادر ويعمل') {
    return WorkCapacityOther.AbleAndWorking;
  }
  if (v === 'لا يعمل' || v === 'قادر ولا يعمل') return WorkCapacityOther.AbleNotWorking;
  if (v === 'مسن') return WorkCapacityOther.Elderly;
  if (v === 'غير قادر على العمل' || v === 'غير قادر') return WorkCapacityOther.Unable;
  return '';
}

export function mapSurveyDiseasesToField(diseases?: string[]): DiseaseType[] {
  if (!Array.isArray(diseases) || diseases.length === 0) return [];
  const mapped = new Set<DiseaseType>();
  for (const raw of diseases) {
    const v = (raw || '').trim();
    if (!v) continue;
    if (v === DiseaseType.KidneyFailure || v.includes('كل')) mapped.add(DiseaseType.KidneyFailure);
    else if (v === DiseaseType.Cancer || v.includes('سرطان') || v.includes('أورام')) {
      mapped.add(DiseaseType.Cancer);
    } else if (v === DiseaseType.HeartDisease || v.includes('قلب')) {
      mapped.add(DiseaseType.HeartDisease);
    } else if (
      v === DiseaseType.DiabetesHypertension ||
      v.includes('سكر') ||
      v.includes('ضغط')
    ) {
      mapped.add(DiseaseType.DiabetesHypertension);
    } else if (
      v === DiseaseType.DisabilityOrParalysis ||
      v.includes('إعاقة') ||
      v.includes('شلل')
    ) {
      mapped.add(DiseaseType.DisabilityOrParalysis);
    } else if (v === DiseaseType.MentalCondition || v.includes('نفسي') || v.includes('عقلي')) {
      mapped.add(DiseaseType.MentalCondition);
    } else {
      mapped.add(DiseaseType.Other);
    }
  }
  return Array.from(mapped);
}

export function mapSurveyCoverageToField(raw?: string | null): HealthCoverage | '' {
  const v = (raw || '').trim();
  if (!v) return '';
  if (v === 'تأمين صحي حكومي' || v === 'تأمين خاص / نقابة' || v === 'تأمين صحي') {
    return HealthCoverage.HealthInsurance;
  }
  if (v === 'علاج على نفقة الدولة') return HealthCoverage.StateFunded;
  if (v === 'تغطية من جمعية أخرى') return HealthCoverage.Charity;
  if (v === 'غير مؤمن عليه' || v === 'لا يوجد') return HealthCoverage.None;
  return '';
}

export function mapSurveyHousingToField(raw?: string | null): HousingType | '' {
  const v = (raw || '').trim();
  if (!v) return '';
  if (v === 'ملك') return HousingType.Owned;
  if (v === 'إيجار قديم') return HousingType.OldRent;
  if (v === 'إيجار جديد') return HousingType.NewRent;
  if (v === 'استضافة مجانية' || v === 'سكن عائلي مشترك') return HousingType.Shared;
  if (v === 'غرفة مشتركة / عشوائي') return HousingType.Informal;
  if (v === 'لا يوجد') return HousingType.Homeless;
  return '';
}

export function mapSurveyAssetsToField(assets?: string[]): AssetType[] {
  if (!Array.isArray(assets) || assets.length === 0) return [];
  const mapped = new Set<AssetType>();
  for (const raw of assets) {
    const v = (raw || '').trim();
    if (!v) continue;
    if (v === 'لا يوجد') mapped.add(AssetType.None);
    else if (v === 'أرض' || v === AssetType.AgriculturalLand) mapped.add(AssetType.AgriculturalLand);
    else if (v === 'عقار' || v === AssetType.Building) mapped.add(AssetType.Building);
    else if (v === 'سيارة' || v === 'توك توك' || v === AssetType.Vehicle) mapped.add(AssetType.Vehicle);
    else if (v === 'ماشية' || v === AssetType.Livestock) mapped.add(AssetType.Livestock);
    else if (v === 'محل' || v === AssetType.CommercialActivity) {
      mapped.add(AssetType.CommercialActivity);
    }
  }
  return Array.from(mapped);
}

export function buildMedicalDocsMap(
  attachments?: MemberMedicalAttachments,
  fallbackDoc?: string
): Record<string, string> | undefined {
  const map: Record<string, string> = {};
  const report = attachments?.recentMedicalReport || fallbackDoc;
  if (report) map['تقرير طبي حديث'] = report;
  if (attachments?.treatmentPrescription) map['روشتة العلاج'] = attachments.treatmentPrescription;
  if (attachments?.labTestsAndRays) map['تحاليل وأشعة'] = attachments.labTestsAndRays;
  return Object.keys(map).length > 0 ? map : undefined;
}
