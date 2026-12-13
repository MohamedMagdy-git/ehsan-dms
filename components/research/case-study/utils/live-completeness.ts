import type { BeneficiaryCase, PriorityLevel, UnifiedMobileSurveyData } from '@/types';
import {
  calculateFieldSurveyCompleteness,
  SURVEY_SECTIONS,
  type SurveyCompletenessResult,
  type SurveySectionId,
} from '@/lib/survey-completeness';
import { UNIFIED_SURVEY_SECTIONS } from '@/lib/survey-constants';
import type { SurveyStepNumber } from '../types';

function mapRatingToPriority(rating?: number | null): PriorityLevel | undefined {
  if (!rating) return undefined;
  if (rating >= 5) return 'critical';
  if (rating === 4) return 'high';
  if (rating === 3) return 'medium';
  return 'low';
}

export function getStepNumberForSectionId(sectionId: SurveySectionId): SurveyStepNumber {
  const match = SURVEY_SECTIONS.find((s) => s.id === sectionId);
  const order = match?.order ?? 1;
  if (order >= 1 && order <= 6) return order as SurveyStepNumber;
  return 1;
}

export function getShortStepTitle(stepNumber: SurveyStepNumber): string {
  const match = UNIFIED_SURVEY_SECTIONS.find((s) => s.id === stepNumber);
  return match?.shortTitle || '';
}

export interface MissingSurveyEntry {
  id: string;
  label: string;
  stepNumber: SurveyStepNumber;
  stepTitle: string;
  fieldId?: string;
}

const FALLBACK_FIELD_ID_BY_KEY: Record<string, string> = {
  s1_need_reasons: 'field-s1-need-reasons',
  s1_case_manager: 'field-s1-case-manager',
  s1_visit_date: 'field-s1-visit-date',
  s1_referral_method: 'field-s1-referral-method',
  s1_death_divorce_cert: 'field-s1-death-divorce-cert',
  s2_full_name: 'field-s2-full-name',
  s2_phone: 'field-s2-phone',
  s2_national_id_age: 'field-s2-national-id',
  s2_marital_status: 'field-s2-marital-status',
  s2_education_work: 'field-s2-education-level',
  s2_medical_block: 'field-breadwinner-medical-block',
  s2_identity_docs: 'field-breadwinner-id-front',
  s3_children_details: 'field-s3-children-add',
  s4_relatives_details: 'field-s4-relatives-add',
  s5_address_gps: 'field-s5-detailed-address',
  s5_housing_type: 'field-s5-housing-type',
  s5_monthly_rent: 'field-s5-monthly-rent',
  s5_housing_description: 'field-s5-housing-description',
  s5_income_sources: 'field-s5-income-sources',
  s5_expat_members: 'field-s5-expat-members',
  s5_debts_installments: 'field-s5-debts-description',
  s5_owned_assets: 'field-s5-owned-assets',
  s6_requested_aid: 'field-s6-proposed-financial-amount',
  s6_need_description: 'field-s6-need-description',
  s6_case_summary: 'field-s6-case-summary',
  s6_priority_rating: 'field-s6-priority-rating',
};

export function extractMissingSurveyEntries(
  completeness: SurveyCompletenessResult
): MissingSurveyEntry[] {
  return completeness.questions
    .filter((q) => q.isMissingRequired)
    .map((q) => {
      const stepNumber = getStepNumberForSectionId(q.sectionId);
      return {
        id: q.key,
        label: q.missingLabel || q.question,
        stepNumber,
        stepTitle: getShortStepTitle(stepNumber),
        fieldId: q.fieldId || FALLBACK_FIELD_ID_BY_KEY[q.key],
      };
    });
}

export function computeLiveSurveyCompleteness(
  mobileSurvey: UnifiedMobileSurveyData,
  existingCase?: BeneficiaryCase | null
): SurveyCompletenessResult {
  const syntheticCase: BeneficiaryCase = {
    id: existingCase?.id || 'live-preview',
    code: existingCase?.code || 'EHS-LIVE',
    primaryName: mobileSurvey.section2.fullName.trim() || existingCase?.primaryName || '',
    fullName: mobileSurvey.section2.fullName.trim() || existingCase?.fullName || '',
    nationalId: mobileSurvey.section2.nationalId.trim() || existingCase?.nationalId || '',
    phone: mobileSurvey.section2.phone.trim() || existingCase?.phone || '',
    governorate: existingCase?.governorate || 'القاهرة',
    district: existingCase?.district || '',
    address: mobileSurvey.section5.detailedAddress.trim() || existingCase?.address || '',
    assignedResearcher:
      mobileSurvey.section1.caseManagerName.trim() ||
      existingCase?.assignedResearcher ||
      '',
    registrationDate: existingCase?.registrationDate || mobileSurvey.section1.visitDate,
    status: existingCase?.status || 'draft',
    priority:
      mapRatingToPriority(mobileSurvey.section6.priorityRating) ||
      existingCase?.priority ||
      'medium',
    lastAssessmentDate: mobileSurvey.section1.visitDate,
    lastVisitDate: mobileSurvey.section1.visitDate,
    nextVisitDueDate: existingCase?.nextVisitDueDate || mobileSurvey.section1.visitDate,
    isVisitOverdue: false,
    householdMembers: existingCase?.householdMembers || [],
    financials: existingCase?.financials || {
      directIncome: 0,
      indirectIncome: 0,
      basicExpenses: 0,
      medicalExpenses: 0,
      externalAid: 0,
      netFinancialGap: 0,
      estimatedAssistanceNeed: 0,
    },
    vulnerability: existingCase?.vulnerability || {
      hasChronicIllness: false,
      isOrphanHousehold: false,
      orphanCount: 0,
      dependentsCount: 0,
      housingCondition: 'rent_unstable',
      foodInsecurityLevel: 'moderate',
      workCapacity: 'partial',
      confidenceScore: 80,
      incompleteDocuments: false,
      exceptionApproved: false,
    },
    notes: existingCase?.notes || '',
    historicalAssistanceTotal: existingCase?.historicalAssistanceTotal || 0,
    attachments: existingCase?.attachments || [],
    surveyAnswers: {
      schemaVersion: 2,
      submittedAt: new Date().toISOString(),
      visitDate: mobileSurvey.section1.visitDate,
      mobileSurvey,
    },
  };

  return calculateFieldSurveyCompleteness(syntheticCase);
}
