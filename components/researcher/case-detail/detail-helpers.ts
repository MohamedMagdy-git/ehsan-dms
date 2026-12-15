import {
  getCoreDocumentsStats,
  getResolvedMobileSurvey,
} from '@/lib/survey-completeness';
import {
  computeUnifiedSurveyProgressFromBeneficiaryCase,
  computeUnifiedSurveyProgressFromCase,
} from '@/lib/unified-survey-progress';
import { normalizeCaseStatus } from '@/lib/case-status';
import type { BeneficiaryCase, CaseNote } from '@/types';
import type { Case, ChecklistItem } from '@/types/field-case';
import {
  extractMembersAndHealth,
  type CaseDetailViewModel,
  type DetailDocItem,
  type DetailFinanceRow,
} from './detail-members-health';

export {
  formatEgp,
  formatMembersCount,
  formatTelHref,
  formatWhatsAppUrl,
  type CaseDetailViewModel,
  type DetailDocItem,
  type DetailFinanceRow,
  type DetailHealthItem,
  type DetailMemberItem,
} from './detail-members-health';

export function buildCaseDetailViewModel(
  caseData: Case,
  sourceCase: BeneficiaryCase | undefined,
  caseNotes: CaseNote[],
  checklistItems: ChecklistItem[],
  approvedAllowance = 0
): CaseDetailViewModel {
  const { head, housing, assessment } = caseData.form;
  const ms = sourceCase ? getResolvedMobileSurvey(sourceCase) : null;
  const coreDocs = sourceCase ? getCoreDocumentsStats(sourceCase) : null;
  const unifiedProgress = sourceCase
    ? computeUnifiedSurveyProgressFromBeneficiaryCase(sourceCase, { includeLocalDraft: true })
    : computeUnifiedSurveyProgressFromCase(caseData, { includeLocalDraft: true });
  const canonicalStatus = normalizeCaseStatus(sourceCase?.status ?? caseData.status);

  const { members, healthRecords } = extractMembersAndHealth(caseData, sourceCase, ms);

  // Finance
  const baseIncome = ms
    ? ms.section5.basicMonthlyIncome
    : (sourceCase?.financials.directIncome ?? housing.monthlyIncome ?? 0);
  const extraIncome = ms
    ? ms.section5.additionalMonthlyIncome
    : (sourceCase?.financials.indirectIncome ?? housing.extraIncome ?? 0);
  const externalAid = sourceCase?.financials.externalAid ?? 0;

  const incomeItems: DetailFinanceRow[] = [
    {
      label: 'الدخل الأساسي / المعاش',
      amount: baseIncome,
      note: ms?.section5.basicIncomeDescription,
    },
    {
      label: 'الدخل الإضافي / عمل غير منتظم',
      amount: extraIncome,
      note: ms?.section5.additionalIncomeDescription,
    },
    ...(externalAid > 0 ? [{ label: 'مساعدات خارجية منتظمة', amount: externalAid }] : []),
  ];

  const medicalTotal =
    healthRecords.reduce((sum, item) => sum + (item.monthlyTreatmentCost || 0), 0) ||
    sourceCase?.financials.medicalExpenses ||
    0;

  const rentAmount = ms?.section5.monthlyRentAmount ?? housing.monthlyRent ?? 0;
  const expenseItems: DetailFinanceRow[] =
    ms?.section5.expenseItems && ms.section5.expenseItems.length > 0
      ? ms.section5.expenseItems.map((e) => ({ label: e.kind, amount: e.monthlyAmount }))
      : [
          {
            label: `إيجار السكن (${ms?.section5.housingType || housing.housingType || 'غير محدد'})`,
            amount: rentAmount,
          },
          { label: 'تكلفة العلاج والأدوية الشهرية', amount: medicalTotal },
          {
            label: 'الأقساط والديون الشهرية',
            amount: ms?.section5.monthlyDebtsAmount ?? housing.monthlyDebts ?? 0,
          },
          ...(sourceCase?.financials.basicExpenses
            ? [
                {
                  label: 'مصاريف معيشة وغذاء وفواتير',
                  amount: Math.max(0, sourceCase.financials.basicExpenses - rentAmount),
                },
              ]
            : []),
        ].filter((row) => row.amount > 0 || row.label.startsWith('إيجار'));

  const totalIncome = incomeItems.reduce((s, i) => s + i.amount, 0);
  const totalExpenses = expenseItems.reduce((s, e) => s + e.amount, 0);
  const netGap =
    sourceCase?.financials.netFinancialGap ??
    caseData.financialGap ??
    Math.max(0, totalExpenses - totalIncome);
  const totalMembers = Math.max(1, members.length || caseData.totalMembers);

  // Documents
  const documents: DetailDocItem[] = [];
  if (coreDocs) {
    coreDocs.checks
      .filter((ch) => ch.applicable)
      .forEach((ch, idx) => {
        documents.push({
          id: `core-${idx}`,
          label: ch.label,
          present: ch.done,
          detail: ch.statusLabel,
        });
      });
  } else {
    documents.push(
      {
        id: 'id-front',
        label: 'بطاقة عائل الأسرة (أمام)',
        present: Boolean(head.documents.nationalIdFront),
      },
      {
        id: 'id-back',
        label: 'بطاقة عائل الأسرة (خلف)',
        present: Boolean(head.documents.nationalIdBack),
      },
      {
        id: 'birth',
        label: 'شهادة الميلاد / القيد العائلي',
        present: Boolean(head.documents.birthCertificate),
      }
    );
  }

  members
    .filter((m) => !m.isHead)
    .forEach((m) => {
      documents.push({
        id: `doc-m-${m.id}`,
        label: `إثبات شخصية (${m.name})`,
        present: m.docBadge.present,
        detail: m.docBadge.label,
      });
    });

  checklistItems.forEach((ci) => {
    if (!documents.some((d) => d.label === ci.label)) {
      documents.push({ id: `chk-${ci.code}`, label: ci.label, present: ci.met });
    }
  });

  // Revision Banner Metadata
  const adminNote = [...caseNotes]
    .filter(
      (n) =>
        !n.isPrivate &&
        (n.authorRole.includes('مدير') ||
          n.authorRole.includes('إدارة') ||
          n.authorRole.includes('مراجع'))
    )
    .sort((a, b) => b.timestamp - a.timestamp)[0];

  const missingItems = Array.from(
    new Set([
      ...unifiedProgress.missingRequiredItems.map((item) => item.question.label),
      ...(coreDocs?.missingDocLabels || []),
    ])
  );

  const liveCompletionPercentage = unifiedProgress.percentage;

  const aidParts = [
    ms?.section6.requestedAidKind || assessment.aidType,
    ms?.section6.financialAidFrequency || assessment.aidFrequency,
  ].filter(Boolean);

  return {
    caseNo: sourceCase?.code || caseData.caseNo,
    headName: ms?.section2.fullName || sourceCase?.fullName || head.fullName || 'غير محدد',
    area: sourceCase
      ? [sourceCase.governorate, sourceCase.district].filter(Boolean).join(' - ')
      : caseData.area,
    totalMembers,
    phone: ms?.section2.phone || sourceCase?.phone || head.phone || '',
    canonicalStatus,
    priority: assessment.priority,
    completionScore: Math.max(0, Math.min(100, Math.round(liveCompletionPercentage))),
    revision: {
      show: canonicalStatus === 'needs_revision',
      message:
        sourceCase?.adminRevisionNote ||
        caseData.returnNote ||
        'يرجى استكمال البيانات والمستندات الناقصة وإعادة إرسال الملف للمراجعة.',
      missingItems,
      reviewerName: adminNote?.authorName || 'فريق المراجعة',
      date: adminNote?.createdAt || sourceCase?.lastAssessmentDate || caseData.lastUpdatedAt,
    },
    overview: {
      summary:
        ms?.section6.caseSummaryDescription || sourceCase?.caseSummary || assessment.summary || '',
      isApproved: canonicalStatus === 'approved',
      approvedAllowance: approvedAllowance || sourceCase?.recommendedMonthlyAmount || 0,
      financialGap: netGap,
      lastUpdatedDate:
        sourceCase?.lastVisitDate || ms?.section1.visitDate || caseData.lastUpdatedAt || 'غير محدد',
      nationalId: ms?.section2.nationalId || sourceCase?.nationalId || head.nationalId || '',
      needReasons: (ms?.section1.needReasons?.length
        ? ms.section1.needReasons
        : sourceCase?.assistanceReasons || assessment.reasons || []) as string[],
      aidLabel: aidParts.join(' · ') || 'غير محدد',
      referralSource:
        ms?.section1.referralMethod || sourceCase?.referralSource || caseData.referralSource || 'غير محدد',
      housingType: ms?.section5.housingType || housing.housingType || 'غير محدد',
      detailedAddress:
        ms?.section5.detailedAddress || sourceCase?.address || housing.address || 'غير محدد',
      housingDescription: ms?.section5.housingDescription || '',
    },
    members,
    healthRecords,
    finance: {
      netGap,
      totalIncome,
      totalExpenses,
      perCapitaShare: Math.round(totalIncome / totalMembers),
      incomeItems,
      expenseItems,
      assets: (ms?.section5.ownedAssets?.length
        ? ms.section5.ownedAssets
        : housing.assets || []
      ).filter((a) => a && a !== 'لا يوجد'),
      assetsDescription: ms?.section5.assetsDescription || '',
      debtsDescription: ms?.section5.debtsDescription || '',
    },
    documents,
  };
}
