export const WAVEFORM_BAR_COUNT = 44;
export const COMPACT_WAVEFORM_BAR_COUNT = 26;
export const PLAYBACK_RATES = [1, 1.5, 2] as const;
export type PlaybackRate = (typeof PLAYBACK_RATES)[number];

/**
 * Generates a valid playable WAV Blob URL of a given duration (in seconds)
 * so that pre-seeded cases without a live microphone blob still have a real,
 * seekable <audio> stream with accurate time and progress bar.
 */
export function createFallbackWavUrl(seconds = 15): string {
  const sampleRate = 8000;
  const numSamples = sampleRate * Math.max(3, Math.min(seconds, 60));
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const envelope = Math.sin(Math.PI * ((t % 1.8) / 1.8)) * 0.08;
    const sample =
      (Math.sin(2 * Math.PI * 220 * t) * 0.6 +
        Math.sin(2 * Math.PI * 330 * t) * 0.4) *
      envelope;
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32767, true);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Generates a deterministic, speech-like waveform bar height array (values 22..100)
 * based on a string seed so every researcher/recording has a natural, consistent
 * audio wave signature across SSR and client renders.
 */
export function generateWaveformBars(seedText: string, count = WAVEFORM_BAR_COUNT): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const bars: number[] = [];
  for (let i = 0; i < count; i++) {
    hash ^= i + 17;
    hash = Math.imul(hash, 16777619);
    const pseudo = ((hash >>> 0) % 1000) / 1000;

    const normPos = i / (count - 1);
    const edgeTaper = Math.sin(Math.PI * normPos);
    const phraseWave =
      0.55 +
      0.3 * Math.sin(normPos * Math.PI * 5) +
      0.15 * Math.cos(normPos * Math.PI * 11);

    const rawHeight = (0.28 + 0.72 * pseudo) * (0.35 + 0.65 * edgeTaper) * phraseWave;
    const clampedPct = Math.round(Math.max(22, Math.min(100, rawHeight * 115)));
    bars.push(clampedPct);
  }
  return bars;
}

export function formatResearcherDisplayName(researcherName?: string): string {
  if (!researcherName) return '';
  const trimmed = researcherName.trim();
  if (trimmed.startsWith('أ.') || trimmed.startsWith('م.') || trimmed.startsWith('د.')) {
    return trimmed;
  }
  return `أ. ${trimmed}`;
}
