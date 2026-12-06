import type { BeneficiaryCase, UnifiedMobileSurveyData } from '@/types';
import type { HouseholdReviewRow, SickMemberEntry } from './review-modal-sections';

export interface ReviewCaseDerivedData {
  sickMemberEntries: SickMemberEntry[];
  unifiedHouseholdRows: HouseholdReviewRow[];
  basicIncome: number;
  additionalIncome: number;
  totalIncome: number;
  rentMonthlyAmount: number;
  debtsMonthlyAmount: number;
  totalMedicalMonthlyCost: number;
  totalExpenses: number;
  calculatedGap: number;
  effectiveVoiceUrl: string | null;
  effectiveVoiceDuration: number;
}

export function buildReviewCaseDerivedData(
  caseItem: BeneficiaryCase,
  ms: UnifiedMobileSurveyData
): ReviewCaseDerivedData {
  const sickMemberEntries: SickMemberEntry[] = [];
  if (ms.section2.medical.hasIllness) {
    sickMemberEntries.push({
      memberLabel: `عائل الأسرة (${ms.section2.fullName || 'العائل'})`,
      diseasesText: ms.section2.medical.diseases.join(' · ') || 'مرض مزمن',
      description: ms.section2.medical.conditionDescription || 'غير مسجل',
      monthlyCost: Number(ms.section2.medical.monthlyTreatmentCost) || 0,
      coverage: ms.section2.medical.healthCoverage || 'غير محدد',
      reportDate: ms.section2.medical.latestReportDate || 'غير مسجل',
    });
  }
  if (ms.section3.hasChildren) {
    ms.section3.children.forEach((ch, idx) => {
      if (ch.medical.hasIllness) {
        sickMemberEntries.push({
          memberLabel: `الابن/الابنة (${ch.name || idx + 1})`,
          diseasesText: ch.medical.diseases.join(' · ') || 'مرض مزمن',
          description: ch.medical.conditionDescription || 'غير مسجل',
          monthlyCost: Number(ch.medical.monthlyTreatmentCost) || 0,
          coverage: ch.medical.healthCoverage || 'غير محدد',
          reportDate: ch.medical.latestReportDate || 'غير مسجل',
        });
      }
    });
  }
  if (ms.section4.hasOtherRelatives) {
    ms.section4.relatives.forEach((rel, idx) => {
      if (rel.medical.hasIllness) {
        sickMemberEntries.push({
          memberLabel: `${rel.relationToBreadwinner} (${rel.fullNameQuad || idx + 1})`,
          diseasesText: rel.medical.diseases.join(' · ') || 'مرض مزمن',
          description: rel.medical.conditionDescription || 'غير مسجل',
          monthlyCost: Number(rel.medical.monthlyTreatmentCost) || 0,
          coverage: rel.medical.healthCoverage || 'غير محدد',
          reportDate: rel.medical.latestReportDate || 'غير مسجل',
        });
      }
    });
  }

  const totalMedicalMonthlyCost =
    sickMemberEntries.reduce((sum, item) => sum + item.monthlyCost, 0) ||
    Number(caseItem.financials?.medicalExpenses) ||
    0;
  const isRentHousing =
    ms.section5.housingType === 'إيجار قديم' || ms.section5.housingType === 'إيجار جديد';
  const rentMonthlyAmount = isRentHousing ? Number(ms.section5.monthlyRentAmount) || 0 : 0;
  const debtsMonthlyAmount = Number(ms.section5.monthlyDebtsAmount) || 0;
  const basicIncome =
    Number(ms.section5.basicMonthlyIncome) || Number(caseItem.financials?.directIncome) || 0;
  const additionalIncome =
    Number(ms.section5.additionalMonthlyIncome) || Number(caseItem.financials?.indirectIncome) || 0;
  const totalIncome = basicIncome + additionalIncome;
  const totalExpenses =
    (rentMonthlyAmount || Number(caseItem.financials?.basicExpenses) || 0) +
    debtsMonthlyAmount +
    totalMedicalMonthlyCost;
  const calculatedGap =
    caseItem.financials?.netFinancialGap ?? Math.max(0, totalExpenses - totalIncome);

  const unifiedHouseholdRows: HouseholdReviewRow[] = [
    {
      id: 'row-breadwinner',
      relation: 'عائل الأسرة',
      name: ms.section2.fullName || caseItem.primaryName || caseItem.fullName,
      maritalStatus: ms.section2.maritalStatus,
      age: Number(ms.section2.age) || 40,
      education: ms.section2.educationLevel,
      workAbility: ms.section2.workAbility,
      job: ms.section2.currentJob || ms.section2.workAbility,
    },
    ...(ms.section3.hasChildren
      ? ms.section3.children.map((ch, idx) => ({
          id: ch.id || `row-child-${idx}`,
          relation: 'الابن / الابنة',
          name: ch.name || `الابن ${idx + 1}`,
          maritalStatus: 'أعزب/عزباء',
          age: Number(ch.age) || 10,
          education: ch.educationStatus,
          workAbility: Number(ch.age) < 18 ? 'قاصر' : ch.workStatus,
          job: ch.workStatus,
        }))
      : []),
    ...(ms.section4.hasOtherRelatives
      ? ms.section4.relatives.map((rel, idx) => ({
          id: rel.id || `row-rel-${idx}`,
          relation: rel.relationToBreadwinner,
          name: rel.fullNameQuad || `فرد مقيم ${idx + 1}`,
          maritalStatus: rel.maritalStatus,
          age: Number(rel.age) || 35,
          education: rel.educationLevel,
          workAbility: rel.workAbility,
          job: rel.workAbility,
        }))
      : []),
  ];

  const voiceAttachment = caseItem.attachments?.find(
    (a) =>
      a.category === 'voice_memo' ||
      a.fileName.endsWith('.webm') ||
      a.fileName.endsWith('.mp3') ||
      a.fileName.endsWith('.wav')
  );

  return {
    sickMemberEntries,
    unifiedHouseholdRows,
    basicIncome,
    additionalIncome,
    totalIncome,
    rentMonthlyAmount,
    debtsMonthlyAmount,
    totalMedicalMonthlyCost,
    totalExpenses,
    calculatedGap,
    effectiveVoiceUrl: caseItem.voiceNoteUrl || voiceAttachment?.url || null,
    effectiveVoiceDuration: caseItem.voiceNoteDuration || voiceAttachment?.durationSeconds || 18,
  };
}
