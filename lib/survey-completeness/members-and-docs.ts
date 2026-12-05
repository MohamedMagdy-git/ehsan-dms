import type {
  BeneficiaryCase,
  MemberMedicalBlock,
  MemberProfile,
  MockAttachment,
  UnifiedMobileSurveyData,
} from '@/types';
import { checkVisitOverdueStatus } from '@/services/scoring-engine';
import { hydrateMobileSurveyFromCase } from '@/components/research/case-study/utils/report-builder';
import { buildSyncedMemberProfiles } from '@/components/research/case-study/utils/edit-case-members-sync';
import type { CoreDocumentsStats } from './types';

/**
 * التحقق من حداثة التقرير الطبي أو الزيارة خلال آخر 6 شهور (180 يوماً)
 */
export function isReportWithinSixMonths(
  reportDateStr?: string,
  referenceDateStr: string = '2026-11-15'
): boolean {
  if (!reportDateStr) return false;
  const check = checkVisitOverdueStatus(reportDateStr, 180, referenceDateStr, 180);
  return !check.isOverdue;
}

/**
 * تصفية المرفقات الورقية والمستندات الفعلية واستبعاد التسجيلات الصوتية من عدّ الأوراق
 */
export function getNonVoiceAttachments(attachments?: MockAttachment[]): MockAttachment[] {
  return (attachments || []).filter((a) => {
    const fileLower = (a.fileName || '').toLowerCase();
    const cat = a.category as string;
    return (
      cat !== 'voice_memo' &&
      cat !== 'housing_contract' &&
      cat !== 'utility_bill' &&
      !fileLower.endsWith('.webm') &&
      !fileLower.endsWith('.mp3') &&
      !fileLower.endsWith('.wav')
    );
  });
}

export function getResolvedMobileSurvey(c: BeneficiaryCase): UnifiedMobileSurveyData {
  if (c.surveyAnswers?.mobileSurvey) {
    return c.surveyAnswers.mobileSurvey;
  }
  return hydrateMobileSurveyFromCase(c, c.assignedResearcher || 'أ. هبة الشامي');
}

/**
 * دالة موحدة لاستخراج وتوحيد بيانات أفراد الأسرة (بديلة عن محرك الـ 23 بنداً القديم)
 */
export function getUnifiedMembers(caseData: BeneficiaryCase): MemberProfile[] {
  if (Array.isArray(caseData.members) && caseData.members.length > 0) {
    return caseData.members;
  }

  if (caseData.surveyAnswers?.mobileSurvey) {
    return buildSyncedMemberProfiles(caseData.surveyAnswers.mobileSurvey);
  }

  return (caseData.householdMembers || []).map((hm, idx) => {
    const isHead =
      idx === 0 || hm.relation.includes('رب الأسرة') || hm.relation.includes('مسنة');
    const isChild =
      !isHead && (hm.relation.includes('ابن') || hm.relation.includes('ابنة'));
    const isMinor = hm.age < 18;
    const hasDisease =
      Boolean(hm.healthStatus) &&
      !hm.healthStatus?.includes('سليم') &&
      !hm.healthStatus?.includes('مستقر');

    return {
      id: hm.id || `m-${idx + 1}`,
      role: isHead ? 'head' : isChild ? 'child' : 'other',
      fullName: hm.name,
      relation: isHead ? 'عائل الأسرة' : hm.relation,
      nationalId: isHead ? caseData.nationalId : undefined,
      age: hm.age,
      isMinor,
      maritalStatus: hm.maritalStatus,
      educationLevel: hm.educationLevel,
      workAbility: hm.workCapacity,
      currentJob: hm.workStatus,
      medical: {
        hasDisease,
        diseases: hasDisease ? ['مرض آخر'] : [],
        description: hm.healthStatus,
        monthlyTreatmentCost: isHead ? caseData.financials?.medicalExpenses || 0 : 0,
      },
    };
  });
}

/**
 * دالة موحدة لاحتساب نسبة وعدد الأوراق الأساسية الـ 4 في التقرير:
 * (بطاقات البالغين · شهادات ميلاد القُصّر · شهادة الوفاة / قسيمة الطلاق · إثباتات المرض الحديثة)
 */
export function getCoreDocumentsStats(c: BeneficiaryCase): CoreDocumentsStats {
  const nonVoiceAttachments = getNonVoiceAttachments(c.attachments);
  const ms = getResolvedMobileSurvey(c);

  const hasBreadwinnerId = Boolean(
    ms.section2.identityDocs.nationalIdFront || ms.section2.identityDocs.nationalIdBack
  );
  const adultIdsDone = Boolean(
    hasBreadwinnerId ||
      c.documentsChecklist?.nationalIdsAdults ||
      nonVoiceAttachments.some((a) => a.category === 'national_id')
  );

  const minorChildren = ms.section3.hasChildren
    ? ms.section3.children.filter((ch) => (Number(ch.age) || 0) < 18)
    : [];
  const minorRelatives = ms.section4.hasOtherRelatives
    ? ms.section4.relatives.filter((r) => (Number(r.age) || 0) < 18)
    : [];
  const totalMinors = minorChildren.length + minorRelatives.length;
  const hasMinorCertsInSurvey =
    totalMinors === 0 ||
    minorChildren.every((ch) => Boolean(ch.identityDocs.birthCertificate)) ||
    Boolean(c.documentsChecklist?.birthCertificatesMinors);
  const minorCertsDone =
    totalMinors === 0
      ? true
      : Boolean(
          hasMinorCertsInSurvey ||
            nonVoiceAttachments.some((a) => a.category === 'family_records')
        );

  const needsDeathOrDivorce =
    ms.section1.needReasons.includes('أيتام') ||
    ms.section2.maritalStatus === 'أرمل/ة' ||
    ms.section2.maritalStatus === 'مطلق/ة';
  const hasDeathOrDivorceInSurvey = Boolean(
    ms.section1.deathOrDivorceCertificateFile ||
      ms.section2.deathOrDivorceCertificateFile ||
      c.documentsChecklist?.deathOrDivorceCertificates
  );
  const deathOrDivorceDone = needsDeathOrDivorce ? hasDeathOrDivorceInSurvey : true;

  const sickBlocks: MemberMedicalBlock[] = [];
  if (ms.section2.medical.hasIllness) sickBlocks.push(ms.section2.medical);
  if (ms.section3.hasChildren) {
    ms.section3.children.forEach((ch) => {
      if (ch.medical.hasIllness) sickBlocks.push(ch.medical);
    });
  }
  if (ms.section4.hasOtherRelatives) {
    ms.section4.relatives.forEach((r) => {
      if (r.medical.hasIllness) sickBlocks.push(r.medical);
    });
  }
  const hasSickMembers = sickBlocks.length > 0;
  const allSickHaveDocs =
    !hasSickMembers ||
    sickBlocks.every((mb) =>
      Boolean(
        mb.attachments.recentMedicalReport ||
          mb.attachments.treatmentPrescription ||
          mb.attachments.labTestsAndRays
      )
    );
  const medicalProofDone = hasSickMembers
    ? Boolean(
        allSickHaveDocs ||
          (c.documentsChecklist?.recentMedicalProof &&
            nonVoiceAttachments.some((a) => a.category === 'medical_report'))
      )
    : true;

  const checks: Array<{
    label: string;
    done: boolean;
    applicable: boolean;
    statusLabel?: string;
  }> = [
    {
      label: 'بطاقات البالغين',
      done: adultIdsDone,
      applicable: true,
      statusLabel: adultIdsDone ? 'مكتمل' : 'ناقص',
    },
    {
      label: 'شهادات ميلاد القُصّر',
      done: minorCertsDone,
      applicable: totalMinors > 0,
      statusLabel: totalMinors === 0 ? 'لا يوجد قُصّر' : minorCertsDone ? 'مكتمل' : 'ناقص',
    },
    {
      label: 'شهادة الوفاة / قسيمة الطلاق',
      done: deathOrDivorceDone,
      applicable: needsDeathOrDivorce,
      statusLabel: !needsDeathOrDivorce
        ? 'غير مطلوب'
        : deathOrDivorceDone
        ? 'مكتمل'
        : 'ناقص',
    },
    {
      label: 'إثباتات المرض الحديثة',
      done: medicalProofDone,
      applicable: hasSickMembers,
      statusLabel: !hasSickMembers ? 'لا يوجد مرضى' : medicalProofDone ? 'مكتمل' : 'ناقص',
    },
  ];

  const applicableChecks = checks.filter((item) => item.applicable);
  const completed = applicableChecks.filter((item) => item.done).length;
  const total = Math.max(1, applicableChecks.length);
  const missingDocLabels = applicableChecks
    .filter((item) => !item.done)
    .map((item) => item.label);

  return {
    completed,
    total,
    percentage: Math.round((completed / total) * 100),
    isComplete: completed === total,
    nonVoiceAttachments,
    missingDocLabels,
    checks,
  };
}
