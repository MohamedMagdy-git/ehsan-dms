import type { MockAttachment } from '@/types';

export type SurveySectionId =
  | 'section1_admin_reasons'
  | 'section2_breadwinner'
  | 'section3_children'
  | 'section4_relatives'
  | 'section5_housing_financials'
  | 'section6_evaluation';

export interface SurveySectionDefinition {
  id: SurveySectionId;
  title: string;
  order: number;
}

export const SURVEY_SECTIONS: SurveySectionDefinition[] = [
  { id: 'section1_admin_reasons', title: 'أولاً: أسباب المساعدة والبيانات الإدارية', order: 1 },
  { id: 'section2_breadwinner', title: 'ثانياً: بيانات عائل الأسرة', order: 2 },
  { id: 'section3_children', title: 'ثالثاً: بيانات الأبناء', order: 3 },
  { id: 'section4_relatives', title: 'رابعاً: أفراد آخرون مقيمون مع الأسرة', order: 4 },
  { id: 'section5_housing_financials', title: 'خامساً: السكن والدخل والالتزامات والأملاك', order: 5 },
  { id: 'section6_evaluation', title: 'سادساً: التقييم والمساعدة المطلوبة', order: 6 },
];

export interface SurveyQuestionAnswerItem {
  number: number;
  key: string;
  /** معرّف الحقل المستهدف في DOM للانتقال والتركيز المباشر */
  fieldId?: string;
  sectionId: SurveySectionId;
  sectionTitle: string;
  question: string;
  /** نص واضح ومختصر يظهر في قائمة النواقص الفعلية */
  missingLabel?: string;
  isOptional: boolean;
  /** true إذا تمت الإجابة أو كان السؤال اختيارياً */
  isFulfilled: boolean;
  /** true فقط إذا أدخل الباحث قيمة فعلية غير فارغة */
  hasValue: boolean;
  /** true فقط إذا كان السؤال إلزامياً ولم يُجب عليه */
  isMissingRequired: boolean;
  answerText: string;
  answerDetail?: string;
  subItems?: string[];
}

export interface CoreDocumentsStats {
  completed: number;
  total: number;
  percentage: number;
  isComplete: boolean;
  nonVoiceAttachments: MockAttachment[];
  missingDocLabels: string[];
  checks: Array<{ label: string; done: boolean; applicable?: boolean; statusLabel?: string }>;
}

export interface SurveyCompletenessResult {
  completedFields: number;
  totalFields: number;
  /** النسبة المئوية الفعلية لاكتمال الاستمارة الموحدة */
  completenessPercentage: number;
  /** اسم بديل متوافق للعرض المباشر */
  percentage: number;
  missingCount: number;
  isComplete: boolean;
  statusBadge: {
    label: string;
    variant: 'complete' | 'almost' | 'incomplete';
    badgeClass: string;
    barClass: string;
  };
  /** قائمة النواقص الفعلية بنصوص واضحة ومباشرة */
  missingItems: string[];
  /** مصفوفة الأسئلة والأجوبة المستخرجة مباشرة من الاستمارة الموحدة */
  questions: SurveyQuestionAnswerItem[];
}

export interface SurveyPushQuestionParams {
  key: string;
  fieldId?: string;
  sectionId: SurveySectionId;
  question: string;
  missingLabel?: string;
  isOptional?: boolean;
  hasValue: boolean;
  answerText: string;
  answerDetail?: string;
  subItems?: string[];
}

export type SurveyPushQuestionFn = (params: SurveyPushQuestionParams) => void;

export const FIELD_SURVEY_TOTAL_QUESTIONS = 25;
