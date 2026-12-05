import type { MemberMedicalBlock, MemberProfile, UnifiedMobileSurveyData } from '@/types';

function toMemberMedicalProfile(medical: MemberMedicalBlock) {
  return {
    hasDisease: Boolean(medical.hasIllness),
    diseases: medical.diseases,
    description: medical.conditionDescription,
    monthlyTreatmentCost: Number(medical.monthlyTreatmentCost) || 0,
    coverage: medical.healthCoverage,
    reportDate: medical.latestReportDate,
    medicalDocs: {
      medicalReport: medical.attachments.recentMedicalReport,
      prescription: medical.attachments.treatmentPrescription,
      labsAndScans: medical.attachments.labTestsAndRays,
      insuranceCard: medical.attachments.insuranceCard,
    },
  };
}

export function buildSyncedMemberProfiles(
  survey: UnifiedMobileSurveyData
): MemberProfile[] {
  const { section2, section3, section4 } = survey;
  const headAge = typeof section2.age === 'number' ? section2.age : 0;
  const list: MemberProfile[] = [
    {
      id: 'mem-breadwinner',
      role: 'head',
      relation: 'رب الأسرة',
      fullName: section2.fullName.trim() || 'عائل الأسرة',
      nationalId: section2.nationalId,
      birthDate: section2.birthDate,
      age: headAge,
      isMinor: typeof section2.age === 'number' && section2.age < 18,
      maritalStatus: section2.maritalStatus,
      educationLevel: section2.educationLevel,
      workAbility: section2.workAbility,
      currentJob: section2.currentJob,
      medical: toMemberMedicalProfile(section2.medical),
      identityDocs: {
        idFront: section2.identityDocs.nationalIdFront,
        idBack: section2.identityDocs.nationalIdBack,
        birthCertificate: section2.identityDocs.birthCertificate,
      },
    },
  ];

  if (section3.hasChildren) {
    section3.children.forEach((c) => {
      const expatEntry = survey.section5.expatMembers.find((e) => e.memberId === c.id);
      const childAge = typeof c.age === 'number' ? c.age : 0;
      list.push({
        id: c.id,
        role: 'child',
        relation: 'ابن / ابنة',
        fullName: c.name.trim() || 'ابن / ابنة',
        nationalId: c.nationalId,
        birthDate: c.birthDate,
        age: childAge,
        isMinor: typeof c.age === 'number' && c.age < 18,
        educationLevel: c.educationStatus,
        workAbility: c.workStatus,
        isExpat: Boolean(expatEntry),
        expatDescription: expatEntry?.expatSituationDescription,
        medical: toMemberMedicalProfile(c.medical),
        identityDocs: {
          idFront: c.identityDocs.nationalIdFront,
          idBack: c.identityDocs.nationalIdBack,
          birthCertificate: c.identityDocs.birthCertificate,
        },
      });
    });
  }

  if (section4.hasOtherRelatives) {
    section4.relatives.forEach((r) => {
      const expatEntry = survey.section5.expatMembers.find((e) => e.memberId === r.id);
      const relAge = typeof r.age === 'number' ? r.age : 0;
      list.push({
        id: r.id,
        role: 'other',
        relation: r.relationToBreadwinner || 'فرد مقيم',
        fullName: r.fullNameQuad.trim() || 'فرد مقيم',
        nationalId: r.nationalId,
        birthDate: r.birthDate,
        age: relAge,
        isMinor: typeof r.age === 'number' && r.age < 18,
        maritalStatus: r.maritalStatus,
        educationLevel: r.educationLevel,
        workAbility: r.workAbility,
        isExpat: Boolean(expatEntry),
        expatDescription: expatEntry?.expatSituationDescription,
        medical: toMemberMedicalProfile(r.medical),
        identityDocs: {
          idFront: r.identityDocs.nationalIdFront,
          idBack: r.identityDocs.nationalIdBack,
          birthCertificate: r.identityDocs.birthCertificate,
        },
      });
    });
  }

  return list;
}
