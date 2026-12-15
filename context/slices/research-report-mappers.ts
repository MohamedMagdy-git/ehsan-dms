import type {
  CaseStudyReport,
  DocumentsChecklist,
  HousingCondition,
  MockAttachment,
} from '@/types';

export function mapHousingStatusToCondition(status: string): HousingCondition {
  if (status === 'owned' || status.includes('ملك')) return 'owned';
  if (status === 'rent_stable' || status.includes('قديم') || status.includes('شبه مستقر')) {
    return 'rent_stable';
  }
  if (
    status === 'dilapidated_urgent' ||
    status.includes('آيل للسقوط') ||
    status.includes('غير لائق')
  ) {
    return 'dilapidated_urgent';
  }
  return 'rent_unstable';
}

export function extractCaseStudyReportDerived(
  report: CaseStudyReport,
  visitDateValue: string
) {
  const coreChecklist: DocumentsChecklist = {
    nationalIdsAdults: Boolean(report.attachments?.nationalIdsAdults),
    birthCertificatesMinors: Boolean(report.attachments?.birthCertificatesMinors),
    insurancePrintOut: Boolean(report.attachments?.insurancePrintOut),
    recentMedicalProof: Boolean(report.attachments?.recentMedicalProof),
    deathOrDivorceCertificates: Boolean(report.attachments?.deathOrDivorceCertificates),
  };

  const isIncompleteCoreDocs =
    !coreChecklist.nationalIdsAdults ||
    !coreChecklist.birthCertificatesMinors ||
    !coreChecklist.recentMedicalProof;

  const mappedAttachments: MockAttachment[] = (report.attachments?.uploadedFiles || []).map(
    (f) => ({
      id: f.id,
      title: f.title,
      category:
        f.category === 'voiceRecording'
          ? 'voice_memo'
          : f.category === 'adultIds' || f.category === 'national_id'
          ? 'national_id'
          : f.category === 'minorCerts' || f.category === 'family_records'
          ? 'family_records'
          : f.category === 'medicalProof' || f.category === 'medical_report'
          ? 'medical_report'
          : f.category === 'income_proof'
          ? 'income_proof'
          : 'family_records',
      fileName: f.fileName,
      fileSize: f.category === 'voiceRecording' ? '320 KB' : '1.4 MB',
      uploadDate: visitDateValue,
      url: f.url,
      durationSeconds: f.durationSeconds,
    })
  );

  const nonVoiceAttachmentsCount = mappedAttachments.filter(
    (a) => a.category !== 'voice_memo'
  ).length;
  const mappedHousingCondition = mapHousingStatusToCondition(
    String(report.housingStatus || '')
  );
  const cleanCaseSummary = (report.caseSummary || '').trim();
  const cleanRecommendation = (report.additionalNotesAndRemarks || '').trim();

  const recMetaParts: string[] = [];
  if (report.recommendedAssistanceType?.trim()) {
    recMetaParts.push(`نوع المساعدة: ${report.recommendedAssistanceType.trim()}`);
  }
  if (typeof report.recommendedMonthlyAmount === 'number') {
    recMetaParts.push(
      `المبلغ المقترح: ${report.recommendedMonthlyAmount.toLocaleString('en-US')} ج.م/شهرياً`
    );
  }
  const recMetaHeader = recMetaParts.join(' · ');
  const combinedRecommendation = recMetaHeader
    ? cleanRecommendation
      ? `${recMetaHeader}\n${cleanRecommendation}`
      : recMetaHeader
    : cleanRecommendation;

  return {
    coreChecklist,
    isIncompleteCoreDocs,
    mappedAttachments,
    nonVoiceAttachmentsCount,
    mappedHousingCondition,
    cleanCaseSummary,
    cleanRecommendation,
    combinedRecommendation,
  };
}
