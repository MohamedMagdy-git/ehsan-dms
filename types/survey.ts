// ==========================================
// استمارة البحث الميداني الموحدة (الأقسام الـ 6 — المرجع الأساسي للنظام)
// ==========================================

export type CoreNeedReasonCategory =
  | 'أيتام'
  | 'أمراض'
  | 'فقراء'
  | 'عجز كلي أو جزئي'
  | 'غارمات وديون'
  | 'ظروف طارئة / كوارث';
export type NeedReasonCategory = CoreNeedReasonCategory | (string & {});

export const APPROVED_DISEASE_CATEGORIES = [
  'سكر', 'ضغط', 'قلب', 'كلى', 'كبد', 'سرطان',
  'صدر وربو', 'عظام', 'أعصاب', 'عيون', 'إعاقة', 'مرض آخر',
] as const;

export type CoreDiseaseCategory12 = (typeof APPROVED_DISEASE_CATEGORIES)[number];
export type DiseaseCategory12 = CoreDiseaseCategory12 | (string & {});

export type HealthCoverageType =
  | 'تأمين صحي حكومي'
  | 'علاج على نفقة الدولة'
  | 'تأمين خاص / نقابة'
  | 'غير مؤمن عليه';

export interface MemberMedicalAttachments {
  recentMedicalReport?: string;   // تقرير طبي حديث
  treatmentPrescription?: string; // روشتة العلاج
  labTestsAndRays?: string;       // تحاليل وأشعة
  insuranceCard?: string;         // كارت التأمين
}

export interface MemberMedicalBlock {
  hasIllness: boolean | null;
  diseases: DiseaseCategory12[];
  conditionDescription: string;
  monthlyTreatmentCost: number;
  healthCoverage: HealthCoverageType | '';
  latestReportDate: string;
  attachments: MemberMedicalAttachments;
}

export interface IdentityAttachments {
  nationalIdFront?: string;   // البطاقة — وش
  nationalIdBack?: string;    // البطاقة — ضهر
  birthCertificate?: string;  // شهادة الميلاد (للقاصر أقل من 18 سنة)
}

export interface SurveyAttachmentItem {
  id: string;
  name: string;
  size?: number;
  type?: string;
  url?: string;
  progress?: number;
  status?: 'uploading' | 'completed';
}

export interface SurveySection1AdminReasons {
  needReasons: NeedReasonCategory[];
  caseManagerName: string;
  visitorName: string; // اختياري
  visitDate: string;
  referralMethod: string;
  deathOrDivorceCertificateFile?: string; // شهادة الوفاة / قسيمة الطلاق
  attachmentMeta?: Record<string, SurveyAttachmentItem>;
}

export type BreadwinnerMaritalStatus =
  | 'متزوج/ة' | 'أرمل/ة' | 'مطلق/ة' | 'منفصل/ة' | 'أعزب/عزباء';

export type BreadwinnerEducationLevel =
  | 'لا يقرأ ولا يكتب' | 'يقرأ ويكتب' | 'ابتدائي' | 'إعدادي'
  | 'ثانوي / دبلوم' | 'معهد فوق متوسط' | 'جامعي';

export type BreadwinnerWorkAbility =
  | 'قادر ويعمل بشكل دائم' | 'قادر ويعمل بشكل غير منتظم' | 'غير قادر على العمل' | 'لا يعمل';

export type MemberGender = 'ذكر' | 'أنثى';

export interface SurveySection2Breadwinner {
  fullName: string;
  phone: string;
  nationalId: string;
  birthDate: string;
  age: number | null;
  gender?: MemberGender | '';
  maritalStatus: BreadwinnerMaritalStatus | '';
  educationLevel: BreadwinnerEducationLevel | '';
  workAbility: BreadwinnerWorkAbility | '';
  currentJob?: string;
  medical: MemberMedicalBlock;
  identityDocs: IdentityAttachments;
  deathOrDivorceCertificateFile?: string;
  attachmentMeta?: Record<string, SurveyAttachmentItem>;
}

export type ChildEducationStatus =
  | 'أقل من سن الدراسة' | 'حضانة' | 'ابتدائي' | 'إعدادي'
  | 'ثانوي / دبلوم' | 'جامعي' | 'خريج' | 'منقطع عن الدراسة';

export type ChildWorkStatus =
  | 'لا يعمل' | 'يعمل بشكل دائم' | 'يعمل بشكل متقطع / يومية';

export interface SurveyChildEntry {
  id: string;
  name: string;
  nationalId: string; // اختياري
  birthDate: string;
  age: number | null;
  gender?: MemberGender | '';
  educationStatus: ChildEducationStatus | '';
  workStatus: ChildWorkStatus | '';
  medical: MemberMedicalBlock;
  identityDocs: IdentityAttachments;
}

export interface SurveySection3Children {
  hasChildren: boolean | null;
  children: SurveyChildEntry[];
}

export type RelativeRelationType =
  | 'الأب' | 'الأم' | 'الأخ' | 'الأخت' | 'الحماة' | 'قريب آخر';

export type RelativeEducationLevel = BreadwinnerEducationLevel | 'طالب حالياً';

export interface SurveyRelativeEntry {
  id: string;
  fullNameQuad: string;
  relationToBreadwinner: RelativeRelationType | '';
  nationalId: string;
  birthDate: string;
  age: number | null;
  gender?: MemberGender | '';
  maritalStatus: BreadwinnerMaritalStatus | '';
  educationLevel: RelativeEducationLevel | '';
  workAbility: BreadwinnerWorkAbility | '';
  medical: MemberMedicalBlock;
  identityDocs: IdentityAttachments;
}

export interface SurveySection4Relatives {
  hasOtherRelatives: boolean | null;
  relatives: SurveyRelativeEntry[];
}

export type SurveyHousingType =
  | 'ملك'
  | 'إيجار قديم' | 'إيجار جديد' | 'استضافة مجانية' | 'لا يوجد';

export type HousingUtilityOption =
  | 'مياه مستقلة' | 'كهرباء قانونية' | 'غاز طبيعي' | 'صرف صحي آمن' | 'مرافق مشتركة / من الجيران';

export type SurveyAssetCategory =
  | 'لا يوجد' | 'عقار' | 'أرض' | 'سيارة' | 'توك توك' | 'محل' | 'ماشية';

export type IncomeSourceKind =
  | 'معاش تكافل وكرامة' | 'يومية / عمالة غير منتظمة' | 'راتب شهري منتظم'
  | 'معاش تأميني / تقاعد' | 'مساعدات وتبرعات منتظمة' | 'مصدر دخل آخر';

export interface SurveyIncomeSourceEntry {
  kind: IncomeSourceKind;
  customLabel?: string;
  monthlyAmount: number;
}

export type MonthlyExpenseKind =
  | 'إيجار السكن الشهري' | 'تكلفة العلاج والأدوية' | 'أقساط وديون معيشية'
  | 'مصاريف تعليم ومدارس' | 'فواتير ومصاريف معيشة';

export interface SurveyExpenseEntry {
  kind: MonthlyExpenseKind;
  monthlyAmount: number;
}

export interface SurveyExpatMemberEntry {
  memberId: string;
  memberName: string;
  memberRelation: string;
  expatSituationDescription: string;
}

export interface SurveySection5HousingFinancials {
  detailedAddress: string;
  gpsLocation?: { lat: number; lng: number } | null;
  housingType: SurveyHousingType | '';
  housingUtilities?: HousingUtilityOption[];
  monthlyRentAmount?: number;
  housingDescription: string;
  basicMonthlyIncome: number;
  additionalMonthlyIncome: number;
  incomeSourceItems?: SurveyIncomeSourceEntry[];
  expenseItems?: SurveyExpenseEntry[];
  incomeSourcesDescription: string;
  hasExpatMember: boolean | null;
  expatMembers: SurveyExpatMemberEntry[];
  monthlyDebtsAmount: number;
  debtsDescription: string;
  ownedAssets: SurveyAssetCategory[];
  assetsDescription: string;
  housingDocuments?: SurveyAttachmentItem[];
}

export type RequestedAidKind = 'مادية' | 'عينية';
export type FinancialSupportPackageOption =
  | 'مساعدة نقدية شهرية' | 'سداد ديون / فك كرب' | 'كفالة علاجية نقدية' | 'مساهمة تجهيز سكن / زواج';
export type InKindSupportPackageOption =
  | 'كرتونة ومواد غذائية' | 'أجهزة وتجهيز منزلي' | 'ترميم وتسقيف سكن'
  | 'أدوية ومستلزمات طبية عينية' | 'كسوة وبطاطين موسمية';
export type SupportPackageOption =
  | FinancialSupportPackageOption | InKindSupportPackageOption | (string & {});
export type PayoutScheduleType = 'مرة واحدة' | 'بشكل دوري';
export type FinancialAidFrequency = PayoutScheduleType;
export type SurveyPriorityRating = 1 | 2 | 3 | 4 | 5;

export interface SurveySection6Evaluation {
  requestedAidKind: RequestedAidKind | '';
  recommendedSupportPackages?: SupportPackageOption[];
  financialAidFrequency?: PayoutScheduleType;
  proposedFinancialAmount?: number;
  estimatedInKindValue?: number;
  needDescription: string;
  caseSummaryDescription: string;
  additionalNotes: string; // اختياري
  priorityRating: SurveyPriorityRating | null;
}

export interface UnifiedMobileSurveyData {
  section1: SurveySection1AdminReasons;
  section2: SurveySection2Breadwinner;
  section3: SurveySection3Children;
  section4: SurveySection4Relatives;
  section5: SurveySection5HousingFinancials;
  section6: SurveySection6Evaluation;
}

export interface CaseSurveyAnswers {
  schemaVersion: 1 | 2;
  isDraftCleanSlate?: boolean;
  submittedAt?: string;
  visitDate?: string;
  mobileSurvey: UnifiedMobileSurveyData;
}
