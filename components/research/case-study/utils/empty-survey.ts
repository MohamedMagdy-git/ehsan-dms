import type { UnifiedMobileSurveyData } from '@/types';
import {
  createEmptyIdentityDocs,
  createEmptyMedicalBlock,
} from './egyptian-national-id';

/**
 * الحالة المبدئية الصفرية للاستمارة (Clean Slate Initial State)
 * تُستخدم حصراً عند إنشاء استمارة بحث ميداني جديدة لضمان خلوها التام من أي قيم موروثة أو افتراضية.
 */
export function createEmptySurveyInitialState(): UnifiedMobileSurveyData {
  return {
    section1: {
      needReasons: [],
      caseManagerName: '',
      visitorName: '',
      visitDate: '',
      referralMethod: '',
    },
    section2: {
      fullName: '',
      phone: '',
      nationalId: '',
      birthDate: '',
      age: null,
      gender: '',
      maritalStatus: '',
      educationLevel: '',
      workAbility: '',
      currentJob: '',
      medical: createEmptyMedicalBlock(false),
      identityDocs: createEmptyIdentityDocs(),
    },
    section3: {
      hasChildren: null,
      children: [],
    },
    section4: {
      hasOtherRelatives: null,
      relatives: [],
    },
    section5: {
      detailedAddress: '',
      gpsLocation: null,
      housingType: '',
      monthlyRentAmount: 0,
      housingDescription: '',
      basicMonthlyIncome: 0,
      basicIncomeDescription: '',
      additionalMonthlyIncome: 0,
      additionalIncomeDescription: '',
      incomeSourcesDescription: '',
      hasExpatMember: null,
      expatMembers: [],
      monthlyDebtsAmount: 0,
      debtsDescription: '',
      ownedAssets: [],
      assetsDescription: '',
    },
    section6: {
      requestedAidKind: '',
      recommendedSupportPackages: [],
      financialAidFrequency: undefined,
      proposedFinancialAmount: 0,
      estimatedInKindValue: 0,
      needDescription: '',
      caseSummaryDescription: '',
      additionalNotes: '',
      priorityRating: null,
    },
  };
}

export const emptySurveyInitialState: UnifiedMobileSurveyData =
  createEmptySurveyInitialState();
