import type {
  CaseStudyFamilyMember,
  MemberMedicalBlock,
  UnifiedMobileSurveyData,
} from '@/types';

function buildChronicBlock(
  medical: MemberMedicalBlock
): CaseStudyFamilyMember['chronicIllness'] {
  if (!medical.hasIllness) return undefined;
  return {
    conditionName:
      medical.diseases.join(' + ') +
      (medical.conditionDescription ? ` (${medical.conditionDescription})` : ''),
    monthlyCost: Number(medical.monthlyTreatmentCost) || 0,
    isCoveredByStateInsurance: medical.healthCoverage !== 'غير مؤمن عليه',
  };
}

export function extractSurveyFamilyMembers(
  mobileSurvey: UnifiedMobileSurveyData
): CaseStudyFamilyMember[] {
  const { section2, section3, section4 } = mobileSurvey;
  const members: CaseStudyFamilyMember[] = [
    {
      id: 'mem-breadwinner',
      orderNumber: 1,
      name: section2.fullName.trim() || 'عائل الأسرة',
      relation: 'عائل الأسرة (صاحب الملف)',
      maritalStatus: section2.maritalStatus,
      age: Number(section2.age) || 40,
      educationLevel: section2.educationLevel,
      workCapacity: section2.workAbility,
      currentJob:
        section2.currentJob?.trim() ||
        (section2.workAbility === 'لا يعمل' ||
        section2.workAbility === 'غير قادر على العمل'
          ? 'لا يعمل'
          : 'يعمل'),
      isPrimaryCaregiver: true,
      chronicIllness: buildChronicBlock(section2.medical),
    },
  ];

  if (section3.hasChildren) {
    section3.children.forEach((child, idx) => {
      members.push({
        id: child.id || `mem-child-${idx + 1}`,
        orderNumber: members.length + 1,
        name: child.name.trim() || `الابن ${idx + 1}`,
        relation: 'الابن / الابنة',
        maritalStatus: 'أعزب/عزباء',
        age: Number(child.age) || 10,
        educationLevel: child.educationStatus,
        workCapacity: Number(child.age) < 18 ? 'طفل / قاصر' : child.workStatus,
        currentJob: child.workStatus,
        isPrimaryCaregiver: false,
        chronicIllness: buildChronicBlock(child.medical),
      });
    });
  }

  if (section4.hasOtherRelatives) {
    section4.relatives.forEach((rel, idx) => {
      members.push({
        id: rel.id || `mem-rel-${idx + 1}`,
        orderNumber: members.length + 1,
        name: rel.fullNameQuad.trim() || `فرد مقيم ${idx + 1}`,
        relation: rel.relationToBreadwinner,
        maritalStatus: rel.maritalStatus,
        age: Number(rel.age) || 35,
        educationLevel: rel.educationLevel,
        workCapacity: rel.workAbility,
        currentJob: rel.workAbility,
        isPrimaryCaregiver: false,
        chronicIllness: buildChronicBlock(rel.medical),
      });
    });
  }

  return members;
}

export function summarizeSurveyMedicalCosts(mobileSurvey: UnifiedMobileSurveyData) {
  const { section2, section3, section4 } = mobileSurvey;
  const sickSummaries: string[] = [];
  const coverageSummaries: string[] = [];
  let totalMedicalCost = 0;

  const collect = (
    roleTitle: string,
    memberName: string,
    medical: MemberMedicalBlock
  ) => {
    if (!medical.hasIllness) return;
    totalMedicalCost += Number(medical.monthlyTreatmentCost) || 0;
    const desc = medical.conditionDescription ? ` — ${medical.conditionDescription}` : '';
    sickSummaries.push(
      `${roleTitle} (${memberName}): ${medical.diseases.join('، ') || 'مرض مزمن'}${desc}`
    );
    coverageSummaries.push(`${memberName}: ${medical.healthCoverage}`);
  };

  collect('عائل الأسرة', section2.fullName || 'العائل', section2.medical);
  if (section3.hasChildren) {
    section3.children.forEach((c, idx) =>
      collect('الابن/الابنة', c.name || `الابن ${idx + 1}`, c.medical)
    );
  }
  if (section4.hasOtherRelatives) {
    section4.relatives.forEach((r, idx) =>
      collect(r.relationToBreadwinner, r.fullNameQuad || `فرد ${idx + 1}`, r.medical)
    );
  }

  return { sickSummaries, coverageSummaries, totalMedicalCost };
}
