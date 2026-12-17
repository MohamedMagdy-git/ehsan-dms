import type {
  CaseStudyReport,
  IdentityAttachments,
  MemberMedicalBlock,
  SurveyAttachmentItem,
  UnifiedMobileSurveyData,
} from '@/types';

export type UploadedReportFile = NonNullable<
  CaseStudyReport['attachments']['uploadedFiles']
>[number];

function collectMemberFiles(
  label: string,
  identityDocs: IdentityAttachments,
  medical: MemberMedicalBlock,
  pushFile: (title: string, category: string, fileName?: string, url?: string) => void,
  identityMeta?: Record<string, SurveyAttachmentItem>
): { hasAdultId: boolean; hasMinorCert: boolean; hasMedicalProof: boolean } {
  let hasAdultId = false;
  let hasMinorCert = false;
  let hasMedicalProof = false;

  if (identityDocs.birthCertificate) {
    hasMinorCert = true;
    pushFile(
      `شهادة ميلاد — ${label}`,
      'family_records',
      identityDocs.birthCertificate,
      identityMeta?.birthCertificate?.url
    );
  }
  if (identityDocs.nationalIdFront) {
    hasAdultId = true;
    pushFile(
      `بطاقة الرقم القومي (وش) — ${label}`,
      'national_id',
      identityDocs.nationalIdFront,
      identityMeta?.nationalIdFront?.url
    );
  }
  if (identityDocs.nationalIdBack) {
    hasAdultId = true;
    pushFile(
      `بطاقة الرقم القومي (ضهر) — ${label}`,
      'national_id',
      identityDocs.nationalIdBack,
      identityMeta?.nationalIdBack?.url
    );
  }
  if (medical.hasIllness) {
    const att = medical.attachments;
    const medMeta = medical.attachmentMeta;
    if (att.recentMedicalReport) {
      hasMedicalProof = true;
      pushFile(
        `تقرير طبي حديث — ${label}`,
        'medical_report',
        att.recentMedicalReport,
        medMeta?.recentMedicalReport?.url
      );
    }
    if (att.treatmentPrescription) {
      hasMedicalProof = true;
      pushFile(
        `روشتة العلاج — ${label}`,
        'medical_report',
        att.treatmentPrescription,
        medMeta?.treatmentPrescription?.url
      );
    }
    if (att.labTestsAndRays) {
      hasMedicalProof = true;
      pushFile(
        `تحاليل وأشعة — ${label}`,
        'medical_report',
        att.labTestsAndRays,
        medMeta?.labTestsAndRays?.url
      );
    }
    if (att.insuranceCard) {
      pushFile(
        `كارت التأمين الصحي — ${label}`,
        'income_proof',
        att.insuranceCard,
        medMeta?.insuranceCard?.url
      );
    }
  }
  return { hasAdultId, hasMinorCert, hasMedicalProof };
}

export function extractSurveyReportAttachments(
  mobileSurvey: UnifiedMobileSurveyData,
  hasAnyMinor: boolean,
  hasAnySickMember: boolean
) {
  const { section1, section2, section3, section4 } = mobileSurvey;
  const uploadedFiles: UploadedReportFile[] = [];
  let hasAdultIdDoc = false;
  let hasMinorCertDoc = false;
  let hasDeathOrDivorceDoc = false;
  let hasMedicalProofDoc = false;

  const pushFile = (title: string, category: string, fileName?: string, url?: string) => {
    if (!fileName) return;
    uploadedFiles.push({
      id: `up-${uploadedFiles.length + 1}-${Date.now()}`,
      title,
      category,
      fileName,
      progress: 100,
      status: 'completed',
      url,
    });
  };

  const deathOrDivorceFile =
    section1.deathOrDivorceCertificateFile || section2.deathOrDivorceCertificateFile;
  const deathOrDivorceUrl =
    section1.attachmentMeta?.deathOrDivorce?.url || section2.attachmentMeta?.deathOrDivorce?.url;
  if (deathOrDivorceFile) {
    hasDeathOrDivorceDoc = true;
    pushFile('شهادة الوفاة / قسيمة الطلاق', 'family_records', deathOrDivorceFile, deathOrDivorceUrl);
  }

  const applyFlags = (flags: {
    hasAdultId: boolean;
    hasMinorCert: boolean;
    hasMedicalProof: boolean;
  }) => {
    if (flags.hasAdultId) hasAdultIdDoc = true;
    if (flags.hasMinorCert) hasMinorCertDoc = true;
    if (flags.hasMedicalProof) hasMedicalProofDoc = true;
  };

  applyFlags(
    collectMemberFiles(
      section2.fullName || 'عائل الأسرة',
      section2.identityDocs,
      section2.medical,
      pushFile,
      section2.attachmentMeta
    )
  );
  if (section3.hasChildren) {
    section3.children.forEach((c, idx) =>
      applyFlags(
        collectMemberFiles(
          c.name || `الابن ${idx + 1}`,
          c.identityDocs,
          c.medical,
          pushFile,
          c.attachmentMeta
        )
      )
    );
  }
  if (section4.hasOtherRelatives) {
    section4.relatives.forEach((r, idx) =>
      applyFlags(
        collectMemberFiles(
          r.fullNameQuad || `فرد مقيم ${idx + 1}`,
          r.identityDocs,
          r.medical,
          pushFile,
          r.attachmentMeta
        )
      )
    );
  }

  const needsDeathOrDivorceDoc =
    section1.needReasons.includes('أيتام') ||
    section2.maritalStatus === 'أرمل/ة' ||
    section2.maritalStatus === 'مطلق/ة';

  return {
    hasMedicalProofDoc,
    attachments: {
      nationalIdsAdults: hasAdultIdDoc,
      birthCertificatesMinors: hasAnyMinor ? hasMinorCertDoc : true,
      deathOrDivorceCertificates: needsDeathOrDivorceDoc ? hasDeathOrDivorceDoc : true,
      recentMedicalProof: hasAnySickMember ? hasMedicalProofDoc : true,
      insurancePrintOut: true,
      uploadedFiles,
    },
  };
}
