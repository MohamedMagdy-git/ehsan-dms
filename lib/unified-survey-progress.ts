import type { BeneficiaryCase, MemberMedicalBlock } from '@/types';
import { AidFrequency, AidReason, AidType, Case, CaseStatus } from '@/types/field-case';
import { caseToAnswers } from '@/lib/researcher/case-mappers';
import { buildQuestions, type Answers, type Question } from '@/lib/researcher/intake-engine';
import { readResearcherDraft } from '@/lib/researcher/offline-queue';
import { getResolvedMobileSurvey } from '@/lib/survey-completeness/members-and-docs';
import {
  buildMedicalDocsMap,
  mapSurveyAssetsToField,
  mapSurveyChildEduToField,
  mapSurveyChildWorkToField,
  mapSurveyCoverageToField,
  mapSurveyDiseasesToField,
  mapSurveyEducationToField,
  mapSurveyHeadWorkToField,
  mapSurveyHousingToField,
  mapSurveyMaritalToField,
  mapSurveyOtherWorkToField,
  mapSurveyRelationToField,
} from '@/lib/survey-enum-mappers';

export {
  buildMedicalDocsMap,
  mapSurveyAssetsToField,
  mapSurveyChildEduToField,
  mapSurveyChildWorkToField,
  mapSurveyCoverageToField,
  mapSurveyDiseasesToField,
  mapSurveyEducationToField,
  mapSurveyHeadWorkToField,
  mapSurveyHousingToField,
  mapSurveyMaritalToField,
  mapSurveyOtherWorkToField,
  mapSurveyRelationToField,
} from '@/lib/survey-enum-mappers';

export interface SurveyQuestionItem {
  question: Question;
  index: number;
  isDone: boolean;
}

export interface SurveySectionGroup {
  section: string;
  sectionNumber: number;
  items: SurveyQuestionItem[];
  doneCount: number;
  totalCount: number;
}

export interface SurveyProgressSummary {
  answers: Answers;
  activeQuestions: Question[];
  questions: Question[];
  answeredIds: Set<string>;
  groups: SurveySectionGroup[];
  totalCount: number;
  completedCount: number;
  missingItems: SurveyQuestionItem[];
  missingCount: number;
  firstMissingIndex: number | null;
  missingRequiredItems: SurveyQuestionItem[];
  missingRequiredCount: number;
  firstMissingRequiredIndex: number | null;
  percentage: number;
}

export interface ResolveProgressOptions {
  includeLocalDraft?: boolean;
}

export function isAnswerFilled(val: unknown): boolean {
  if (val === null || val === undefined || val === '') return false;
  if (typeof val === 'string') return val.trim().length > 0;
  if (Array.isArray(val)) {
    return val.some((item) => {
      if (item === null || item === undefined) return false;
      if (typeof item === 'object') {
        return Object.values(item as Record<string, unknown>).some((sub) => isAnswerFilled(sub));
      }
      return String(item).trim().length > 0;
    });
  }
  if (typeof val === 'object') return Object.values(val).some((v) => isAnswerFilled(v));
  return true;
}

function applyMedicalBlockToAnswers(
  target: Answers,
  prefix: string,
  medical: MemberMedicalBlock,
  fallbackMedicalDoc?: string
): void {
  if (medical.hasIllness !== null && medical.hasIllness !== undefined) {
    target[`${prefix}_ill`] = Boolean(medical.hasIllness);
  }
  if (medical.hasIllness === true) {
    const diseases = mapSurveyDiseasesToField(medical.diseases);
    if (diseases.length > 0) target[`${prefix}_diseases`] = diseases;
    if (medical.conditionDescription?.trim()) {
      target[`${prefix}_ill_desc`] = medical.conditionDescription.trim();
    }
    if (typeof medical.monthlyTreatmentCost === 'number' && medical.monthlyTreatmentCost > 0) {
      target[`${prefix}_ill_cost`] = medical.monthlyTreatmentCost;
    }
    const coverage = mapSurveyCoverageToField(medical.healthCoverage);
    if (coverage) target[`${prefix}_ill_coverage`] = coverage;
    const medDocs = buildMedicalDocsMap(medical.attachments, fallbackMedicalDoc);
    if (medDocs) target[`${prefix}_ill_docs`] = medDocs;
  }
}

export function groupSurveyQuestions(
  questions: Question[],
  answeredIds: Set<string>
): SurveySectionGroup[] {
  const map = new Map<string, SurveyQuestionItem[]>();
  questions.forEach((question, index) => {
    const item: SurveyQuestionItem = {
      question,
      index,
      isDone: answeredIds.has(question.id),
    };
    const existing = map.get(question.section);
    if (existing) existing.push(item);
    else map.set(question.section, [item]);
  });

  return Array.from(map.entries()).map(([section, items], idx) => ({
    section,
    sectionNumber: idx + 1,
    items,
    doneCount: items.filter((item) => item.isDone).length,
    totalCount: items.length,
  }));
}

export function computeSurveyProgress(answers: Answers): SurveyProgressSummary {
  const activeQuestions = buildQuestions(answers);
  const answeredIds = new Set(
    activeQuestions.filter((q) => isAnswerFilled(answers[q.id])).map((q) => q.id)
  );
  const groups = groupSurveyQuestions(activeQuestions, answeredIds);
  const missingItems: SurveyQuestionItem[] = [];

  activeQuestions.forEach((question, index) => {
    if (!answeredIds.has(question.id)) {
      missingItems.push({ question, index, isDone: false });
    }
  });

  const totalCount = activeQuestions.length;
  const completedCount = answeredIds.size;
  const missingCount = missingItems.length;
  const firstMissingIndex = missingItems[0]?.index ?? null;
  const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 100;

  return {
    answers,
    activeQuestions,
    questions: activeQuestions,
    answeredIds,
    groups,
    totalCount,
    completedCount,
    missingItems,
    missingCount,
    firstMissingIndex,
    missingRequiredItems: missingItems,
    missingRequiredCount: missingCount,
    firstMissingRequiredIndex: firstMissingIndex,
    percentage,
  };
}

export function resolveCaseSurveyAnswers(
  caseData: Case,
  options: ResolveProgressOptions = {}
): Answers {
  const { includeLocalDraft = true } = options;
  if (caseData.status === CaseStatus.Draft) {
    if (!includeLocalDraft) return {};
    return readResearcherDraft(caseData.id)?.answers ?? {};
  }
  const base = caseToAnswers(caseData);
  if (!includeLocalDraft) return base;
  const savedDraft = readResearcherDraft(caseData.id);
  return savedDraft ? { ...base, ...savedDraft.answers } : base;
}

export function computeUnifiedSurveyProgressFromCase(
  caseData: Case,
  options: ResolveProgressOptions = {}
): SurveyProgressSummary {
  return computeSurveyProgress(resolveCaseSurveyAnswers(caseData, options));
}

export function beneficiaryCaseToUnifiedAnswers(
  bc: BeneficiaryCase,
  options: ResolveProgressOptions = {}
): Answers {
  const { includeLocalDraft = false } = options;
  const ms = getResolvedMobileSurvey(bc);
  const isCleanDraft = Boolean(bc.surveyAnswers?.isDraftCleanSlate || bc.status === 'draft');

  const headIdFallback = !isCleanDraft
    ? bc.attachments?.find((a) => a.category === 'national_id')?.fileName
    : undefined;
  const headMedFallback = !isCleanDraft
    ? bc.attachments?.find((a) => a.category === 'medical_report')?.fileName
    : undefined;

  const headDocsMap: Record<string, string> = {};
  const frontDoc = ms.section2.identityDocs.nationalIdFront || headIdFallback;
  if (frontDoc) headDocsMap['صورة البطاقة (أمام)'] = frontDoc;
  if (ms.section2.identityDocs.nationalIdBack) {
    headDocsMap['صورة البطاقة (خلف)'] = ms.section2.identityDocs.nationalIdBack;
  }
  if (ms.section2.identityDocs.birthCertificate) {
    headDocsMap['شهادة الميلاد'] = ms.section2.identityDocs.birthCertificate;
  }

  const civilDocFile =
    ms.section1.deathOrDivorceCertificateFile || ms.section2.deathOrDivorceCertificateFile;

  const validReasons = (ms.section1.needReasons || []).filter((r) =>
    Object.values(AidReason).includes(r as AidReason)
  );
  const housingType = mapSurveyHousingToField(ms.section5.housingType);
  const assets = mapSurveyAssetsToField(ms.section5.ownedAssets);

  const answers: Answers = {
    aid_reasons: validReasons.length > 0 ? validReasons : undefined,
    referral_source: ms.section1.referralMethod?.trim() || undefined,
    head_name: ms.section2.fullName?.trim() || undefined,
    head_nid: ms.section2.nationalId?.trim() || undefined,
    head_phone: ms.section2.phone?.trim() || undefined,
    head_marital: mapSurveyMaritalToField(ms.section2.maritalStatus) || undefined,
    head_civil_doc: civilDocFile ? { 'شهادة الوفاة أو قسيمة الطلاق': civilDocFile } : undefined,
    head_education: mapSurveyEducationToField(ms.section2.educationLevel) || undefined,
    head_work: mapSurveyHeadWorkToField(ms.section2.workAbility) || undefined,
    head_job: ms.section2.currentJob?.trim() || undefined,
    head_docs: Object.keys(headDocsMap).length > 0 ? headDocsMap : undefined,
    children_count:
      ms.section3.hasChildren === null
        ? undefined
        : ms.section3.hasChildren
          ? ms.section3.children.length
          : 0,
    children_names: ms.section3.hasChildren ? ms.section3.children.map((ch) => ch.name) : [],
    other_count:
      ms.section4.hasOtherRelatives === null
        ? undefined
        : ms.section4.hasOtherRelatives
          ? ms.section4.relatives.length
          : 0,
    other_names: ms.section4.hasOtherRelatives
      ? ms.section4.relatives.map((r) => r.fullNameQuad)
      : [],
    address: ms.section5.detailedAddress?.trim() || undefined,
    gps_location: ms.section5.gpsLocation
      ? { lat: ms.section5.gpsLocation.lat, lng: ms.section5.gpsLocation.lng }
      : undefined,
    housing_type: housingType || undefined,
    rent:
      typeof ms.section5.monthlyRentAmount === 'number' && ms.section5.monthlyRentAmount > 0
        ? ms.section5.monthlyRentAmount
        : undefined,
    housing_desc: ms.section5.housingDescription?.trim() || undefined,
    income:
      !isCleanDraft || ms.section5.basicMonthlyIncome > 0
        ? ms.section5.basicMonthlyIncome
        : undefined,
    income_extra:
      ms.section5.additionalMonthlyIncome > 0 ? ms.section5.additionalMonthlyIncome : undefined,
    income_desc: ms.section5.incomeSourcesDescription?.trim() || undefined,
    has_expat: ms.section5.hasExpatMember === null ? undefined : Boolean(ms.section5.hasExpatMember),
    expat_details:
      ms.section5.expatMembers.length > 0
        ? ms.section5.expatMembers.map((e) => ({
            'اسم الشخص': e.memberName,
            'التفاصيل': e.expatSituationDescription,
          }))
        : undefined,
    has_debts:
      isCleanDraft && ms.section5.monthlyDebtsAmount === 0 && !ms.section5.debtsDescription
        ? undefined
        : ms.section5.monthlyDebtsAmount > 0,
    debts: ms.section5.monthlyDebtsAmount > 0 ? ms.section5.monthlyDebtsAmount : undefined,
    debts_desc: ms.section5.debtsDescription?.trim() || undefined,
    assets: assets.length > 0 ? assets : undefined,
    assets_desc: ms.section5.assetsDescription?.trim() || undefined,
    aid_type:
      ms.section6.requestedAidKind === 'عينية'
        ? AidType.InKind
        : ms.section6.requestedAidKind === 'مادية'
          ? AidType.Financial
          : undefined,
    aid_freq:
      ms.section6.financialAidFrequency === 'مرة واحدة'
        ? AidFrequency.OneTime
        : ms.section6.financialAidFrequency === 'بشكل دوري'
          ? AidFrequency.Monthly
          : undefined,
    requested_amount:
      typeof ms.section6.proposedFinancialAmount === 'number' &&
      ms.section6.proposedFinancialAmount > 0
        ? ms.section6.proposedFinancialAmount
        : undefined,
    aid_desc: ms.section6.needDescription?.trim() || undefined,
    summary: ms.section6.caseSummaryDescription?.trim() || undefined,
    priority: ms.section6.priorityRating ?? undefined,
  };

  applyMedicalBlockToAnswers(answers, 'head', ms.section2.medical, headMedFallback);

  if (ms.section3.hasChildren) {
    ms.section3.children.forEach((child, idx) => {
      const p = `child_${idx}`;
      const mappedEdu = mapSurveyChildEduToField(child.educationStatus);
      const mappedWork = mapSurveyChildWorkToField(child.workStatus, mappedEdu);
      if (child.nationalId?.trim()) answers[`${p}_nid`] = child.nationalId.trim();
      if (mappedEdu) answers[`${p}_edu`] = mappedEdu;
      if (mappedWork) answers[`${p}_work`] = mappedWork;
      const doc =
        child.identityDocs.nationalIdFront ||
        child.identityDocs.nationalIdBack ||
        child.identityDocs.birthCertificate;
      if (doc) answers[`${p}_docs`] = { 'بطاقة الرقم القومي أو شهادة الميلاد': doc };
      applyMedicalBlockToAnswers(answers, p, child.medical);
    });
  }

  if (ms.section4.hasOtherRelatives) {
    ms.section4.relatives.forEach((rel, idx) => {
      const p = `other_${idx}`;
      const mappedRelation = mapSurveyRelationToField(rel.relationToBreadwinner);
      const mappedMarital = mapSurveyMaritalToField(rel.maritalStatus);
      const mappedWork = mapSurveyOtherWorkToField(rel.workAbility);
      if (mappedRelation) answers[`${p}_relation`] = mappedRelation;
      if (rel.nationalId?.trim()) answers[`${p}_nid`] = rel.nationalId.trim();
      if (mappedMarital) answers[`${p}_marital`] = mappedMarital;
      if (mappedWork) answers[`${p}_work`] = mappedWork;
      const doc =
        rel.identityDocs.nationalIdFront ||
        rel.identityDocs.nationalIdBack ||
        rel.identityDocs.birthCertificate;
      if (doc) answers[`${p}_docs`] = { 'بطاقة الرقم القومي أو شهادة الميلاد': doc };
      applyMedicalBlockToAnswers(answers, p, rel.medical);
    });
  }

  if (!includeLocalDraft) return answers;
  const savedDraft = readResearcherDraft(bc.id);
  return savedDraft ? { ...answers, ...savedDraft.answers } : answers;
}

export function computeUnifiedSurveyProgressFromBeneficiaryCase(
  bc: BeneficiaryCase,
  options: ResolveProgressOptions = {}
): SurveyProgressSummary {
  return computeSurveyProgress(beneficiaryCaseToUnifiedAnswers(bc, options));
}
