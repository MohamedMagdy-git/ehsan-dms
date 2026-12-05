'use client';

import React from 'react';
import { useApp } from '@/context/app-context';
import { UnifiedCaseSurvey } from './unified-case-survey';

export type { AttachmentItem } from './case-study/types';

export function CaseStudyModal() {
  const {
    isFieldSurveyModalOpen,
    setIsFieldSurveyModalOpen,
    surveyTargetCaseId,
    cases,
  } = useApp();

  const targetCase = surveyTargetCaseId
    ? cases.find((c) => c.id === surveyTargetCaseId) || null
    : null;

  return (
    <UnifiedCaseSurvey
      mode={targetCase ? 'survey' : 'create'}
      isOpen={isFieldSurveyModalOpen}
      targetCase={targetCase}
      onClose={() => setIsFieldSurveyModalOpen(false)}
    />
  );
}
