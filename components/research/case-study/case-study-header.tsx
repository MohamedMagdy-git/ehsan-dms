'use client';

import React from 'react';
import { Mic, Pause, Play, Square, Trash2, X } from 'lucide-react';
import type { UnifiedSurveyMode } from './types';

export interface CaseStudyHeaderProps {
  mode: UnifiedSurveyMode;
  caseCode?: string;
  caseName?: string;
  lastSavedTime: string | null;
  isSuccessSubmitted: boolean;
  isFullAudioRecording: boolean;
  fullAudioUrl: string | null;
  fullAudioDuration: number;
  isPlayingAudio: boolean;
  formatDuration: (seconds: number) => string;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onTogglePlayAudio: () => void;
  onDeleteRecording: () => void;
  onRequestClose: () => void;
}

export function CaseStudyHeader({
  mode,
  caseCode,
  caseName,
  lastSavedTime,
  isSuccessSubmitted,
  isFullAudioRecording,
  fullAudioUrl,
  fullAudioDuration,
  isPlayingAudio,
  formatDuration,
  onStartRecording,
  onStopRecording,
  onTogglePlayAudio,
  onDeleteRecording,
  onRequestClose,
}: CaseStudyHeaderProps) {
  const isEdit = mode === 'edit';
  const titleText = isEdit ? 'تعديل بيانات الحالة' : 'استمارة البحث الميداني';
  const editMetaParts = [caseName?.trim(), caseCode?.trim()].filter(Boolean);

  return (
    <div className="bg-slate-50 px-4 sm:px-5 py-3 border-b border-slate-200 shrink-0 flex flex-wrap items-center justify-between gap-2.5">
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-tight truncate">
            {titleText}
          </h3>
          {!isEdit && caseCode && (
            <span className="tabular-nums text-[11px] font-semibold text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
              {caseCode}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500">
          {isEdit ? (
            <span className="truncate">
              {editMetaParts.length > 0
                ? editMetaParts.join(' · ')
                : 'وضع التعديل الحر · الأقسام الستة'}
            </span>
          ) : (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand-primary)] shrink-0" />
              <span>الأقسام الستة · حفظ تلقائي</span>
              {lastSavedTime && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="text-[var(--brand-primary)] font-medium tabular-nums">
                    حُفظ {lastSavedTime}
                  </span>
                </>
              )}
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {!isSuccessSubmitted && (
          <>
            {!isFullAudioRecording && !fullAudioUrl && (
              <button
                type="button"
                onClick={onStartRecording}
                className="h-8 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                title="تسجيل ملاحظة صوتية للمعاينة"
              >
                <Mic size={13} className="text-[var(--brand-primary)]" />
                <span className="hidden sm:inline">ملاحظة صوتية</span>
              </button>
            )}

            {isFullAudioRecording && (
              <div className="h-8 flex items-center gap-2 bg-[var(--brand-tint)] px-2.5 rounded-lg border border-[var(--brand-primary)]/30">
                <span className="w-2 h-2 rounded-full bg-amber-600 shrink-0" />
                <span className="text-[11px] font-bold text-[var(--brand-primary)] tabular-nums">
                  {formatDuration(fullAudioDuration)}
                </span>
                <button
                  type="button"
                  onClick={onStopRecording}
                  className="px-2 py-0.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Square size={9} className="fill-white" />
                  <span>إيقاف</span>
                </button>
              </div>
            )}

            {!isFullAudioRecording && fullAudioUrl && (
              <div className="h-8 flex items-center gap-1.5 bg-white px-2 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={onTogglePlayAudio}
                  className="w-6 h-6 rounded-md bg-[var(--brand-tint)] text-[var(--brand-primary)] flex items-center justify-center cursor-pointer hover:opacity-90"
                  title={isPlayingAudio ? 'إيقاف مؤقت' : 'تشغيل التسجيل'}
                >
                  {isPlayingAudio ? <Pause size={11} /> : <Play size={11} className="mr-0.5" />}
                </button>
                <span className="text-[11px] font-bold text-slate-700 tabular-nums px-0.5">
                  {formatDuration(fullAudioDuration || 3)}
                </span>
                <button
                  type="button"
                  onClick={onDeleteRecording}
                  className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer transition-colors"
                  title="حذف التسجيل الصوتي"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            )}
          </>
        )}

        <button
          type="button"
          onClick={onRequestClose}
          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
          title="إغلاق"
          aria-label="إغلاق"
        >
          <X size={19} />
        </button>
      </div>
    </div>
  );
}
