'use client';

import React, { useRef } from 'react';
import { Play, Pause, Trash2, Mic } from 'lucide-react';
import { formatAudioTime } from './voice-player/audio-waveform-utils';
import { useVoicePlayback } from './voice-player/use-voice-playback';
import { MinimalWaveformPlayer } from './voice-player/minimal-waveform-player';

export { formatAudioTime };

interface ResearcherVoicePlayerProps {
  audioUrl?: string | null;
  durationSeconds?: number;
  researcherName?: string;
  fileName?: string;
  transcriptHint?: string;
  compact?: boolean;
  hideSpeed?: boolean;
  variant?: 'card' | 'minimal';
  onDelete?: () => void;
  onReRecord?: () => void;
  className?: string;
}

export function ResearcherVoicePlayer({
  audioUrl,
  durationSeconds = 16,
  researcherName,
  transcriptHint,
  compact = false,
  hideSpeed = false,
  variant = 'card',
  onDelete,
  onReRecord,
  className = '',
}: ResearcherVoicePlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isCompactMode = Boolean(compact || onReRecord);
  const shouldHideSpeed = Boolean(hideSpeed || compact || onReRecord);

  const playback = useVoicePlayback({
    audioRef,
    audioUrl,
    durationSeconds,
    researcherName,
    transcriptHint,
    isCompactMode,
  });

  const audioElement = (
    <audio
      ref={audioRef}
      src={playback.effectiveSrc}
      preload="metadata"
      onLoadedMetadata={(e) =>
        playback.handleLoadedMetadata(e.currentTarget.duration, e.currentTarget)
      }
      onTimeUpdate={(e) => playback.setCurrentTime(e.currentTarget.currentTime)}
      onEnded={playback.handleEnded}
      className="hidden"
    />
  );

  if (variant === 'minimal') {
    return (
      <>
        {audioElement}
        <MinimalWaveformPlayer
          isPlaying={playback.isPlaying}
          currentTime={playback.currentTime}
          totalDuration={playback.totalDuration}
          progressRatio={playback.progressRatio}
          playbackRate={playback.playbackRate}
          hideSpeed={shouldHideSpeed}
          formattedResearcher={playback.formattedResearcher}
          waveformBars={playback.waveformBars}
          onTogglePlay={playback.togglePlay}
          onCyclePlaybackRate={playback.handleCyclePlaybackRate}
          onSeekToRatio={playback.seekToRatio}
          onWaveformKeyDown={playback.handleWaveformKeyDown}
          className={className}
        />
      </>
    );
  }

  return (
    <div
      className={`w-full max-w-full min-w-0 overflow-hidden rounded-2xl p-3 border transition-colors shadow-none flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-3 gap-y-2.5 text-right ${
        playback.isPlaying
          ? 'bg-[var(--brand-tint)] border-[var(--brand-tint-border)]'
          : 'bg-slate-50/90 border-slate-200/80'
      } ${className}`}
      dir="rtl"
    >
      {audioElement}

      <div className="flex items-center gap-2.5 min-w-0 flex-initial">
        <button
          type="button"
          onClick={playback.togglePlay}
          className="w-9 h-9 rounded-full bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          title={playback.isPlaying ? 'إيقاف مؤقت' : 'تشغيل التسجيل الصوتي'}
          aria-label={playback.isPlaying ? 'إيقاف مؤقت للتسجيل الصوتي' : 'تشغيل التسجيل الصوتي'}
        >
          {playback.isPlaying ? <Pause size={15} /> : <Play size={15} className="mr-0.5" />}
        </button>

        <div
          className={`min-w-0 leading-snug ${
            isCompactMode ? 'max-w-[160px] sm:max-w-[210px]' : 'max-w-full'
          }`}
        >
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-semibold text-slate-800">
            <Mic size={12} className="text-[var(--brand-primary)] shrink-0" aria-hidden="true" />
            <span>تسجيل الباحث الصوتي</span>
            {playback.formattedResearcher && (
              <>
                <span className="text-slate-300 shrink-0" aria-hidden="true">·</span>
                <span className="text-slate-600 font-medium">{playback.formattedResearcher}</span>
              </>
            )}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
            ملخص صوتي عن وضع الأسرة
          </p>
        </div>
      </div>

      <div className="order-3 lg:order-2 w-full lg:w-auto lg:flex-1 min-w-[200px] overflow-hidden flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/80 border border-slate-200/60">
        <span className="text-[11px] text-slate-700 font-semibold shrink-0 tabular-nums">
          {formatAudioTime(playback.currentTime)}
        </span>

        <div
          role="slider"
          tabIndex={0}
          aria-label="موجات تقدم التسجيل الصوتي"
          aria-valuemin={0}
          aria-valuemax={Math.round(playback.totalDuration)}
          aria-valuenow={Math.round(playback.currentTime)}
          onKeyDown={playback.handleWaveformKeyDown}
          className="group flex-1 min-w-0 overflow-hidden h-6 flex items-center justify-between gap-px sm:gap-[2px] cursor-pointer select-none focus:outline-hidden"
        >
          {playback.waveformBars.map((heightPct, idx) => {
            const barRatio = idx / Math.max(1, playback.waveformBars.length - 1);
            const isPlayed =
              playback.currentTime > 0 && (barRatio <= playback.progressRatio || idx === 0);

            return (
              <button
                key={idx}
                type="button"
                tabIndex={-1}
                onClick={() => playback.seekToRatio(barRatio)}
                aria-label={`الانتقال إلى الثانية ${Math.round(barRatio * playback.totalDuration)}`}
                className="flex-1 min-w-0 shrink h-full flex items-center justify-center py-0.5 cursor-pointer focus:outline-hidden"
              >
                <span
                  style={{ height: `${heightPct}%` }}
                  className={`w-full max-w-[3px] min-w-[1.5px] shrink rounded-full transition-colors duration-150 ${
                    isPlayed
                      ? 'bg-[var(--brand-primary)]'
                      : 'bg-slate-300/90 group-hover:bg-slate-400/80'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <span className="text-[11px] text-slate-400 font-medium shrink-0 tabular-nums">
          {formatAudioTime(playback.totalDuration)}
        </span>
      </div>

      {(!shouldHideSpeed || onReRecord || onDelete) && (
        <div className="order-2 lg:order-3 flex items-center gap-1.5 shrink-0">
          {!shouldHideSpeed && (
            <button
              type="button"
              onClick={playback.handleCyclePlaybackRate}
              title="تغيير سرعة تشغيل التسجيل الصوتي"
              aria-label={`سرعة التشغيل الحالية ${playback.playbackRate}x — اضغط للتغيير`}
              className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold tabular-nums transition-colors cursor-pointer shrink-0 ${
                playback.playbackRate > 1
                  ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]'
                  : 'bg-white hover:bg-slate-100 text-slate-700 hover:text-[var(--brand-primary)] border-slate-200/80'
              }`}
            >
              {playback.playbackRate}x
            </button>
          )}

          {onReRecord && (
            <button
              type="button"
              onClick={onReRecord}
              className="h-7 px-2 text-[11px] rounded-lg bg-white border border-slate-200/80 text-[var(--brand-primary)] hover:bg-slate-100 font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              title="إعادة التسجيل"
            >
              <Mic size={12} className="shrink-0" />
              <span>إعادة</span>
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="h-7 px-2 text-[11px] rounded-lg bg-white border border-slate-200/80 text-rose-700 hover:bg-rose-50 font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              title="مسح التسجيل"
              aria-label="مسح التسجيل"
            >
              <Trash2 size={12} className="shrink-0" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
