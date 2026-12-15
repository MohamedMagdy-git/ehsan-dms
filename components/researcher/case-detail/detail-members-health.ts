import type { CanonicalCaseStatus } from '@/lib/case-status';
import type { BeneficiaryCase, MemberMedicalBlock, UnifiedMobileSurveyData } from '@/types';
import type { Case, IllnessRecord, PriorityLevel } from '@/types/field-case';

export interface DetailMemberItem {
  id: string;
  name: string;
  roleLabel: string;
  isHead: boolean;
  age: number | null;
  educationOrWork: string;
  healthSummary: string;
  docBadge: { label: string; present: boolean };
}

export interface DetailHealthItem {
  id: string;
  memberName: string;
  roleLabel: string;
  diseases: string[];
  description: string;
  monthlyTreatmentCost: number;
  healthCoverage: string;
  latestReportDate: string;
  hasProof: boolean;
}

export interface DetailFinanceRow {
  label: string;
  amount: number;
  note?: string;
}

export interface DetailDocItem {
  id: string;
  label: string;
  present: boolean;
  detail?: string;
}

export interface CaseDetailViewModel {
  caseNo: string;
  headName: string;
  area: string;
  totalMembers: number;
  phone: string;
  canonicalStatus: CanonicalCaseStatus;
  priority: PriorityLevel;
  completionScore: number;
  revision: {
    show: boolean;
    message: string;
    missingItems: string[];
    reviewerName: string;
    date: string;
  };
  overview: {
    summary: string;
    isApproved: boolean;
    approvedAllowance: number;
    financialGap: number;
    lastUpdatedDate: string;
    nationalId: string;
    needReasons: string[];
    aidLabel: string;
    referralSource: string;
    housingType: string;
    detailedAddress: string;
    housingDescription: string;
  };
  members: DetailMemberItem[];
  healthRecords: DetailHealthItem[];
  finance: {
    netGap: number;
    totalIncome: number;
    totalExpenses: number;
    perCapitaShare: number;
    incomeItems: DetailFinanceRow[];
    expenseItems: DetailFinanceRow[];
    assets: string[];
    assetsDescription: string;
    debtsDescription: string;
  };
  documents: DetailDocItem[];
}

export const formatEgp = (val?: number): string =>
  `${Math.max(0, Math.round(val ?? 0)).toLocaleString('en-US')} ج.م`;

export function formatMembersCount(count: number): string {
  if (count === 1) return 'فرد واحد';
  if (count === 2) return 'فردان';
  if (count >= 3 && count <= 10) return `${count} أفراد`;
  return `${count} فرداً`;
}

export function formatTelHref(phone?: string): string | null {
  const digits = (phone || '').replace(/[^\d+]/g, '');
  return digits.length >= 7 ? `tel:${digits}` : null;
}

export function formatWhatsAppUrl(phone?: string): string | null {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.length < 10) return null;
  const intl = digits.startsWith('20')
    ? digits
    : digits.startsWith('0')
      ? `2${digits}`
      : digits;
  return `https://wa.me/${intl}`;
}

function summarizeSurveyHealth(med: MemberMedicalBlock): string {
  if (!med.hasIllness) return 'سليم صحياً';
  return med.diseases.filter(Boolean).join('، ') || med.conditionDescription || 'حالة مرضية مسجلة';
}

function summarizeFieldHealth(ill: IllnessRecord): string {
  if (!ill.hasIllness) return 'سليم صحياً';
  return (ill.diseaseTypes || []).filter(Boolean).join('، ') || ill.description || 'حالة مرضية مسجلة';
}

function getMemberDocBadge(
  age: number | null,
  hasId: boolean,
  hasBirth: boolean
): { label: string; present: boolean } {
  if (age !== null && age < 18) {
    return hasBirth
      ? { label: 'ميلاد ✓', present: true }
      : { label: 'ميلاد ناقصة', present: false };
  }
  return hasId
    ? { label: 'بطاقة ✓', present: true }
    : { label: 'بطاقة ناقصة', present: false };
}

function toSurveyHealthItem(
  id: string,
  memberName: string,
  roleLabel: string,
  med: MemberMedicalBlock,
  fallbackProof = false
): DetailHealthItem {
  const att = med.attachments;
  return {
    id,
    memberName,
    roleLabel,
    diseases: med.diseases.filter(Boolean),
    description: med.conditionDescription,
    monthlyTreatmentCost: med.monthlyTreatmentCost || 0,
    healthCoverage: med.healthCoverage || 'غير محدد',
    latestReportDate: med.latestReportDate || 'غير محدد',
    hasProof: Boolean(
      att.recentMedicalReport || att.treatmentPrescription || att.labTestsAndRays || fallbackProof
    ),
  };
}

function toFieldHealthItem(
  id: string,
  memberName: string,
  roleLabel: string,
  ill: IllnessRecord
): DetailHealthItem {
  return {
    id,
    memberName,
    roleLabel,
    diseases: ill.diseaseTypes || [],
    description: ill.description || '',
    monthlyTreatmentCost: ill.monthlyTreatmentCost || 0,
    healthCoverage: ill.coverage || 'غير محدد',
    latestReportDate: 'غير محدد',
    hasProof: Boolean(ill.medicalDocuments && ill.medicalDocuments.length > 0),
  };
}

export function extractMembersAndHealth(
  caseData: Case,
  sourceCase: BeneficiaryCase | undefined,
  ms: UnifiedMobileSurveyData | null
): { members: DetailMemberItem[]; healthRecords: DetailHealthItem[] } {
  const { head, children, otherMembers } = caseData.form;
  const members: DetailMemberItem[] = [];
  const healthRecords: DetailHealthItem[] = [];

  if (ms) {
    const h = ms.section2;
    const headHasId = Boolean(
      h.identityDocs.nationalIdFront ||
        h.identityDocs.nationalIdBack ||
        sourceCase?.documentsChecklist?.nationalIdsAdults
    );
    members.push({
      id: 'head',
      name: h.fullName || head.fullName || 'غير محدد',
      roleLabel: 'عائل الأسرة',
      isHead: true,
      age: h.age,
      educationOrWork: [h.maritalStatus, h.workAbility || h.currentJob].filter(Boolean).join(' · ') || 'غير محدد',
      healthSummary: summarizeSurveyHealth(h.medical),
      docBadge: getMemberDocBadge(h.age ?? 35, headHasId, Boolean(h.identityDocs.birthCertificate)),
    });
    if (h.medical.hasIllness) {
      healthRecords.push(
        toSurveyHealthItem(
          'med-head',
          h.fullName || head.fullName,
          'عائل الأسرة',
          h.medical,
          Boolean(sourceCase?.documentsChecklist?.recentMedicalProof)
        )
      );
    }

    if (ms.section3.hasChildren) {
      ms.section3.children.forEach((ch, idx) => {
        const hasId = Boolean(ch.identityDocs.nationalIdFront || ch.identityDocs.nationalIdBack);
        const hasBirth = Boolean(ch.identityDocs.birthCertificate || sourceCase?.documentsChecklist?.birthCertificatesMinors);
        members.push({
          id: ch.id || `child-${idx}`,
          name: ch.name || 'غير محدد',
          roleLabel: 'ابن / ابنة',
          isHead: false,
          age: ch.age,
          educationOrWork: [ch.educationStatus, ch.workStatus].filter(Boolean).join(' · ') || 'غير محدد',
          healthSummary: summarizeSurveyHealth(ch.medical),
          docBadge: getMemberDocBadge(ch.age, hasId, hasBirth),
        });
        if (ch.medical.hasIllness) {
          healthRecords.push(
            toSurveyHealthItem(`med-child-${ch.id || idx}`, ch.name || 'ابن / ابنة', 'ابن / ابنة', ch.medical)
          );
        }
      });
    }

    if (ms.section4.hasOtherRelatives) {
      ms.section4.relatives.forEach((rel, idx) => {
        const hasId = Boolean(rel.identityDocs.nationalIdFront || rel.identityDocs.nationalIdBack);
        const hasBirth = Boolean(rel.identityDocs.birthCertificate);
        const roleLabel = rel.relationToBreadwinner || 'فرد بالأسرة';
        members.push({
          id: rel.id || `rel-${idx}`,
          name: rel.fullNameQuad || 'غير محدد',
          roleLabel,
          isHead: false,
          age: rel.age,
          educationOrWork: [rel.educationLevel, rel.workAbility].filter(Boolean).join(' · ') || 'غير محدد',
          healthSummary: summarizeSurveyHealth(rel.medical),
          docBadge: getMemberDocBadge(rel.age, hasId, hasBirth),
        });
        if (rel.medical.hasIllness) {
          healthRecords.push(
            toSurveyHealthItem(`med-rel-${rel.id || idx}`, rel.fullNameQuad || roleLabel, roleLabel, rel.medical)
          );
        }
      });
    }
    return { members, healthRecords };
  }

  members.push({
    id: 'head',
    name: head.fullName || 'غير محدد',
    roleLabel: 'عائل الأسرة',
    isHead: true,
    age: null,
    educationOrWork: [head.maritalStatus, head.workCapacity].filter(Boolean).join(' · ') || 'غير محدد',
    healthSummary: summarizeFieldHealth(head.illness),
    docBadge: getMemberDocBadge(35, Boolean(head.documents.nationalIdFront || head.documents.nationalIdBack), Boolean(head.documents.birthCertificate)),
  });
  if (head.illness.hasIllness) {
    healthRecords.push(toFieldHealthItem('med-head', head.fullName, 'عائل الأسرة', head.illness));
  }

  children.forEach((c) => {
    const hasDoc = Boolean(c.documents?.nationalIdOrCert);
    members.push({
      id: c.id,
      name: c.name || 'غير محدد',
      roleLabel: 'ابن / ابنة',
      isHead: false,
      age: c.age ?? null,
      educationOrWork: [c.educationStatus, c.workStatus].filter(Boolean).join(' · ') || 'غير محدد',
      healthSummary: summarizeFieldHealth(c.illness),
      docBadge: getMemberDocBadge(c.age ?? null, hasDoc, hasDoc),
    });
    if (c.illness.hasIllness) {
      healthRecords.push(toFieldHealthItem(`med-${c.id}`, c.name, 'ابن / ابنة', c.illness));
    }
  });

  otherMembers.forEach((m) => {
    const hasDoc = Boolean(m.documents?.nationalIdOrCert);
    members.push({
      id: m.id,
      name: m.name || 'غير محدد',
      roleLabel: m.relation || 'فرد بالأسرة',
      isHead: false,
      age: m.age ?? null,
      educationOrWork: m.workCapacity || 'غير محدد',
      healthSummary: summarizeFieldHealth(m.illness),
      docBadge: getMemberDocBadge(m.age ?? null, hasDoc, hasDoc),
    });
    if (m.illness.hasIllness) {
      healthRecords.push(toFieldHealthItem(`med-${m.id}`, m.name, m.relation, m.illness));
    }
  });

  return { members, healthRecords };
}
