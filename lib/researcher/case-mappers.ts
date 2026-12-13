import { formatCaseCode, generateNextCaseCode } from '@/lib/case-code';
import {
  AidFrequency,
  AidReason,
  AidType,
  AssetType,
  Case,
  CaseStatus,
  EducationLevel,
  HousingType,
  MaritalStatus,
  PriorityLevel,
  WorkCapacityHead,
} from '@/types/field-case';
import { Answers } from '@/lib/researcher/intake-engine';

export interface ResearcherGpsPoint {
  lat: number;
  lng: number;
  accuracy?: number;
  capturedAt?: string;
}

export interface UploadedDocMeta {
  name: string;
  dataUrl?: string;
  size?: number;
  type?: string;
}

export type UploadedDocValue = string | UploadedDocMeta;

const asStr = (v: unknown, fallback = ''): string =>
  typeof v === 'string' && v.trim() ? v.trim() : fallback;
const asNum = (v: unknown, fallback = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;
const asArr = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

export function extractDocName(entry: unknown): string | undefined {
  if (typeof entry === 'string' && entry.trim()) return entry.trim();
  if (entry && typeof entry === 'object' && 'name' in entry) {
    const name = (entry as { name?: unknown }).name;
    if (typeof name === 'string' && name.trim()) return name.trim();
  }
  return undefined;
}

export function parseGpsPoint(raw: unknown): ResearcherGpsPoint | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.lat !== 'number' || typeof obj.lng !== 'number') return undefined;
  return {
    lat: obj.lat,
    lng: obj.lng,
    accuracy: typeof obj.accuracy === 'number' ? obj.accuracy : undefined,
    capturedAt: typeof obj.capturedAt === 'string' ? obj.capturedAt : undefined,
  };
}

function toRecordMap(val: unknown): Record<string, UploadedDocValue> {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return {};
  return val as Record<string, UploadedDocValue>;
}

export function caseToAnswers(c: Case): Answers {
  const { head, children, otherMembers, housing, assessment } = c.form;
  const headDocsMap: Record<string, string> = {};
  if (head.documents.nationalIdFront) headDocsMap['صورة البطاقة (أمام)'] = head.documents.nationalIdFront;
  if (head.documents.nationalIdBack) headDocsMap['صورة البطاقة (خلف)'] = head.documents.nationalIdBack;
  if (head.documents.birthCertificate) headDocsMap['شهادة الميلاد'] = head.documents.birthCertificate;

  return {
    aid_reasons: assessment.reasons,
    referral_source: c.referralSource ?? '',
    head_name: head.fullName,
    head_nid: head.nationalId,
    head_phone: head.phone,
    head_marital: head.maritalStatus,
    head_civil_doc: head.documents.civilDocument
      ? { 'شهادة الوفاة أو قسيمة الطلاق': head.documents.civilDocument }
      : undefined,
    head_education: head.education,
    head_work: head.workCapacity,
    head_job: head.currentJob,
    head_docs: Object.keys(headDocsMap).length > 0 ? headDocsMap : undefined,
    head_ill: head.illness.hasIllness,
    head_diseases: head.illness.diseaseTypes ?? [],
    head_ill_desc: head.illness.description ?? '',
    head_ill_cost: head.illness.monthlyTreatmentCost ?? 0,
    head_ill_coverage: head.illness.coverage ?? '',
    children_count: children.length,
    children_names: children.map((ch) => ch.name),
    other_count: otherMembers.length,
    other_names: otherMembers.map((m) => m.name),
    address: housing.address,
    gps_location: housing.gpsCoordinates
      ? { lat: housing.gpsCoordinates.lat, lng: housing.gpsCoordinates.lng }
      : undefined,
    housing_type: housing.housingType,
    rent: housing.monthlyRent ?? 0,
    housing_desc: housing.housingDesc,
    income: housing.monthlyIncome,
    income_extra: housing.extraIncome,
    income_desc: housing.incomeDesc,
    has_expat: housing.hasExpat,
    has_debts: housing.monthlyDebts > 0,
    debts: housing.monthlyDebts,
    debts_desc: housing.debtsDesc,
    assets: housing.assets,
    assets_desc: housing.assetsDesc ?? '',
    aid_type: assessment.aidType,
    aid_freq: assessment.aidFrequency ?? AidFrequency.Monthly,
    requested_amount: assessment.requestedAmount ?? 0,
    aid_desc: assessment.aidDesc,
    summary: assessment.summary,
    priority: assessment.priority,
  };
}

export function buildCaseRecord(
  existing: Case | undefined,
  answers: Answers,
  status: CaseStatus,
  priority: PriorityLevel,
  financialGap: number,
  nextSeq: number
): Case {
  const today = new Date().toISOString().slice(0, 10);
  const childCount = Math.max(
    0,
    Math.floor(asNum(answers.children_count, existing?.form.children.length ?? 0))
  );
  const otherCount = Math.max(
    0,
    Math.floor(asNum(answers.other_count, existing?.form.otherMembers.length ?? 0))
  );
  const reasons = asArr(answers.aid_reasons) as AidReason[];
  const assets = asArr(answers.assets) as AssetType[];
  const gps = parseGpsPoint(answers.gps_location);
  const headDocs = toRecordMap(answers.head_docs);
  const civilDoc = toRecordMap(answers.head_civil_doc);
  const headIllDocs = toRecordMap(answers.head_ill_docs);
  const medicalDocNames = Object.values(headIllDocs)
    .map(extractDocName)
    .filter((n): n is string => Boolean(n));

  return {
    id: existing?.id ?? `case-${Date.now()}`,
    caseNo: existing?.caseNo ? formatCaseCode(existing.caseNo) : generateNextCaseCode(nextSeq),
    status,
    completionScore: status === CaseStatus.Draft ? 55 : 95,
    financialGap,
    returnNote: status === CaseStatus.UnderReview ? undefined : existing?.returnNote,
    area: asStr(answers.address, existing?.area ?? 'غير محدد'),
    totalMembers: 1 + childCount + otherCount,
    referralSource: asStr(answers.referral_source, existing?.referralSource ?? ''),
    assignedVolunteerId: existing?.assignedVolunteerId ?? 'res-01',
    createdBy: existing?.createdBy ?? 'researcher',
    isUnreadAssignment: false,
    createdAt: existing?.createdAt ?? today,
    lastUpdatedAt: today,
    form: {
      head: {
        fullName: asStr(answers.head_name, existing?.form.head.fullName ?? 'حالة جديدة'),
        nationalId: asStr(answers.head_nid, existing?.form.head.nationalId ?? ''),
        phone: asStr(answers.head_phone, existing?.form.head.phone ?? ''),
        maritalStatus:
          (asStr(answers.head_marital) as MaritalStatus) ||
          existing?.form.head.maritalStatus ||
          MaritalStatus.Married,
        education:
          (asStr(answers.head_education) as EducationLevel) ||
          existing?.form.head.education ||
          EducationLevel.Primary,
        workCapacity:
          (asStr(answers.head_work) as WorkCapacityHead) ||
          existing?.form.head.workCapacity ||
          WorkCapacityHead.AbleNotWorking,
        currentJob: asStr(answers.head_job, existing?.form.head.currentJob ?? ''),
        illness: {
          hasIllness: Boolean(answers.head_ill),
          description: asStr(answers.head_ill_desc, existing?.form.head.illness.description ?? ''),
          monthlyTreatmentCost: asNum(answers.head_ill_cost),
          medicalDocuments:
            medicalDocNames.length > 0
              ? medicalDocNames
              : existing?.form.head.illness.medicalDocuments,
        },
        documents: {
          nationalIdFront:
            extractDocName(headDocs['صورة البطاقة (أمام)']) ??
            existing?.form.head.documents.nationalIdFront,
          nationalIdBack:
            extractDocName(headDocs['صورة البطاقة (خلف)']) ??
            existing?.form.head.documents.nationalIdBack,
          birthCertificate:
            extractDocName(headDocs['شهادة الميلاد']) ??
            existing?.form.head.documents.birthCertificate,
          civilDocument:
            extractDocName(civilDoc['شهادة الوفاة أو قسيمة الطلاق']) ??
            existing?.form.head.documents.civilDocument,
        },
      },
      children: existing?.form.children ?? [],
      otherMembers: existing?.form.otherMembers ?? [],
      housing: {
        address: asStr(answers.address, existing?.form.housing.address ?? ''),
        gpsCoordinates: gps
          ? { lat: gps.lat, lng: gps.lng }
          : existing?.form.housing.gpsCoordinates,
        housingType:
          (asStr(answers.housing_type) as HousingType) ||
          existing?.form.housing.housingType ||
          HousingType.NewRent,
        monthlyRent: asNum(answers.rent, existing?.form.housing.monthlyRent ?? 0),
        housingDesc: asStr(answers.housing_desc, existing?.form.housing.housingDesc ?? ''),
        monthlyIncome: asNum(answers.income, existing?.form.housing.monthlyIncome ?? 0),
        extraIncome: asNum(answers.income_extra, existing?.form.housing.extraIncome ?? 0),
        incomeDesc: asStr(answers.income_desc, existing?.form.housing.incomeDesc ?? ''),
        hasExpat: Boolean(answers.has_expat),
        monthlyDebts: answers.has_debts
          ? asNum(answers.debts)
          : (existing?.form.housing.monthlyDebts ?? 0),
        debtsDesc: asStr(answers.debts_desc, existing?.form.housing.debtsDesc ?? ''),
        assets: assets.length > 0 ? assets : (existing?.form.housing.assets ?? [AssetType.None]),
        assetsDesc: asStr(answers.assets_desc, existing?.form.housing.assetsDesc ?? ''),
      },
      assessment: {
        reasons:
          reasons.length > 0 ? reasons : (existing?.form.assessment.reasons ?? [AidReason.Poor]),
        aidType:
          (asStr(answers.aid_type) as AidType) ||
          existing?.form.assessment.aidType ||
          AidType.Financial,
        aidFrequency:
          (asStr(answers.aid_freq) as AidFrequency) ||
          existing?.form.assessment.aidFrequency ||
          AidFrequency.Monthly,
        requestedAmount: asNum(
          answers.requested_amount,
          existing?.form.assessment.requestedAmount ?? 0
        ),
        aidDesc: asStr(answers.aid_desc, existing?.form.assessment.aidDesc ?? ''),
        summary: asStr(answers.summary, existing?.form.assessment.summary ?? ''),
        priority,
      },
    },
  };
}
