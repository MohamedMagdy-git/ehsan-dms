import type { UnifiedMobileSurveyData } from '@/types';
import { SURVEY_TERM_LABELS } from '@/lib/survey-constants';
import {
  createEmptyIdentityDocs,
  createEmptyMedicalBlock,
} from './egyptian-national-id';

export function createDefaultMobileSurvey(
  defaultManagerName: string = SURVEY_TERM_LABELS.defaultManagerName,
  visitDate: string = new Date().toISOString().split('T')[0]
): UnifiedMobileSurveyData {
  return {
    section1: {
      needReasons: ['فقراء'],
      caseManagerName: defaultManagerName,
      visitorName: defaultManagerName,
      visitDate,
      referralMethod: SURVEY_TERM_LABELS.defaultReferralMethod,
    },
    section2: {
      fullName: '',
      phone: '',
      nationalId: '',
      birthDate: '',
      age: 40,
      maritalStatus: 'متزوج/ة',
      educationLevel: 'ثانوي / دبلوم',
      workAbility: 'قادر ويعمل بشكل غير منتظم',
      currentJob: '',
      medical: createEmptyMedicalBlock(),
      identityDocs: createEmptyIdentityDocs(),
    },
    section3: {
      hasChildren: false,
      children: [],
    },
    section4: {
      hasOtherRelatives: false,
      relatives: [],
    },
    section5: {
      detailedAddress: '',
      gpsLocation: null,
      housingType: 'إيجار جديد',
      monthlyRentAmount: 0,
      housingDescription: '',
      basicMonthlyIncome: 0,
      basicIncomeDescription: '',
      additionalMonthlyIncome: 0,
      additionalIncomeDescription: '',
      incomeSourcesDescription: '',
      hasExpatMember: false,
      expatMembers: [],
      monthlyDebtsAmount: 0,
      debtsDescription: '',
      ownedAssets: ['لا يوجد'],
      assetsDescription: '',
    },
    section6: {
      requestedAidKind: 'مادية',
      recommendedSupportPackages: [],
      financialAidFrequency: 'بشكل دوري',
      proposedFinancialAmount: 0,
      estimatedInKindValue: 0,
      needDescription: '',
      caseSummaryDescription: '',
      additionalNotes: '',
      priorityRating: 4,
    },
  };
}
