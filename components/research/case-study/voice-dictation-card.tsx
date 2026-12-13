'use client';

import React, { useCallback, useEffect, useRef } from 'react';
import { Mic, Square } from 'lucide-react';
import { useSpeechToText } from '@/hooks/use-speech-to-text';

export interface VoiceDictationCardProps {
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  onError?: (message: string) => void;
}

export function VoiceDictationCard({
  value,
  onChange,
  disabled = false,
  onError,
}: VoiceDictationCardProps) {
  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const handleTranscript = useCallback(
    (finalChunk: string) => {
      const prev = valueRef.current.trim();
      const nextValue = prev ? `${prev} ${finalChunk}` : finalChunk;
      onChange(nextValue);
    },
    [onChange]
  );

  const {
    isSupported,
    isListening,
    interimTranscript,
    errorMessage,
    toggleListening,
  } = useSpeechToText({
    lang: 'ar-EG',
    onTranscript: handleTranscript,
    onError,
  });

  return (
    <div className="space-y-1.5" dir="rtl">
      <button
        type="button"
        disabled={disabled}
        onClick={toggleListening}
        aria-pressed={isListening}
        aria-label={isListening ? 'إيقاف الإملاء الصوتي' : 'تحدث بدلاً من الكتابة'}
        className="w-full text-right rounded-2xl bg-[#005756]/[0.06] border border-[#005756]/15 p-3.5 flex items-center gap-3.5 transition-colors hover:bg-[#005756]/[0.09] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
      >
        <span className="relative w-11 h-11 rounded-full bg-[#005756] text-white flex items-center justify-center shrink-0">
          {isListening && (
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-[#005756]/35 animate-ping motion-reduce:animate-none"
            />
          )}
          <span className="relative z-10 flex items-center justify-center">
            {isListening ? <Square size={16} className="fill-white" /> : <Mic size={20} />}
          </span>
        </span>

        <span className="min-w-0 flex-1 space-y-0.5">
          <span className="block text-sm font-bold text-slate-800 leading-snug">
            تحدث بدلاً من الكتابة
          </span>
          <span
            className={`block text-xs leading-snug ${
              isListening ? 'text-[#005756] font-semibold' : 'text-slate-500'
            }`}
          >
            {isListening
              ? 'جاري الاستماع... اضغط للإيقاف'
              : !isSupported
                ? 'اضغط للتحقق من دعم الإملاء الصوتي أو اكتب مباشرة'
                : 'اضغط على الميكروفون وتكلّم'}
          </span>
          {isListening && interimTranscript && (
            <span className="block text-xs text-slate-600 truncate pt-0.5">
              {interimTranscript}
            </span>
          )}
        </span>
      </button>

      {errorMessage && (
        <p role="status" className="text-xs text-slate-500 px-1 leading-relaxed">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
