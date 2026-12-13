'use client';

import React from 'react';
import { VoiceDictationCard } from '../voice-dictation-card';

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
  showVoiceCard?: boolean;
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
  rows = 4,
  showVoiceCard = true,
}: VoiceDictationFieldProps) {
  return (
    <div className="space-y-2.5">
      <label
        htmlFor={fieldId || fieldKey}
        className="block text-xs font-bold text-slate-700"
      >
        {label}{' '}
        {required && <span className="text-[#005756]">*</span>}
        {optionalTag && (
          <span className="text-slate-400 font-normal">(اختياري)</span>
        )}
      </label>

      {multiline ? (
        <textarea
          id={fieldId || fieldKey}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="min-h-[140px] w-full rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-[#005756] focus:ring-2 focus:ring-[#005756]/15 leading-relaxed transition-colors"
        />
      ) : (
        <input
          id={fieldId || fieldKey}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full h-11 px-4 rounded-2xl border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-[#005756] focus:ring-2 focus:ring-[#005756]/15 transition-colors"
        />
      )}

      {showVoiceCard && (
        <VoiceDictationCard value={value} onChange={onChange} />
      )}
    </div>
  );
}
