import { formatCaseCode, generateNextCaseCode } from '@/lib/case-code';
import {
  AidFrequency,
  AidReason,
  AidType,
  AssetType,
  Case,
  CaseStatus,
  ChildEducationStatus,
  ChildMember,
  DiseaseType,
  EducationLevel,
  FamilyRelation,
  HealthCoverage,
  HousingType,
  MaritalStatus,
  OtherMember,
  PriorityLevel,
  WorkCapacityChild,
  WorkCapacityHead,
  WorkCapacityOther,
} from '@/types/field-case';
import { Answers, buildQuestions } from '@/lib/researcher/intake-engine';

export const DRAFT_CASE_CODE_LABEL = 'مسودة مؤقتة';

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
const asNum = (v: unknown, fallback = 0): number => {
  const parsed = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};
const asArr = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

function isFilledValue(val: unknown): boolean {
  if (val === null || val === undefined || val === '') return false;
  if (typeof val === 'string') return val.trim().length > 0;
  if (Array.isArray(val)) {
    return val.some((item) => {
      if (item === null || item === undefined) return false;
      if (typeof item === 'object') {
        return Object.values(item as Record<string, unknown>).some((sub) => isFilledValue(sub));
      }
      return String(item).trim().length > 0;
    });
  }
  if (typeof val === 'object') return Object.values(val).some((v) => isFilledValue(v));
  return true;
}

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

function mapMedicalDocsToAnswer(docs?: string[]): Record<string, string> | undefined {
  if (!docs || docs.length === 0) return undefined;
  const labels = ['تقرير طبي حديث', 'روشتة العلاج', 'تحاليل وأشعة'];
  const map: Record<string, string> = {};
  docs.forEach((doc, idx) => {
    if (doc?.trim()) map[labels[idx] || `مستند طبي ${idx + 1}`] = doc.trim();
  });
  return Object.keys(map).length > 0 ? map : undefined;
}

function extractMedicalDocList(val: unknown): string[] | undefined {
  const names = Object.values(toRecordMap(val))
    .map(extractDocName)
    .filter((n): n is string => Boolean(n));
  return names.length > 0 ? names : undefined;
}

export function caseToAnswers(c: Case): Answers {
  const { head, children, otherMembers, housing, assessment } = c.form;
  const headDocsMap: Record<string, string> = {};
  if (head.documents.nationalIdFront) headDocsMap['صورة البطاقة (أمام)'] = head.documents.nationalIdFront;
  if (head.documents.nationalIdBack) headDocsMap['صورة البطاقة (خلف)'] = head.documents.nationalIdBack;
  if (head.documents.birthCertificate) headDocsMap['شهادة الميلاد'] = head.documents.birthCertificate;

  const answers: Answers = {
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
    head_ill_cost:
      typeof head.illness.monthlyTreatmentCost === 'number' && head.illness.monthlyTreatmentCost > 0
        ? head.illness.monthlyTreatmentCost
        : undefined,
    head_ill_coverage: head.illness.coverage ?? '',
    head_ill_docs: mapMedicalDocsToAnswer(head.illness.medicalDocuments),
    children_count: children.length,
    children_names: children.map((ch) => ch.name),
    other_count: otherMembers.length,
    other_names: otherMembers.map((m) => m.name),
    address: housing.address,
    gps_location: housing.gpsCoordinates
      ? { lat: housing.gpsCoordinates.lat, lng: housing.gpsCoordinates.lng }
      : undefined,
    housing_type: housing.housingType,
    rent:
      typeof housing.monthlyRent === 'number' && housing.monthlyRent > 0
        ? housing.monthlyRent
        : undefined,
    housing_desc: housing.housingDesc,
    income: housing.monthlyIncome,
    income_extra: housing.extraIncome > 0 ? housing.extraIncome : undefined,
    income_desc: housing.incomeDesc,
    has_expat: housing.hasExpat,
    expat_details:
      housing.expatDetails && housing.expatDetails.length > 0
        ? housing.expatDetails.map((e) => ({
            'اسم الشخص': e.personName,
            'التفاصيل': e.details,
          }))
        : undefined,
    has_debts: housing.monthlyDebts > 0,
    debts: housing.monthlyDebts > 0 ? housing.monthlyDebts : undefined,
    debts_desc: housing.debtsDesc,
    assets: housing.assets,
    assets_desc: housing.assetsDesc ?? '',
    aid_type: assessment.aidType,
    aid_freq: assessment.aidFrequency ?? AidFrequency.Monthly,
    requested_amount:
      typeof assessment.requestedAmount === 'number' && assessment.requestedAmount > 0
        ? assessment.requestedAmount
        : undefined,
    aid_desc: assessment.aidDesc,
    summary: assessment.summary,
    priority: assessment.priority,
  };

  children.forEach((child, idx) => {
    const p = `child_${idx}`;
    if (child.nationalId) answers[`${p}_nid`] = child.nationalId;
    if (child.educationStatus) answers[`${p}_edu`] = child.educationStatus;
    if (child.maritalStatus) answers[`${p}_marital`] = child.maritalStatus;
    if (child.workStatus) answers[`${p}_work`] = child.workStatus;
    if (child.documents?.nationalIdOrCert) {
      answers[`${p}_docs`] = { 'بطاقة الرقم القومي أو شهادة الميلاد': child.documents.nationalIdOrCert };
    }
    answers[`${p}_ill`] = Boolean(child.illness.hasIllness);
    if (child.illness.hasIllness) {
      if (child.illness.diseaseTypes?.length) answers[`${p}_diseases`] = child.illness.diseaseTypes;
      if (child.illness.description) answers[`${p}_ill_desc`] = child.illness.description;
      if (child.illness.monthlyTreatmentCost && child.illness.monthlyTreatmentCost > 0) {
        answers[`${p}_ill_cost`] = child.illness.monthlyTreatmentCost;
      }
      if (child.illness.coverage) answers[`${p}_ill_coverage`] = child.illness.coverage;
      const docs = mapMedicalDocsToAnswer(child.illness.medicalDocuments);
      if (docs) answers[`${p}_ill_docs`] = docs;
    }
  });

  otherMembers.forEach((member, idx) => {
    const p = `other_${idx}`;
    if (member.relation) answers[`${p}_relation`] = member.relation;
    if (member.nationalId) answers[`${p}_nid`] = member.nationalId;
    if (member.maritalStatus) answers[`${p}_marital`] = member.maritalStatus;
    if (member.workCapacity) answers[`${p}_work`] = member.workCapacity;
    if (member.documents?.nationalIdOrCert) {
      answers[`${p}_docs`] = { 'بطاقة الرقم القومي أو شهادة الميلاد': member.documents.nationalIdOrCert };
    }
    answers[`${p}_ill`] = Boolean(member.illness.hasIllness);
    if (member.illness.hasIllness) {
      if (member.illness.diseaseTypes?.length) answers[`${p}_diseases`] = member.illness.diseaseTypes;
      if (member.illness.description) answers[`${p}_ill_desc`] = member.illness.description;
      if (member.illness.monthlyTreatmentCost && member.illness.monthlyTreatmentCost > 0) {
        answers[`${p}_ill_cost`] = member.illness.monthlyTreatmentCost;
      }
      if (member.illness.coverage) answers[`${p}_ill_coverage`] = member.illness.coverage;
      const docs = mapMedicalDocsToAnswer(member.illness.medicalDocuments);
      if (docs) answers[`${p}_ill_docs`] = docs;
    }
  });

  return answers;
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
  const childNames = asArr(answers.children_names);
  const otherCount = Math.max(
    0,
    Math.floor(asNum(answers.other_count, existing?.form.otherMembers.length ?? 0))
  );
  const otherNames = asArr(answers.other_names);
  const reasons = asArr(answers.aid_reasons) as AidReason[];
  const assets = asArr(answers.assets) as AssetType[];
  const gps = parseGpsPoint(answers.gps_location);
  const headDocs = toRecordMap(answers.head_docs);
  const civilDoc = toRecordMap(answers.head_civil_doc);
  const medicalDocNames = extractMedicalDocList(answers.head_ill_docs);

  const activeQuestions = buildQuestions(answers);
  const answeredCount = activeQuestions.filter((q) => isFilledValue(answers[q.id])).length;
  const computedCompletion =
    activeQuestions.length > 0 ? Math.round((answeredCount / activeQuestions.length) * 100) : 100;

  const builtChildren: ChildMember[] = Array.from({ length: childCount }, (_, idx) => {
    const prev = existing?.form.children[idx];
    const p = `child_${idx}`;
    const docVal = extractDocName(
      toRecordMap(answers[`${p}_docs`])['بطاقة الرقم القومي أو شهادة الميلاد']
    );
    return {
      id: prev?.id ?? `child-${idx + 1}`,
      name: childNames[idx]?.trim() || prev?.name || `الابن ${idx + 1}`,
      nationalId: asStr(answers[`${p}_nid`], prev?.nationalId ?? ''),
      age: prev?.age,
      educationStatus:
        (asStr(answers[`${p}_edu`]) as ChildEducationStatus) ||
        prev?.educationStatus ||
        ChildEducationStatus.InSchool,
      maritalStatus:
        (asStr(answers[`${p}_marital`]) as MaritalStatus) || prev?.maritalStatus,
      workStatus:
        (asStr(answers[`${p}_work`]) as WorkCapacityChild) ||
        prev?.workStatus ||
        WorkCapacityChild.Student,
      illness: {
        hasIllness: Boolean(answers[`${p}_ill`]),
        diseaseTypes: asArr(answers[`${p}_diseases`]).length ? (asArr(answers[`${p}_diseases`]) as DiseaseType[]) : prev?.illness.diseaseTypes,
        description: asStr(answers[`${p}_ill_desc`], prev?.illness.description ?? ''),
        monthlyTreatmentCost: asNum(answers[`${p}_ill_cost`], prev?.illness.monthlyTreatmentCost ?? 0),
        coverage: (asStr(answers[`${p}_ill_coverage`]) as HealthCoverage) || prev?.illness.coverage,
        medicalDocuments: extractMedicalDocList(answers[`${p}_ill_docs`]) ?? prev?.illness.medicalDocuments,
      },
      documents: docVal || prev?.documents?.nationalIdOrCert
        ? { nationalIdOrCert: docVal ?? prev?.documents?.nationalIdOrCert }
        : undefined,
    };
  });

  const builtOthers: OtherMember[] = Array.from({ length: otherCount }, (_, idx) => {
    const prev = existing?.form.otherMembers[idx];
    const p = `other_${idx}`;
    const docVal = extractDocName(
      toRecordMap(answers[`${p}_docs`])['بطاقة الرقم القومي أو شهادة الميلاد']
    );
    return {
      id: prev?.id ?? `other-${idx + 1}`,
      name: otherNames[idx]?.trim() || prev?.name || `التابع ${idx + 1}`,
      relation:
        (asStr(answers[`${p}_relation`]) as FamilyRelation) ||
        prev?.relation ||
        FamilyRelation.Other,
      nationalId: asStr(answers[`${p}_nid`], prev?.nationalId ?? ''),
      age: prev?.age,
      maritalStatus:
        (asStr(answers[`${p}_marital`]) as MaritalStatus) ||
        prev?.maritalStatus ||
        MaritalStatus.Married,
      education: prev?.education || EducationLevel.Primary,
      workCapacity:
        (asStr(answers[`${p}_work`]) as WorkCapacityOther) ||
        prev?.workCapacity ||
        WorkCapacityOther.Unable,
      illness: {
        hasIllness: Boolean(answers[`${p}_ill`]),
        diseaseTypes: asArr(answers[`${p}_diseases`]).length ? (asArr(answers[`${p}_diseases`]) as DiseaseType[]) : prev?.illness.diseaseTypes,
        description: asStr(answers[`${p}_ill_desc`], prev?.illness.description ?? ''),
        monthlyTreatmentCost: asNum(answers[`${p}_ill_cost`], prev?.illness.monthlyTreatmentCost ?? 0),
        coverage: (asStr(answers[`${p}_ill_coverage`]) as HealthCoverage) || prev?.illness.coverage,
        medicalDocuments: extractMedicalDocList(answers[`${p}_ill_docs`]) ?? prev?.illness.medicalDocuments,
      },
      documents: docVal || prev?.documents?.nationalIdOrCert
        ? { nationalIdOrCert: docVal ?? prev?.documents?.nationalIdOrCert }
        : undefined,
    };
  });

  const rawExpats = Array.isArray(answers.expat_details)
    ? (answers.expat_details as Array<Record<string, unknown>>)
        .map((row) => ({
          personName: asStr(row['اسم الشخص'] ?? row.personName),
          details: asStr(row['التفاصيل'] ?? row.details),
        }))
        .filter((row) => row.personName || row.details)
    : undefined;

  const isDraftStatus = status === CaseStatus.Draft;
  const existingIsOfficialCode = Boolean(
    existing?.caseNo &&
      existing.caseNo !== DRAFT_CASE_CODE_LABEL &&
      /^EHS-\d+$/i.test(existing.caseNo.trim())
  );
  const resolvedCaseNo = isDraftStatus
    ? existing?.status === CaseStatus.Draft && existing.caseNo
      ? existing.caseNo
      : existingIsOfficialCode && existing?.caseNo
        ? formatCaseCode(existing.caseNo)
        : DRAFT_CASE_CODE_LABEL
    : existingIsOfficialCode && existing?.caseNo
      ? formatCaseCode(existing.caseNo)
      : generateNextCaseCode(nextSeq);

  return {
    id: existing?.id ?? (isDraftStatus ? `case-draft-${Date.now()}` : `case-${Date.now()}`),
    caseNo: resolvedCaseNo,
    status,
    completionScore: computedCompletion,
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
          diseaseTypes:
            asArr(answers.head_diseases).length > 0
              ? (asArr(answers.head_diseases) as DiseaseType[])
              : existing?.form.head.illness.diseaseTypes,
          description: asStr(answers.head_ill_desc, existing?.form.head.illness.description ?? ''),
          monthlyTreatmentCost: asNum(answers.head_ill_cost),
          coverage:
            (asStr(answers.head_ill_coverage) as HealthCoverage) ||
            existing?.form.head.illness.coverage,
          medicalDocuments: medicalDocNames ?? existing?.form.head.illness.medicalDocuments,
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
      children: builtChildren,
      otherMembers: builtOthers,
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
        expatDetails: rawExpats ?? existing?.form.housing.expatDetails,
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
