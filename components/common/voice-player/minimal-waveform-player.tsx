'use client';

import React from 'react';
import { Play, Pause } from 'lucide-react';
import { formatAudioTime, type PlaybackRate } from './audio-waveform-utils';

interface MinimalWaveformPlayerProps {
  isPlaying: boolean;
  currentTime: number;
  totalDuration: number;
  progressRatio: number;
  playbackRate: PlaybackRate;
  hideSpeed?: boolean;
  formattedResearcher?: string;
  waveformBars: number[];
  onTogglePlay: () => void;
  onCyclePlaybackRate: () => void;
  onSeekToRatio: (ratio: number) => void;
  onWaveformKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => void;
  className?: string;
}

export function MinimalWaveformPlayer({
  isPlaying,
  currentTime,
  totalDuration,
  progressRatio,
  playbackRate,
  hideSpeed = false,
  formattedResearcher,
  waveformBars,
  onTogglePlay,
  onCyclePlaybackRate,
  onSeekToRatio,
  onWaveformKeyDown,
  className = '',
}: MinimalWaveformPlayerProps) {
  const hasStarted = isPlaying || currentTime > 0;
  const activeBarIndex = hasStarted
    ? Math.min(waveformBars.length - 1, Math.floor(progressRatio * waveformBars.length))
    : -1;

  return (
    <div
      className={`w-full min-w-0 flex items-center gap-3 py-0.5 select-none ${className}`}
      dir="rtl"
    >
      <button
        type="button"
        onClick={onTogglePlay}
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
          isPlaying
            ? 'bg-[var(--brand-primary)] text-white'
            : 'bg-[#005756]/[0.08] hover:bg-[#005756]/15 text-[var(--brand-primary)]'
        }`}
        title={
          formattedResearcher
            ? `${isPlaying ? 'إيقاف مؤقت' : 'تشغيل التسجيل الصوتي'} · ${formattedResearcher}`
            : isPlaying
              ? 'إيقاف مؤقت'
              : 'تشغيل التسجيل الصوتي'
        }
        aria-label={isPlaying ? 'إيقاف مؤقت للتسجيل الصوتي' : 'تشغيل التسجيل الصوتي'}
      >
        {isPlaying ? <Pause size={14} /> : <Play size={14} className="mr-0.5" />}
      </button>

      <div
        role="slider"
        tabIndex={0}
        aria-label="موجات تقدم التسجيل الصوتي"
        aria-valuemin={0}
        aria-valuemax={Math.round(totalDuration)}
        aria-valuenow={Math.round(currentTime)}
        onKeyDown={onWaveformKeyDown}
        className="group flex-1 min-w-0 h-7 flex items-center justify-between gap-[2px] cursor-pointer focus:outline-hidden"
      >
        {waveformBars.map((heightPct, idx) => {
          const barRatio = idx / Math.max(1, waveformBars.length - 1);
          const isPlayed = hasStarted && (barRatio <= progressRatio || idx === 0);
          const isPlayhead = hasStarted && idx === activeBarIndex;

          return (
            <React.Fragment key={idx}>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => onSeekToRatio(barRatio)}
                aria-label={`الانتقال إلى الثانية ${Math.round(barRatio * totalDuration)}`}
                className="flex-1 min-w-0 shrink h-full flex items-center justify-center py-1 cursor-pointer focus:outline-hidden"
              >
                <span
                  style={{ height: `${heightPct}%` }}
                  className={`w-full max-w-[2.5px] min-w-[1.5px] rounded-full transition-colors duration-150 ${
                    isPlayed
                      ? 'bg-[var(--brand-primary)]'
                      : 'bg-slate-200 group-hover:bg-slate-300'
                  }`}
                />
              </button>
              {isPlayhead && (
                <span
                  aria-hidden="true"
                  className="w-[1.5px] h-5 bg-slate-800 rounded-full shrink-0"
                />
              )}
            </React.Fragment>
          );
        })}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span className="text-[11px] font-medium text-slate-500 tabular-nums">
          {hasStarted
            ? `${formatAudioTime(currentTime)} / ${formatAudioTime(totalDuration)}`
            : formatAudioTime(totalDuration)}
        </span>

        {!hideSpeed && (
          <button
            type="button"
            onClick={onCyclePlaybackRate}
            title="تغيير سرعة تشغيل التسجيل الصوتي"
            aria-label={`سرعة التشغيل الحالية ${playbackRate}x — اضغط للتغيير`}
            className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-semibold tabular-nums transition-colors cursor-pointer ${
              playbackRate > 1
                ? 'bg-[#005756]/12 text-[var(--brand-primary)]'
                : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
            }`}
          >
            {playbackRate}x
          </button>
        )}
      </div>
    </div>
  );
}
