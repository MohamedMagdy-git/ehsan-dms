// ============================================================
//  منظومة إحسان — سجل وبحث الحالات الميدانية
//  الملف: types/field-case.ts
//  الهدف: نموذج البيانات الموحد (Unified Data Schema & Types)
// ============================================================

export type PriorityLevel = 1 | 2 | 3 | 4 | 5;

export enum CaseStatus {
  Draft = 'مسودة',
  UnderReview = 'قيد المراجعة',
  NeedsCompletion = 'استكمال البيانات',
  UpdateRequired = 'تحديث البيانات',
  Approved = 'معتمدة',
  Deleted = 'محذوفة',
}

export enum AidReason {
  Orphans = 'أيتام',
  Disease = 'أمراض',
  Poor = 'فقراء',
}

export enum AidType {
  Financial = 'مادية',
  InKind = 'عينية',
}

export enum AidFrequency {
  OneTime = 'مرة واحدة',
  Monthly = 'بشكل دوري',
}

export enum MaritalStatus {
  Married = 'متزوج/ة',
  Single = 'أعزب/آنسة',
  Widowed = 'أرمل/ة',
  Divorced = 'مطلق/ة',
}

export enum EducationLevel {
  Illiterate = 'أمي',
  Literate = 'يقرأ ويكتب',
  Primary = 'ابتدائي',
  Preparatory = 'إعدادي',
  Secondary = 'ثانوي',
  Diploma = 'دبلوم فني',
  University = 'جامعي',
}

export enum ChildEducationStatus {
  PreSchool = 'قبل سن التعليم',
  InSchool = 'في التعليم',
  DroppedOut = 'تسرب من التعليم',
  Graduated = 'تخرج',
}

export enum WorkCapacityHead {
  AbleAndWorking = 'قادر ويعمل',
  AbleNotWorking = 'قادر ولا يعمل',
  UnableIllness = 'عاجز لمرض',
  UnableOldAge = 'عاجز لكبر سن',
}

export enum WorkCapacityChild {
  Student = 'طالب متفرغ',
  Works = 'يعمل',
  Searching = 'يبحث عن عمل',
  CannotWork = 'لا يقدر على العمل',
}

export enum WorkCapacityOther {
  AbleAndWorking = 'قادر ويعمل',
  AbleNotWorking = 'قادر ولا يعمل',
  Unable = 'غير قادر',
  Elderly = 'مسن',
}

export enum FamilyRelation {
  Father = 'أب',
  Mother = 'أم',
  FatherInLaw = 'حما / حماة',
  Grandparent = 'جد / جدة',
  Grandchild = 'حفيد / حفيدة',
  BrotherSister = 'أخ / أخت',
  Other = 'قريب آخر',
}

export enum HousingType {
  Owned = 'ملك',
  OldRent = 'إيجار قديم',
  NewRent = 'إيجار جديد',
  Shared = 'سكن عائلي مشترك',
  Informal = 'غرفة مشتركة / عشوائي',
  Homeless = 'لا يوجد',
}

export enum AssetType {
  None = 'لا يوجد',
  AgriculturalLand = 'أرض زراعية',
  Building = 'عقار أو منزل',
  Vehicle = 'تروسيكل / توكتوك / سيارة',
  Livestock = 'مواشي أو أغنام',
  CommercialActivity = 'كشك أو نشاط تجاري',
}

export enum HealthCoverage {
  None = 'لا يوجد',
  HealthInsurance = 'تأمين صحي',
  StateFunded = 'علاج على نفقة الدولة',
  Charity = 'تغطية من جمعية أخرى',
}

export enum DiseaseType {
  KidneyFailure = 'فشل كلوي',
  Cancer = 'أورام وسرطان',
  HeartDisease = 'أمراض القلب',
  DiabetesHypertension = 'سكر وضغط مزمن',
  DisabilityOrParalysis = 'إعاقة حركية أو شلل',
  MentalCondition = 'مرض نفسي أو عقلي',
  Other = 'مرض مزمن آخر',
}

// ─────────────────────────────────────────────
//  هياكل بيانات الأفراد والسكن والتقييم
// ─────────────────────────────────────────────

export interface IllnessRecord {
  hasIllness: boolean;
  diseaseTypes?: DiseaseType[];
  description?: string;
  monthlyTreatmentCost?: number;
  coverage?: HealthCoverage;
  medicalDocuments?: string[];
}

export interface HeadOfFamily {
  fullName: string;
  nationalId: string;
  phone: string;
  maritalStatus: MaritalStatus;
  education: EducationLevel;
  workCapacity: WorkCapacityHead;
  currentJob: string;
  illness: IllnessRecord;
  documents: {
    nationalIdFront?: string;
    nationalIdBack?: string;
    birthCertificate?: string;
    civilDocument?: string; // قسيمة طلاق أو شهادة وفاة
  };
}

export interface ChildMember {
  id: string;
  name: string;
  nationalId?: string;
  age?: number;
  educationStatus: ChildEducationStatus;
  maritalStatus?: MaritalStatus;
  workStatus: WorkCapacityChild;
  jobAndIncome?: string;
  illness: IllnessRecord;
  documents?: {
    nationalIdOrCert?: string;
  };
}

export interface OtherMember {
  id: string;
  name: string;
  relation: FamilyRelation;
  nationalId?: string;
  age?: number;
  maritalStatus: MaritalStatus;
  education: string;
  workCapacity: WorkCapacityOther;
  jobAndIncome?: string;
  illness: IllnessRecord;
  documents?: {
    nationalIdOrCert?: string;
  };
}

export interface HousingAndFinance {
  address: string;
  gpsCoordinates?: { lat: number; lng: number };
  housingType: HousingType;
  monthlyRent?: number;
  housingDesc: string;
  monthlyIncome: number;
  extraIncome: number;
  incomeDesc: string;
  hasExpat: boolean;
  expatDetails?: Array<{ personName: string; details: string }>;
  monthlyDebts: number;
  debtsDesc: string;
  assets: AssetType[];
  assetsDesc?: string;
}

export interface AidAssessment {
  reasons: AidReason[];
  aidType: AidType;
  aidFrequency?: AidFrequency;
  requestedAmount?: number;
  aidDesc: string;
  summary: string;
  priority: PriorityLevel;
}

export interface CaseForm {
  head: HeadOfFamily;
  children: ChildMember[];
  otherMembers: OtherMember[];
  housing: HousingAndFinance;
  assessment: AidAssessment;
}

export interface ChecklistItem {
  code: string; // e.g. "CL-01"
  label: string;
  met: boolean;
  note?: string;
}

// ─────────────────────────────────────────────
//  سجل الحالة الكامل (Database Entity & Client Model)
// ─────────────────────────────────────────────

export interface Case {
  id: string;
  caseNo: string; // صيغة: FC-2026-0014
  status: CaseStatus;
  form: CaseForm;
  completionScore: number; // 0 - 100%
  financialGap?: number; // الفجوة المالية الشهرية المحسوبة
  returnNote?: string; // تعليق المشرف عند إعادة الاستكمال
  area: string;
  totalMembers: number;
  referralSource?: string; // ترشيح مسجد، كشف قديم، إلخ
  assignedVolunteerId?: string;
  createdBy?: 'admin' | 'researcher';
  isUnreadAssignment?: boolean;
  createdAt: string;
  lastUpdatedAt: string;
}
