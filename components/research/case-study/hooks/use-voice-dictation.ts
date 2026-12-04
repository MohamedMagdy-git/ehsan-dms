'use client';

import { useState, useEffect, useRef, useCallback, useSyncExternalStore } from 'react';
import type { IWindow, SpeechRecognitionInstance } from '../types';

export interface ActiveDictationSession {
  fieldKey: string;
  getValue: () => string;
  onChange: (nextVal: string) => void;
}

const emptySubscribe = () => () => {};
const getSpeechSupportClient = () => {
  if (typeof window === 'undefined') return false;
  const win = window as IWindow;
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
};
const getSpeechSupportServer = () => false;

function appendTranscriptSafely(existing: string, incoming: string): string {
  const cleanIncoming = incoming.trim();
  if (!cleanIncoming) return existing;
  if (!existing) return cleanIncoming;
  const needsSpace = !/\s$/.test(existing);
  return needsSpace ? `${existing} ${cleanIncoming}` : `${existing}${cleanIncoming}`;
}

export function useVoiceDictation(showToast: (message: string) => void) {
  const isSpeechSupported = useSyncExternalStore(
    emptySubscribe,
    getSpeechSupportClient,
    getSpeechSupportServer
  );
  const [isListening, setIsListening] = useState(false);
  const [activeVoiceField, setActiveVoiceField] = useState<string | null>(null);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [undoSnapshots, setUndoSnapshots] = useState<Record<string, string>>({});

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const sessionRef = useRef<ActiveDictationSession | null>(null);
  const lastUndoByFieldRef = useRef<Record<string, { value: string; restore: (v: string) => void }>>({});

  const stopVoiceDictation = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    sessionRef.current = null;
    setIsListening(false);
    setActiveVoiceField(null);
    setInterimTranscript('');
  }, []);

  const toggleVoiceDictation = useCallback(
    (fieldKey: string, getValue: () => string, onChange: (nextVal: string) => void) => {
      if (isListening && activeVoiceField === fieldKey) {
        stopVoiceDictation();
        return;
      }

      if (recognitionRef.current) {
        stopVoiceDictation();
      }

      const win = typeof window !== 'undefined' ? (window as IWindow) : null;
      const SpeechRecognitionClass = win?.SpeechRecognition || win?.webkitSpeechRecognition;

      if (!SpeechRecognitionClass) {
        showToast('الإملاء الصوتي غير مدعوم في هذا المتصفح، يمكنك استخدام لوحة المفاتيح');
        return;
      }

      const currentValue = getValue();
      lastUndoByFieldRef.current[fieldKey] = { value: currentValue, restore: onChange };
      setUndoSnapshots((prev) => ({ ...prev, [fieldKey]: currentValue }));

      sessionRef.current = { fieldKey, getValue, onChange };

      try {
        const recognition = new SpeechRecognitionClass();
        recognition.lang = 'ar-EG';
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onstart = () => {
          setIsListening(true);
          setActiveVoiceField(fieldKey);
          setInterimTranscript('');
        };

        recognition.onresult = (event) => {
          const activeSession = sessionRef.current;
          if (!activeSession || activeSession.fieldKey !== fieldKey) return;

          let finalChunk = '';
          let interimChunk = '';

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const text = event.results[i][0]?.transcript || '';
            if (event.results[i].isFinal) {
              finalChunk += `${text} `;
            } else {
              interimChunk += `${text} `;
            }
          }

          if (finalChunk.trim()) {
            const latest = activeSession.getValue();
            activeSession.onChange(appendTranscriptSafely(latest, finalChunk));
          }
          setInterimTranscript(interimChunk.trim());
        };

        recognition.onerror = () => {
          sessionRef.current = null;
          recognitionRef.current = null;
          setIsListening(false);
          setActiveVoiceField(null);
          setInterimTranscript('');
        };

        recognition.onend = () => {
          sessionRef.current = null;
          recognitionRef.current = null;
          setIsListening(false);
          setActiveVoiceField(null);
          setInterimTranscript('');
        };

        recognition.start();
        recognitionRef.current = recognition;
      } catch {
        sessionRef.current = null;
        recognitionRef.current = null;
        setIsListening(false);
        setActiveVoiceField(null);
        setInterimTranscript('');
        showToast('تعذر تشغيل الميكروفون، يرجى السماح بالوصول في الإعدادات');
      }
    },
    [isListening, activeVoiceField, stopVoiceDictation, showToast]
  );

  const undoVoiceDictation = useCallback(
    (fieldKey: string) => {
      const entry = lastUndoByFieldRef.current[fieldKey];
      if (!entry) return;
      if (isListening && activeVoiceField === fieldKey) {
        stopVoiceDictation();
      }
      entry.restore(entry.value);
      delete lastUndoByFieldRef.current[fieldKey];
      setUndoSnapshots((prev) => {
        const next = { ...prev };
        delete next[fieldKey];
        return next;
      });
    },
    [isListening, activeVoiceField, stopVoiceDictation]
  );

  const canUndoField = useCallback(
    (fieldKey: string) => Object.prototype.hasOwnProperty.call(undoSnapshots, fieldKey),
    [undoSnapshots]
  );

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return {
    isSpeechSupported,
    isListening,
    activeVoiceField,
    interimTranscript,
    toggleVoiceDictation,
    stopVoiceDictation,
    undoVoiceDictation,
    canUndoField,
  };
}
