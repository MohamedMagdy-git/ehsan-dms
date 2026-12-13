import type { CaseStatus, PayoutMethod } from '@/types';
import { UNIFIED_SURVEY_SECTIONS, type SurveyStepNumber } from '@/lib/survey-constants';

export const LEGACY_DRAFT_STORAGE_KEY = 'ehsan_case_study_draft_v1';

export const getLegacyDraftStorageKey = (caseId: string | null) =>
  caseId ? `case_study_draft_${caseId}` : 'case_study_draft_general';

export const getDraftStorageKey = (caseId: string | null) =>
  `ehsan_study_draft_${caseId || 'new'}`;

export const ENABLE_AI_EXTRACTION_V2 = false;

export const TOTAL_QUESTIONS = UNIFIED_SURVEY_SECTIONS.length;

export type UnifiedSurveyMode = 'create' | 'survey' | 'edit';

export interface EditCaseMetaFields {
  secondaryName: string;
  governorate: string;
  district: string;
  status: CaseStatus;
  payoutMethod: PayoutMethod;
  walletNumber: string;
}

export const SURVEY_STEP_ITEMS = UNIFIED_SURVEY_SECTIONS;

export type { SurveyStepNumber };

export type IWindow = typeof window & {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
};

export interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

export interface AttachmentItem {
  id: string;
  category: 'adultIds' | 'minorCerts' | 'medicalProof' | 'customExtra' | 'voiceRecording';
  title: string;
  fileName: string;
  fileSize: string;
  progress: number;
  status: 'uploading' | 'completed';
  customDescription?: string;
}

export interface SubmittedSummaryData {
  caseName: string;
  gap: number;
  researcher: string;
  membersCount: number;
  queuedOffline?: boolean;
}
