'use client';

import React from 'react';
import type { UnifiedMobileSurveyData } from '@/types';
import type { SurveyCompletenessResult } from '@/lib/survey-completeness';
import type { EditCaseMetaFields, SurveyStepNumber, UnifiedSurveyMode } from './types';
import type { FieldJumpTarget } from './hooks/use-field-focus-jump';
import type { DuplicateCaseMatch, LiveStudyEvaluation } from './utils/study-validation';
import { Step1Admin } from './steps/step-1-admin';
import { Step2Breadwinner } from './steps/step-2-breadwinner';
import { Step3Children } from './steps/step-3-children';
import { Step4Relatives } from './steps/step-4-relatives';
import { Step5HousingFinance } from './steps/step-5-housing-finance';
import { Step6Assessment } from './steps/step-6-assessment';

interface SurveyStepRendererProps {
  currentStep: number;
  mode: UnifiedSurveyMode;
  mobileSurvey: UnifiedMobileSurveyData;
  setMobileSurvey: React.Dispatch<React.SetStateAction<UnifiedMobileSurveyData>>;
  editMeta: EditCaseMetaFields;
  onUpdateEditMeta: (updates: Partial<EditCaseMetaFields>) => void;
  isCapturingGps: boolean;
  gpsError: string | null;
  onCaptureGps: () => void;
  onClearGps: () => void;
  liveEvaluation: LiveStudyEvaluation;
  duplicateNationalIdMatch: DuplicateCaseMatch | null;
  completeness: SurveyCompletenessResult;
  onJumpToStep: (step: SurveyStepNumber, fieldId?: string) => void;
  focusFieldRequest?: FieldJumpTarget | null;
}

export function SurveyStepRenderer({
  currentStep,
  mode,
  mobileSurvey,
  setMobileSurvey,
  editMeta,
  onUpdateEditMeta,
  isCapturingGps,
  gpsError,
  onCaptureGps,
  onClearGps,
  liveEvaluation,
  duplicateNationalIdMatch,
  completeness,
  onJumpToStep,
  focusFieldRequest,
}: SurveyStepRendererProps) {
  switch (currentStep) {
    case 1:
      return (
        <Step1Admin
          section1={mobileSurvey.section1}
          onChange={(nextSection1) =>
            setMobileSurvey((prev) => ({ ...prev, section1: nextSection1 }))
          }
          breadwinnerMaritalStatus={mobileSurvey.section2.maritalStatus}
          mode={mode}
          editMeta={editMeta}
          onUpdateEditMeta={onUpdateEditMeta}
        />
      );
    case 2:
      return (
        <Step2Breadwinner
          section2={mobileSurvey.section2}
          onChange={(nextSection2) =>
            setMobileSurvey((prev) => ({
              ...prev,
              section2: nextSection2,
              section1: {
                ...prev.section1,
                deathOrDivorceCertificateFile:
                  nextSection2.deathOrDivorceCertificateFile ||
                  prev.section1.deathOrDivorceCertificateFile,
              },
            }))
          }
          isOrphanNeedSelected={mobileSurvey.section1.needReasons.includes('أيتام')}
          duplicateNationalIdMatch={duplicateNationalIdMatch}
          mode={mode}
          editMeta={editMeta}
          onUpdateEditMeta={onUpdateEditMeta}
        />
      );
    case 3:
      return (
        <Step3Children
          section3={mobileSurvey.section3}
          onChange={(nextSection3) =>
            setMobileSurvey((prev) => ({ ...prev, section3: nextSection3 }))
          }
          focusFieldRequest={focusFieldRequest}
        />
      );
    case 4:
      return (
        <Step4Relatives
          section4={mobileSurvey.section4}
          onChange={(nextSection4) =>
            setMobileSurvey((prev) => ({ ...prev, section4: nextSection4 }))
          }
          focusFieldRequest={focusFieldRequest}
        />
      );
    case 5:
      return (
        <Step5HousingFinance
          section5={mobileSurvey.section5}
          onChange={(nextSection5) =>
            setMobileSurvey((prev) => ({ ...prev, section5: nextSection5 }))
          }
          section2={mobileSurvey.section2}
          section3={mobileSurvey.section3}
          section4={mobileSurvey.section4}
          liveEvaluation={liveEvaluation}
          isCapturingGps={isCapturingGps}
          gpsError={gpsError}
          onCaptureGps={onCaptureGps}
          onClearGps={onClearGps}
        />
      );
    case 6:
      return (
        <Step6Assessment
          section6={mobileSurvey.section6}
          onChange={(nextSection6) =>
            setMobileSurvey((prev) => ({ ...prev, section6: nextSection6 }))
          }
          section1={mobileSurvey.section1}
          liveEvaluation={liveEvaluation}
          completeness={completeness}
          onJumpToStep={onJumpToStep}
        />
      );
    default:
      return null;
  }
}
