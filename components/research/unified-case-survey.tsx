'use client';

import React, { useCallback, useRef, useState } from 'react';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/context/toast-context';
import type { BeneficiaryCase } from '@/types';
import {
  SURVEY_STEP_ITEMS,
  TOTAL_QUESTIONS,
  type AttachmentItem,
  type UnifiedSurveyMode,
} from './case-study/types';
import { CaseStudyHeader } from './case-study/case-study-header';
import { CaseStudyFooterNav } from './case-study/case-study-footer-nav';
import { StudyStepHeader } from './case-study/study-step-header';
import { StudyStepFooter } from './case-study/study-step-footer';
import { VerticalStepperSidebar } from './case-study/vertical-stepper-sidebar';
import { SurveyStepRenderer } from './case-study/survey-step-renderer';
import { CaseStudyIncompleteModal } from './case-study/case-study-incomplete-modal';
import {
  CaseStudyCloseConfirmModal,
  CaseStudyStatusBanners,
  CaseStudySuccessView,
} from './case-study/case-study-overlays';
import { SurveyVoiceProvider } from './case-study/hooks/survey-voice-context';
import { useCaseStudyVoice } from './case-study/hooks/use-case-study-voice';
import { useSurveyPersistence } from './case-study/hooks/use-survey-persistence';
import { useFieldFocusJump } from './case-study/hooks/use-field-focus-jump';
import { ModalPortal } from '@/components/ui/modal-portal';

export interface UnifiedCaseSurveyProps {
  mode: UnifiedSurveyMode;
  isOpen: boolean;
  targetCase: BeneficiaryCase | null;
  onClose: () => void;
}

export function UnifiedCaseSurvey({
  mode,
  isOpen,
  targetCase,
  onClose,
}: UnifiedCaseSurveyProps) {
  const { user: authUser } = useAuth();
  const { showToast: triggerToast } = useToast();
  const isResearcherPOV = authUser.role === 'researcher';
  const [, setUploadedDocs] = useState<AttachmentItem[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback(
    (message: string) =>
      triggerToast({ title: message, variant: message.startsWith('تم') ? 'success' : 'info' }),
    [triggerToast]
  );

  const voice = useCaseStudyVoice({
    setUploadedDocs,
    showToast,
    audioPlayerRef,
  });

  const state = useSurveyPersistence({
    mode,
    isOpen,
    targetCase,
    onClose,
    fullAudioUrl: voice.fullAudioUrl,
    fullAudioDuration: voice.fullAudioDuration,
    setFullAudioUrl: voice.setFullAudioUrl,
    setFullAudioDuration: voice.setFullAudioDuration,
    setIsPlayingAudio: voice.setIsPlayingAudio,
    stopVoiceDictation: voice.stopVoiceDictation,
  });

  const { handleStepOrFieldJump, lastJumpTarget } = useFieldFocusJump({
    isOpen,
    currentStep: state.currentStep,
    goToStep: state.goToStep,
    scrollContainerRef,
  });

  if (!isOpen) return null;

  const activeStepMeta =
    SURVEY_STEP_ITEMS.find((s) => s.id === state.currentStep) || SURVEY_STEP_ITEMS[0];
  const isStepOptional = Boolean(activeStepMeta.isOptional);
  const isStepReady =
    state.currentStepValidation.valid && !state.duplicateNationalIdMatch;

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[65] flex items-center justify-center bg-slate-950/60 p-0 sm:p-4 select-none"
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="relative w-full max-w-5xl h-[100dvh] sm:h-[92vh] sm:max-h-[880px] bg-white sm:rounded-2xl overflow-hidden flex flex-col border border-slate-200"
          onClick={(e) => e.stopPropagation()}
        >
          <audio
            ref={audioPlayerRef}
            src={voice.fullAudioUrl || undefined}
            onEnded={() => voice.setIsPlayingAudio(false)}
            className="hidden"
          />

          {/* الهيدر المكتبي الأصلي على الشاشات المتوسطة والكبيرة */}
          <div className="hidden md:block shrink-0">
            <CaseStudyHeader
              mode={mode}
              caseCode={targetCase?.code}
              caseName={targetCase?.primaryName || targetCase?.fullName}
              lastSavedTime={state.lastSavedTime}
              isSuccessSubmitted={state.isSuccessSubmitted}
              isFullAudioRecording={voice.isFullAudioRecording}
              fullAudioUrl={voice.fullAudioUrl}
              fullAudioDuration={voice.fullAudioDuration}
              isPlayingAudio={voice.isPlayingAudio}
              formatDuration={voice.formatDuration}
              onStartRecording={voice.startFullAudioRecording}
              onStopRecording={voice.stopFullAudioRecording}
              onTogglePlayAudio={voice.togglePlayRecordedAudio}
              onDeleteRecording={voice.deleteFullAudioRecording}
              onRequestClose={state.handleRequestClose}
            />
          </div>

          {/* هيدر الموبايل المركّز على الشاشات الصغيرة فقط */}
          <div className="md:hidden shrink-0">
            <StudyStepHeader
              currentStep={state.currentStep}
              totalSteps={TOTAL_QUESTIONS}
              sectionTitle={activeStepMeta.shortTitle}
              isSuccessSubmitted={state.isSuccessSubmitted}
              isOnline={state.isOnline}
              lastSavedTime={state.lastSavedTime}
              onBack={() => handleStepOrFieldJump(state.currentStep - 1)}
              onRequestClose={state.handleRequestClose}
            />
          </div>

          <CaseStudyStatusBanners
            hasRestoredDraftBanner={state.hasRestoredDraftBanner}
            restoredDraftTime={state.restoredDraftTime}
            onResetDraftToEmpty={state.handleResetDraftAndStartFresh}
            onDismissRestoredBanner={state.dismissRestoredBanner}
            isSuccessSubmitted={state.isSuccessSubmitted}
            adminRevisionNote={state.adminRevisionNote}
            isRevisionBannerExpanded={state.isRevisionBannerExpanded}
            onToggleRevisionBanner={() =>
              state.setIsRevisionBannerExpanded((prev) => !prev)
            }
          />

          <div className="flex-1 min-h-0 flex overflow-hidden">
            {!state.isSuccessSubmitted && (
              <VerticalStepperSidebar
                currentStep={state.currentStep}
                visitedSteps={state.visitedSteps}
                survey={state.mobileSurvey}
                liveEvaluation={state.liveEvaluation}
                onSelectStep={handleStepOrFieldJump}
              />
            )}

            <div
              ref={scrollContainerRef}
              className="flex-1 min-w-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 bg-white md:bg-slate-50/40"
            >
              {state.isSuccessSubmitted ? (
                <CaseStudySuccessView
                  submittedSummary={state.submittedSummary}
                  visitorName={
                    state.mobileSurvey.section1.visitorName ||
                    state.mobileSurvey.section1.caseManagerName
                  }
                  isResearcherPOV={isResearcherPOV}
                  onFinishAndNavigate={state.handleFinishAndNavigate}
                />
              ) : (
                <SurveyVoiceProvider value={voice.voiceContextValue}>
                  <div className="space-y-4 pb-4">
                    <div className="pb-1.5 border-b border-slate-200/70">
                      <h3 className="text-base md:text-sm font-bold text-slate-800 leading-snug">
                        {activeStepMeta.fullTitle}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {activeStepMeta.subtitle}
                      </p>
                    </div>

                    <SurveyStepRenderer
                      currentStep={state.currentStep}
                      mode={mode}
                      mobileSurvey={state.mobileSurvey}
                      setMobileSurvey={state.setMobileSurvey}
                      editMeta={state.editMeta}
                      onUpdateEditMeta={state.updateEditMeta}
                      isCapturingGps={state.isCapturingGps}
                      gpsError={state.gpsError}
                      onCaptureGps={state.handleCaptureGps}
                      onClearGps={state.handleClearGps}
                      liveEvaluation={state.liveEvaluation}
                      duplicateNationalIdMatch={state.duplicateNationalIdMatch}
                      completeness={state.liveCompleteness}
                      onJumpToStep={handleStepOrFieldJump}
                      focusFieldRequest={lastJumpTarget}
                    />
                  </div>
                </SurveyVoiceProvider>
              )}
            </div>
          </div>

          {/* الفوتر المكتبي الأصلي المتوازن على الشاشات المتوسطة والكبيرة */}
          <div className="hidden md:block shrink-0">
            <CaseStudyFooterNav
              mode={mode}
              isSuccessSubmitted={state.isSuccessSubmitted}
              currentQuestion={state.currentStep}
              totalQuestions={TOTAL_QUESTIONS}
              netFinancialGap={state.netFinancialGap}
              onPrev={() => handleStepOrFieldJump(state.currentStep - 1)}
              onNext={() => handleStepOrFieldJump(state.currentStep + 1)}
              onRequestClose={state.handleRequestClose}
              onSaveDraft={state.handleSaveDraft}
              onFinalSubmit={state.handleFinalSubmit}
            />
          </div>

          {/* فوتر الموبايل الثابت المريح للإبهام على الشاشات الصغيرة فقط */}
          <div className="md:hidden shrink-0">
            <StudyStepFooter
              mode={mode}
              isSuccessSubmitted={state.isSuccessSubmitted}
              currentStep={state.currentStep}
              totalSteps={TOTAL_QUESTIONS}
              isStepOptional={isStepOptional}
              isStepReady={isStepReady}
              onPrev={() => handleStepOrFieldJump(state.currentStep - 1)}
              onNext={() => handleStepOrFieldJump(state.currentStep + 1)}
              onSkip={() => handleStepOrFieldJump(state.currentStep + 1)}
              onBlockedAttempt={() => {
                if (state.duplicateNationalIdMatch) {
                  state.showToast(
                    `الرقم القومي مسجل بالفعل للحالة «${state.duplicateNationalIdMatch.caseName}» (${state.duplicateNationalIdMatch.code})`
                  );
                  return;
                }
                if (state.currentStepValidation.message) {
                  state.showToast(state.currentStepValidation.message);
                }
              }}
              onFinalSubmit={state.handleFinalSubmit}
            />
          </div>

          <CaseStudyIncompleteModal
            isOpen={state.showIncompleteSubmitModal}
            completeness={state.liveCompleteness}
            onJumpToField={(step, fieldId) => {
              state.setShowIncompleteSubmitModal(false);
              handleStepOrFieldJump(step, fieldId);
            }}
            onSaveAsDraft={() => {
              state.setShowIncompleteSubmitModal(false);
              state.handleSaveDraft();
            }}
            onSubmitWithMissing={() => state.executeSurveySubmit(true)}
            onCancel={() => state.setShowIncompleteSubmitModal(false)}
          />

          <CaseStudyCloseConfirmModal
            showCloseConfirm={state.showCloseConfirm}
            isSuccessSubmitted={state.isSuccessSubmitted}
            currentQuestion={state.currentStep}
            totalQuestions={TOTAL_QUESTIONS}
            onConfirmSaveAndClose={state.handleConfirmSaveAndClose}
            onContinueEditing={() => state.setShowCloseConfirm(false)}
            onDiscardDraftAndClose={state.handleDiscardDraftAndClose}
          />
        </div>
      </div>
    </ModalPortal>
  );
}
