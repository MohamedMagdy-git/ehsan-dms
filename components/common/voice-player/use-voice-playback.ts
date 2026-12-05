'use client';

import { useState, useEffect, useMemo } from 'react';
import type React from 'react';
import {
  COMPACT_WAVEFORM_BAR_COUNT,
  PLAYBACK_RATES,
  type PlaybackRate,
  WAVEFORM_BAR_COUNT,
  createFallbackWavUrl,
  formatResearcherDisplayName,
  generateWaveformBars,
} from './audio-waveform-utils';

interface UseVoicePlaybackParams {
  audioRef: React.RefObject<HTMLAudioElement | null>;
  audioUrl?: string | null;
  durationSeconds?: number;
  researcherName?: string;
  transcriptHint?: string;
  isCompactMode: boolean;
}

export function useVoicePlayback({
  audioRef,
  audioUrl,
  durationSeconds = 16,
  researcherName,
  transcriptHint,
  isCompactMode,
}: UseVoicePlaybackParams) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [loadedDuration, setLoadedDuration] = useState<number | null>(null);
  const [playbackRate, setPlaybackRate] = useState<PlaybackRate>(1);

  const totalDuration = Math.max(1, loadedDuration || durationSeconds || 16);
  const progressRatio = Math.max(0, Math.min(1, currentTime / totalDuration));

  const isRealRecording = Boolean(
    audioUrl && (audioUrl.startsWith('blob:') || audioUrl.startsWith('data:audio'))
  );

  const fallbackWavUrl = useMemo(() => {
    if (typeof window === 'undefined' || isRealRecording) return null;
    return createFallbackWavUrl(durationSeconds || 16);
  }, [isRealRecording, durationSeconds]);

  useEffect(() => {
    return () => {
      if (fallbackWavUrl) {
        URL.revokeObjectURL(fallbackWavUrl);
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [fallbackWavUrl]);

  const effectiveSrc = isRealRecording ? audioUrl! : fallbackWavUrl || undefined;

  const formattedResearcher = useMemo(
    () => formatResearcherDisplayName(researcherName),
    [researcherName]
  );

  const waveformBars = useMemo(
    () =>
      generateWaveformBars(
        `${formattedResearcher || 'researcher'}-${durationSeconds}-${transcriptHint?.slice(0, 24) || ''}`,
        isCompactMode ? COMPACT_WAVEFORM_BAR_COUNT : WAVEFORM_BAR_COUNT
      ),
    [formattedResearcher, durationSeconds, transcriptHint, isCompactMode]
  );

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      if (!isRealRecording && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }

    audio.playbackRate = playbackRate;
    audio
      .play()
      .then(() => {
        setIsPlaying(true);
        if (
          !isRealRecording &&
          transcriptHint &&
          typeof window !== 'undefined' &&
          'speechSynthesis' in window
        ) {
          try {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(transcriptHint);
            utterance.lang = 'ar-EG';
            utterance.rate = playbackRate;
            window.speechSynthesis.speak(utterance);
          } catch {
            // ignore speech synthesis errors
          }
        }
      })
      .catch((err) => {
        console.error('Audio play error:', err);
      });
  };

  const handleCyclePlaybackRate = () => {
    const currentIndex = PLAYBACK_RATES.indexOf(playbackRate);
    const nextRate = PLAYBACK_RATES[(currentIndex + 1) % PLAYBACK_RATES.length];
    setPlaybackRate(nextRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    }
  };

  const seekToRatio = (ratio: number) => {
    const clampedRatio = Math.max(0, Math.min(1, ratio));
    const newTime = clampedRatio * totalDuration;
    setCurrentTime(newTime);
    if (audioRef.current && Number.isFinite(newTime)) {
      audioRef.current.currentTime = newTime;
    }
  };

  const handleWaveformKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      seekToRatio((currentTime + 2) / totalDuration);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      seekToRatio((currentTime - 2) / totalDuration);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      togglePlay();
    }
  };

  const handleLoadedMetadata = (duration: number, element: HTMLAudioElement) => {
    if (Number.isFinite(duration) && duration > 0) {
      setLoadedDuration(Math.round(duration));
    }
    element.playbackRate = playbackRate;
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
    if (!isRealRecording && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  return {
    isPlaying,
    currentTime,
    setCurrentTime,
    playbackRate,
    totalDuration,
    progressRatio,
    effectiveSrc,
    formattedResearcher,
    waveformBars,
    togglePlay,
    handleCyclePlaybackRate,
    seekToRatio,
    handleWaveformKeyDown,
    handleLoadedMetadata,
    handleEnded,
  };
}
