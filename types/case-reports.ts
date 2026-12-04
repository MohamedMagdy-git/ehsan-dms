import type { CaseStatus, HousingCondition, PriorityLevel } from './case';
import type { UnifiedMobileSurveyData } from './survey';
import type { DocumentsChecklist, HousingFacilities } from './case';

export interface CaseStudyFamilyMember {
  id: string;
  orderNumber: number;
  name: string;
  relation: string;
  maritalStatus: string;
  age: number | string;
  educationLevel: string;
  workCapacity: string;
  currentJob: string;
  isPrimaryCaregiver?: boolean;
  chronicIllness?: {
    diseaseId?: string;
    conditionName: string;
    monthlyCost: number;
    isCoveredByStateInsurance: boolean;
  };
}

export interface CaseExecutiveSummary {
  recommendedDecision: 'high_priority' | 'medium_priority' | 'ineligible';
  justificationText: string;
  checklistAlerts: string[];
}

export interface CaseStudyReport {
  id: string;
  caseId?: string;
  caseName: string;
  visitorName: string;
  visitDate: string;
  address: string;
  contactPhone: string;
  secondaryPhone?: string;
  referralSource: string;
  priorityLevel: PriorityLevel;
  housingStatus: HousingCondition | string;
  caseSummary: string;
  landmarkAddress?: string;
  gpsLocation?: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    mapsUrl?: string;
  };
  housingFacilities?: HousingFacilities;
  familyMembers: CaseStudyFamilyMember[];
  basicIncomeSources: string;
  basicIncomeAmount: number;
  additionalIncomeSources: string;
  additionalIncomeAmount: number;
  familyAssets: string;
  debtsAndObligations: string;
  monthlyBasicExpenses: number;
  monthlyDebtsInstallments: number;
  netFinancialGap: number;
  financialGapDocumentation: string;
  medicalConditionDescription: string;
  chronicVerification: string;
  monthlyMedicalCosts: number;
  stateHealthInsuranceDetails: string;
  attachments: DocumentsChecklist & {
    uploadedFiles?: Array<{
      id: string;
      title: string;
      category: string;
      fileName: string;
      progress: number;
      status: 'uploading' | 'completed';
      url?: string;
      durationSeconds?: number;
    }>;
  };
  recommendedAssistanceType?: string;
  recommendedMonthlyAmount?: number;
  additionalNotesAndRemarks?: string;
  voiceNoteUrl?: string;
  voiceNoteDuration?: number;
  executiveSummary?: CaseExecutiveSummary;
  mobileSurvey: UnifiedMobileSurveyData;
  completenessPercentage?: number;
  missingItems?: string[];
  status: 'pending_review' | CaseStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CaseResearchReport {
  id: string;
  caseId: string;
  caseCode: string;
  caseName: string;
  researcherName: string;
  researcherId?: string;
  reportDate: string;
  visitType: 'initial_field' | 'periodic_followup' | 'emergency_check';
  housingNotes: string;
  incomeObservations: string;
  healthObservations: string;
  recommendations: string;
  trustScore: number;
  documentsStatus: 'complete' | 'incomplete_trusted' | 'incomplete_questionable';
  assessedScore: number;
}

export interface FieldVisit {
  id: string;
  caseId: string;
  caseCode: string;
  caseName: string;
  researcherName: string;
  researcherId?: string;
  visitDate: string;
  scheduledNextDate: string;
  status: 'completed' | 'scheduled' | 'overdue';
  observations: string;
  recommendedChanges: string;
  attachmentsCount: number;
  voiceNoteUrl?: string;
  gpsLocation?: {
    latitude: number;
    longitude: number;
    mapsUrl?: string;
  };
  checklistSummary?: Record<string, boolean>;
}

export type CaseNoteCategory =
  | 'general'
  | 'followup'
  | 'committee'
  | 'financial'
  | 'warning'
  | 'urgent';

export interface CaseNote {
  id: string;
  caseId: string;
  authorName: string;
  authorRole: string;
  authorId?: string;
  authorUserId?: string;
  isPrivate: boolean;
  content: string;
  createdAt: string;
  timestamp: number;
  category?: CaseNoteCategory;
}
