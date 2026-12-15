import type { BeneficiaryCase } from '@/types';
import { computeUnifiedSurveyProgressFromBeneficiaryCase } from '@/lib/unified-survey-progress';
import {
  SURVEY_SECTIONS,
  type SurveyCompletenessResult,
  type SurveyPushQuestionParams,
  type SurveyQuestionAnswerItem,
  type SurveySectionId,
} from './types';
import { getResolvedMobileSurvey } from './members-and-docs';
import { appendSections1To2Questions } from './qa-sections-1-to-2';
import { appendSections3To4Questions } from './qa-sections-3-to-4';
import { appendSections5To6Questions } from './qa-sections-5-to-6';

function getSectionTitle(sectionId: SurveySectionId): string {
  return SURVEY_SECTIONS.find((s) => s.id === sectionId)?.title || '';
}

export function getFieldSurveyQuestionAnswers(c: BeneficiaryCase): SurveyQuestionAnswerItem[] {
  const ms = getResolvedMobileSurvey(c);
  const items: SurveyQuestionAnswerItem[] = [];
  let qCounter = 1;

  const pushQuestion = (params: SurveyPushQuestionParams) => {
    const isOptional = Boolean(params.isOptional);
    const hasValue = params.hasValue;
    const isFulfilled = isOptional ? true : hasValue;
    const isMissingRequired = !isOptional && !hasValue;

    items.push({
      number: qCounter++,
      key: params.key,
      fieldId: params.fieldId,
      sectionId: params.sectionId,
      sectionTitle: getSectionTitle(params.sectionId),
      question: params.question,
      missingLabel: params.missingLabel,
      isOptional,
      isFulfilled,
      hasValue,
      isMissingRequired,
      answerText: hasValue
        ? params.answerText
        : isOptional
        ? 'لم يُضف (اختياري)'
        : 'غير مجاب',
      answerDetail: params.answerDetail,
      subItems: params.subItems,
    });
  };

  appendSections1To2Questions(ms, pushQuestion);
  appendSections3To4Questions(ms, pushQuestion);
  appendSections5To6Questions(ms, c.priority, pushQuestion);

  return items;
}

export function calculateFieldSurveyCompleteness(c: BeneficiaryCase): SurveyCompletenessResult {
  const questions = getFieldSurveyQuestionAnswers(c);
  const unified = computeUnifiedSurveyProgressFromBeneficiaryCase(c, {
    includeLocalDraft: false,
  });

  const totalFields = unified.totalCount;
  const completedFields = unified.completedCount;
  const completenessPercentage = unified.percentage;
  const missingCount = unified.missingCount;
  const isComplete = missingCount === 0;
  const missingItems = unified.missingItems.map((item) => item.question.label);

  let statusBadge: SurveyCompletenessResult['statusBadge'];
  if (isComplete) {
    statusBadge = {
      label: 'مكتملة',
      variant: 'complete',
      badgeClass: 'text-slate-700 font-semibold',
      barClass: 'bg-[#005756]',
    };
  } else if (completenessPercentage >= 80) {
    statusBadge = {
      label: 'شبه مكتملة',
      variant: 'almost',
      badgeClass: 'text-slate-600 font-medium',
      barClass: 'bg-slate-500',
    };
  } else {
    statusBadge = {
      label: 'ناقصة بيانات',
      variant: 'incomplete',
      badgeClass: 'text-slate-500 font-medium',
      barClass: 'bg-slate-400',
    };
  }

  return {
    completedFields,
    totalFields,
    completenessPercentage,
    percentage: completenessPercentage,
    missingCount,
    isComplete,
    statusBadge,
    missingItems,
    questions,
  };
}
