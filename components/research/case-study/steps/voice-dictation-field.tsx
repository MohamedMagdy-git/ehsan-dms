'use client';

import React, { useEffect, useRef } from 'react';
import { Mic, MicOff, RotateCcw } from 'lucide-react';
import { useOptionalSurveyVoice } from '../hooks/survey-voice-context';

export interface VoiceDictationFieldProps {
  fieldKey: string;
  fieldId?: string;
  label: string;
  required?: boolean;
  optionalTag?: boolean;
  value: string;
  onChange: (nextVal: string) => void;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
}

export function VoiceDictationField({
  fieldKey,
  fieldId,
  label,
  required = false,
  optionalTag = false,
  value,
  onChange,
  placeholder,
  multiline = false,
  rows = 3,
}: VoiceDictationFieldProps) {
  const voice = useOptionalSurveyVoice();
  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const isSupported = voice?.isSpeechSupported ?? false;
  const isListeningThis =
    Boolean(voice?.isListening) && voice?.activeVoiceField === fieldKey;
  const canUndo = Boolean(voice?.canUndoField(fieldKey));
  const interimText = isListeningThis ? voice?.interimTranscript || '' : '';

  const handleToggle = () => {
    if (!voice) return;
    voice.toggleVoiceDictation(fieldKey, () => valueRef.current, onChange);
  };

  const handleUndo = () => {
    voice?.undoVoiceDictation(fieldKey);
  };

  const sharedInputClass = isListeningThis
    ? 'border-[var(--brand-primary)] bg-white ring-2 ring-[var(--brand-primary)]/15'
    : 'border-slate-200 bg-slate-50 focus:bg-white focus:border-[var(--brand-primary)]';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <label className="block text-xs font-bold text-slate-700">
          {label}{' '}
          {required && <span className="text-rose-600">*</span>}
          {optionalTag && (
            <span className="text-slate-400 font-normal">(اختياري)</span>
          )}
        </label>

        {canUndo && (
          <button
            type="button"
            onClick={handleUndo}
            className="text-[11px] font-semibold text-slate-500 hover:text-[var(--brand-primary)] inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <RotateCcw size={11} />
            <span>تراجع</span>
          </button>
        )}
      </div>

      <div className="relative">
        {multiline ? (
          <textarea
            id={fieldId || fieldKey}
            rows={rows}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={`w-full p-3 ${isSupported ? 'pl-11' : ''} text-xs font-medium border rounded-xl focus:outline-hidden leading-relaxed transition-colors ${sharedInputClass}`}
          />
        ) : (
          <input
            id={fieldId || fieldKey}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={`w-full h-10 px-3 ${isSupported ? 'pl-11' : ''} text-xs font-semibold border rounded-xl focus:outline-hidden transition-colors ${sharedInputClass}`}
          />
        )}

        {isSupported && (
          <button
            type="button"
            onClick={handleToggle}
            title={
              isListeningThis
                ? 'تثبيت وإنهاء الإملاء الصوتي'
                : 'ابدأ الإملاء الصوتي باللهجة المصرية'
            }
            aria-label={
              isListeningThis
                ? 'تثبيت وإنهاء الإملاء الصوتي'
                : 'ابدأ الإملاء الصوتي باللهجة المصرية'
            }
            className={`absolute left-2 ${
              multiline ? 'top-2.5' : 'top-1/2 -translate-y-1/2'
            } w-7 h-7 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
              isListeningThis
                ? 'bg-[var(--brand-tint)] border-[var(--brand-primary)] text-[var(--brand-primary)]'
                : 'bg-white border-slate-200 text-slate-600 hover:text-[var(--brand-primary)] hover:border-[var(--brand-primary)]/40'
            }`}
          >
            {isListeningThis ? <MicOff size={13} /> : <Mic size={13} />}
          </button>
        )}
      </div>

      {isListeningThis && (
        <div className="px-3 py-2 rounded-xl bg-[var(--brand-tint)]/70 space-y-0.5 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand-primary)] shrink-0" />
            <span className={interimText ? 'text-slate-700 font-medium leading-snug' : 'text-[var(--brand-primary)] font-medium leading-snug'}>
              {interimText || 'تفضّل.. سامعك وبكتب وراك...'}
            </span>
          </div>
          <p className="text-[10px] text-slate-500 pr-3.5">
            لما تخلّص كلام، اضغط أيقونة الميكروفون للتثبيت والإنهاء
          </p>
        </div>
      )}
    </div>
  );
}
