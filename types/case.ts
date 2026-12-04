import type { CaseSurveyAnswers } from './survey';
import type { AssessmentFactorBreakdown } from './finance-and-team';
import type {
  AssistanceReason,
  LegacyCaseAssessment,
  LegacyCivilDocs,
  LegacyHousingAndFinance,
  MemberProfile,
} from './survey-legacy-bridge';

export type CaseStatus =
  | 'draft'          // مسودة
  | 'pending_review' // قيد المراجعة
  | 'needs_revision' // استكمال البيانات
  | 'approved'       // معتمدة
  | 'needs_update'   // تحديث البيانات (مرور 180 يوم)
  | 'deleted';       // محذوفة

export type PriorityLevel = 'critical' | 'high' | 'medium' | 'low';

export type HousingCondition = 'owned' | 'rent_stable' | 'rent_unstable' | 'dilapidated_urgent';
export type WorkCapacity = 'none' | 'partial' | 'full';
export type FoodInsecurityLevel = 'secure' | 'moderate' | 'severe';
export type PayoutMethod = 'cash_researcher' | 'e_wallet';

export interface HouseholdMember {
  id: string;
  name: string;
  relation: string;
  age: number;
  educationLevel: string;
  healthStatus?: string;
  workStatus: string;
  maritalStatus?: string;
  workCapacity?: string;
}

export interface CaseFinancials {
  directIncome: number;            // دخل رسمي/معاش (تكافل وكرامة، تأمينات)
  indirectIncome: number;          // دخل غير مباشر وعمل غير منتظم
  basicExpenses: number;           // مصاريف معيشة وغذاء وفواتير وإيجار
  medicalExpenses: number;         // علاج، غسيل كلى، أدوية شهرية
  externalAid: number;             // مساعدات خارجية منتظمة
  netFinancialGap: number;         // العجز الشهري المحسوب (المصاريف - الدخول)
  estimatedAssistanceNeed: number; // الاحتياج الشهري التقديري المقترح
}

export interface CaseVulnerability {
  hasChronicIllness: boolean;
  chronicIllnessDetails?: string;
  isOrphanHousehold: boolean;
  orphanCount: number;
  dependentsCount: number;
  housingCondition: HousingCondition;
  foodInsecurityLevel: FoodInsecurityLevel;
  workCapacity: WorkCapacity;
  confidenceScore: number;
  incompleteDocuments: boolean;
  exceptionApproved: boolean;
  exceptionApprovedBy?: string;
  exceptionReason?: string;
}

export interface MockAttachment {
  id: string;
  title: string;
  category:
    | 'national_id'
    | 'medical_report'
    | 'income_proof'
    | 'housing_contract'
    | 'field_video'
    | 'family_records'
    | 'utility_bill'
    | 'voice_memo';
  fileName: string;
  fileSize: string;
  uploadDate: string;
  url?: string;
  durationSeconds?: number;
}

export interface DocumentsChecklist {
  nationalIdsAdults: boolean;
  birthCertificatesMinors: boolean;
  insurancePrintOut: boolean;
  utilityReceipt: boolean;
  leaseContractOrRentReceipt: boolean;
  recentMedicalProof: boolean;
  deathOrDivorceCertificates: boolean;
}

export interface HousingFacilities {
  roofType: 'concrete' | 'wood_straw' | 'damaged';
  waterConnection: 'independent' | 'shared' | 'none';
  electricityMeter: 'formal' | 'code_meter' | 'none';
  hasPrivateBathroom: boolean;
  basicAppliancesAvailable: string[];
}

export interface BeneficiaryCase {
  id: string;
  code: string;
  primaryName: string;
  secondaryName?: string;
  fullName: string;
  nationalId: string;
  phone: string;
  secondaryPhone?: string;
  payoutMethod?: PayoutMethod;
  walletNumber?: string;
  governorate: string;
  district: string;
  address: string;
  assignedResearcher: string;
  researcherId?: string;
  registrationDate: string;
  status: CaseStatus;
  priority: PriorityLevel;
  priorityScore?: number;
  lastAssessmentDate: string;
  lastVisitDate: string;
  nextVisitDueDate: string;
  isVisitOverdue: boolean;
  householdMembers: HouseholdMember[];
  financials: CaseFinancials;
  vulnerability: CaseVulnerability;
  notes: string;
  historicalAssistanceTotal: number;
  attachments: MockAttachment[];
  documentsChecklist?: DocumentsChecklist;
  housingFacilities?: HousingFacilities;
  referralSource?: string;
  caseSummary?: string;
  researcherRecommendation?: string;
  recommendedAssistanceType?: string;
  recommendedMonthlyAmount?: number;
  researcherJustification?: string;
  adminRevisionNote?: string;
  gpsLocation?: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    mapsUrl?: string;
  };
  directionsNote?: string;
  voiceNoteUrl?: string;
  voiceNoteDuration?: number;
  surveyAnswers?: CaseSurveyAnswers;
  surveyCompleteness?: {
    completenessPercentage: number;
    missingItems: string[];
    recordedAt: string;
  };
  // حقول النموذج الموحد المتزامنة للاستعلام والتقييم
  assistanceReasons?: AssistanceReason[];
  members?: MemberProfile[];
  housingAndFinance?: LegacyHousingAndFinance;
  civilDocs?: LegacyCivilDocs;
  assessment?: LegacyCaseAssessment;
  assessmentFactors?: AssessmentFactorBreakdown;
}
