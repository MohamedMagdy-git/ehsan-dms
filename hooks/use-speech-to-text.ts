'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => BrowserSpeechRecognition;
  webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
};

export interface UseSpeechToTextOptions {
  lang?: string;
  onTranscript: (finalText: string) => void;
  onError?: (message: string) => void;
}

function getSpeechConstructor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as SpeechWindow;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function mapSpeechErrorToArabic(code?: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'تم رفض إذن الميكروفون. يرجى السماح بالوصول للميكروفون من إعدادات المتصفح.';
    case 'audio-capture':
      return 'تعذر الوصول إلى ميكروفون الجهاز. تأكد من توصيل الميكروفون.';
    case 'no-speech':
      return 'لم يتم التقاط صوت واضح، اضغط مرة أخرى وتحدث بالقرب من الميكروفون.';
    case 'network':
      return 'تعذر الاتصال بخدمة التحويل الصوتي، يرجى التحقق من اتصال الإنترنت.';
    case 'aborted':
      return '';
    default:
      return 'تعذر إتمام الإملاء الصوتي حالياً، يمكنك الكتابة مباشرة.';
  }
}

const noopSubscribe = () => () => {};
const getSpeechSupportedSnapshot = () => Boolean(getSpeechConstructor());
const getSpeechSupportedServerSnapshot = () => false;

export function useSpeechToText({
  lang = 'ar-EG',
  onTranscript,
  onError,
}: UseSpeechToTextOptions) {
  const isSupported = useSyncExternalStore(
    noopSubscribe,
    getSpeechSupportedSnapshot,
    getSpeechSupportedServerSnapshot
  );
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore teardown errors
      }
      recognitionRef.current = null;
    };
  }, []);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors
    }
    recognitionRef.current = null;
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const startListening = useCallback(() => {
    const SpeechCtor = getSpeechConstructor();
    if (!SpeechCtor) {
      const msg = 'الإملاء الصوتي غير مدعوم في هذا المتصفح، يمكنك الكتابة مباشرة.';
      setErrorMessage(msg);
      onErrorRef.current?.(msg);
      return;
    }

    stopListening();
    setErrorMessage(null);

    try {
      const recognition = new SpeechCtor();
      recognition.lang = lang;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsListening(true);
        setInterimTranscript('');
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let finalChunk = '';
        let interimChunk = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i]?.[0]?.transcript || '';
          if (event.results[i]?.isFinal) {
            finalChunk += piece;
          } else {
            interimChunk += piece;
          }
        }

        setInterimTranscript(interimChunk.trim());
        const cleanedFinal = finalChunk.trim();
        if (cleanedFinal) {
          onTranscriptRef.current(cleanedFinal);
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        const msg = mapSpeechErrorToArabic(event?.error);
        if (msg) {
          setErrorMessage(msg);
          onErrorRef.current?.(msg);
        }
        setIsListening(false);
        setInterimTranscript('');
        recognitionRef.current = null;
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      const msg = 'تعذر تشغيل الميكروفون حالياً، يمكنك الكتابة مباشرة.';
      setErrorMessage(msg);
      onErrorRef.current?.(msg);
      setIsListening(false);
      recognitionRef.current = null;
    }
  }, [lang, stopListening]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  return {
    isSupported,
    isListening,
    interimTranscript,
    errorMessage,
    startListening,
    stopListening,
    toggleListening,
  };
}
