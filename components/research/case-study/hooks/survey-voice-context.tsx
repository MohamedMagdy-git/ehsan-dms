'use client';

import React, { createContext, useContext } from 'react';

export interface SurveyVoiceContextValue {
  isSpeechSupported: boolean;
  isListening: boolean;
  activeVoiceField: string | null;
  interimTranscript: string;
  toggleVoiceDictation: (
    fieldKey: string,
    getValue: () => string,
    onChange: (nextVal: string) => void
  ) => void;
  undoVoiceDictation: (fieldKey: string) => void;
  canUndoField: (fieldKey: string) => boolean;
}

const SurveyVoiceContext = createContext<SurveyVoiceContextValue | null>(null);

export function SurveyVoiceProvider({
  value,
  children,
}: {
  value: SurveyVoiceContextValue;
  children: React.ReactNode;
}) {
  return (
    <SurveyVoiceContext.Provider value={value}>
      {children}
    </SurveyVoiceContext.Provider>
  );
}

export function useOptionalSurveyVoice(): SurveyVoiceContextValue | null {
  return useContext(SurveyVoiceContext);
}
