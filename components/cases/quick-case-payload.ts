import type { BeneficiaryCase } from '@/types';
import { createDefaultMobileSurvey } from '@/components/research/case-study/utils/default-survey';

export interface QuickCaseDraftInput {
  fullName: string;
  nickname?: string;
  phone: string;
  governorate: string;
  district: string;
  needReasons: string[];
  referralSource: string;
  assignedResearcher: string;
}

export function normalizeQuickPhoneDigits(raw: string): string {
  return String(raw || '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/\s+/g, '')
    .trim();
}

export function buildQuickCaseDraftPayload(
  input: QuickCaseDraftInput
): Omit<BeneficiaryCase, 'id' | 'code' | 'historicalAssistanceTotal' | 'isVisitOverdue'> {
  const today = new Date().toISOString().split('T')[0];
  const cleanName = input.fullName.trim();
  const cleanPhone = normalizeQuickPhoneDigits(input.phone);

  const mobileSurvey = createDefaultMobileSurvey(input.assignedResearcher, today);
  mobileSurvey.section1.needReasons = [...input.needReasons];
  mobileSurvey.section1.caseManagerName = input.assignedResearcher;
  mobileSurvey.section1.visitorName = input.assignedResearcher;
  mobileSurvey.section1.referralMethod = input.referralSource;
  mobileSurvey.section2.fullName = cleanName;
  mobileSurvey.section2.phone = cleanPhone;

  return {
    primaryName: cleanName,
    secondaryName: input.nickname?.trim() || undefined,
    fullName: cleanName,
    nationalId: '',
    phone: cleanPhone,
    payoutMethod: 'cash_researcher',
    governorate: input.governorate || 'القاهرة',
    district: input.district.trim() || 'وسط البلد',
    address: 'العنوان بانتظار المعاينة الميدانية',
    assignedResearcher: input.assignedResearcher,
    registrationDate: today,
    status: 'draft',
    priority: 'medium',
    lastAssessmentDate: today,
    lastVisitDate: '',
    nextVisitDueDate: today,
    householdMembers: [
      {
        id: `mem-head-${Date.now()}`,
        name: cleanName,
        relation: 'عائل الأسرة',
        age: 40,
        educationLevel: 'ثانوي / دبلوم',
        workStatus: 'قادر ويعمل بشكل غير منتظم',
      },
    ],
    financials: {
      directIncome: 0,
      indirectIncome: 0,
      basicExpenses: 0,
      medicalExpenses: 0,
      externalAid: 0,
      netFinancialGap: 0,
      estimatedAssistanceNeed: 0,
    },
    vulnerability: {
      hasChronicIllness: input.needReasons.includes('أمراض'),
      isOrphanHousehold: input.needReasons.includes('أيتام'),
      orphanCount: 0,
      dependentsCount: 0,
      housingCondition: 'rent_stable',
      foodInsecurityLevel: 'moderate',
      workCapacity: 'partial',
      confidenceScore: 60,
      incompleteDocuments: true,
      exceptionApproved: false,
    },
    notes: '',
    referralSource: input.referralSource,
    assistanceReasons: [...input.needReasons],
    attachments: [],
    surveyAnswers: {
      schemaVersion: 2,
      mobileSurvey,
    },
  };
}
