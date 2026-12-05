import type {
  BreadwinnerEducationLevel,
  BreadwinnerMaritalStatus,
  BreadwinnerWorkAbility,
  ChildEducationStatus,
  ChildWorkStatus,
  DiseaseCategory12,
  HealthCoverageType,
  NeedReasonCategory,
  PayoutScheduleType,
  RelativeEducationLevel,
  RelativeRelationType,
  RequestedAidKind,
  SurveyAssetCategory,
  SurveyHousingType,
  SurveyPriorityRating,
} from './survey';

/**
 * @deprecated طبقة توافق انتقالية للوحدات التي ستُستبدل أو تُحذف في المراحل 4–6
 * يجب الاعتماد على UnifiedMobileSurveyData و SurveySection* في أي كود جديد.
 */
export type AssistanceReason = NeedReasonCategory;
export type AssistanceCategoryType = RequestedAidKind | '';
export type CashAssistanceFrequency = PayoutScheduleType;
export type DiseaseCategory = DiseaseCategory12;
export type HeadEducationLevel = BreadwinnerEducationLevel | '';
export type HeadWorkAbility = BreadwinnerWorkAbility | '';
export type ChildEducationLevel = ChildEducationStatus | '';
export type ChildWorkAbility = ChildWorkStatus | '';
export type OtherMemberRelation = RelativeRelationType | '';
export type OtherMemberEducationLevel = RelativeEducationLevel | '';
export type OtherMemberWorkAbility = BreadwinnerWorkAbility | '';
export type MemberMaritalStatus = BreadwinnerMaritalStatus | '';
export type MedicalCoverageType = HealthCoverageType | '';
export type HousingOwnershipStatus = SurveyHousingType | '';
export type HouseholdAssetType = SurveyAssetCategory;
export type NumericPriorityLevel = SurveyPriorityRating;

export interface SkippedSurveyQuestion {
  stepId?: string;
  label: string;
  memberName?: string;
  section?: string;
}

export interface LegacyIdentityAttachments {
  idFront?: string;
  idBack?: string;
  birthCertificate?: string;
  nationalIdFront?: string;
  nationalIdBack?: string;
}

export interface MemberMedicalProfile {
  hasDisease: boolean;
  diseases: DiseaseCategory12[];
  description?: string;
  monthlyTreatmentCost: number;
  coverage?: string;
  reportDate?: string;
  medicalDocs?: {
    medicalReport?: string;
    prescription?: string;
    labsAndScans?: string;
    labTests?: string;
    insuranceCard?: string;
  };
}

export interface MemberProfile {
  id: string;
  role: 'head' | 'child' | 'other';
  fullName: string;
  name?: string;
  relation: string;
  nationalId?: string;
  birthDate?: string;
  age: number;
  isMinor?: boolean;
  maritalStatus?: string;
  educationLevel?: string;
  workAbility?: string;
  workStatus?: string;
  currentJob?: string;
  isExpat?: boolean;
  expatDescription?: string;
  identityDocs?: LegacyIdentityAttachments;
  medical: MemberMedicalProfile;
}

export interface LegacyHousingAndFinance {
  detailedAddress: string;
  location?: { lat: number; lng: number } | null;
  housingStatus: HousingOwnershipStatus;
  monthlyRent: number;
  housingDescription?: string;
  baseMonthlyIncome: number;
  additionalMonthlyIncome: number;
  incomeSourcesDescription?: string;
  hasExpatMember?: boolean;
  monthlyDebtsAndInstallments: number;
  debtsDescription?: string;
  assets?: HouseholdAssetType[];
  assetsDescription?: string;
}

export interface LegacyCivilDocs {
  deathCertificate?: string;
  divorceCertificate?: string;
}

export interface LegacyCaseAssessment {
  assistanceType: AssistanceCategoryType;
  cashFrequency?: CashAssistanceFrequency;
  estimatedAmount: number;
  needDescription: string;
  caseSummary: string;
  suggestedPriorityLevel: NumericPriorityLevel;
  priorityLevel: NumericPriorityLevel;
  skippedQuestions?: SkippedSurveyQuestion[];
}
