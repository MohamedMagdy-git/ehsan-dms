'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { AttachmentItem, IWindow, SpeechRecognitionInstance } from '../types';
import { requestVoiceExtraction } from '../utils/voice-ai-extract';
import { useVoiceDictation } from './use-voice-dictation';
import type { SurveyVoiceContextValue } from './survey-voice-context';

export interface UseCaseStudyVoiceOptions {
  setUploadedDocs: React.Dispatch<React.SetStateAction<AttachmentItem[]>>;
  showToast: (message: string) => void;
  audioPlayerRef: React.RefObject<HTMLAudioElement | null>;
  caseSummary?: string;
  onApplyExtractedData?: (extractedData: Record<string, unknown>) => void;
}

export function useCaseStudyVoice({
  setUploadedDocs,
  showToast,
  audioPlayerRef,
  caseSummary = '',
  onApplyExtractedData,
}: UseCaseStudyVoiceOptions) {
  const [isFullAudioRecording, setIsFullAudioRecording] = useState(false);
  const [fullAudioDuration, setFullAudioDuration] = useState(0);
  const [fullAudioBlob, setFullAudioBlob] = useState<Blob | null>(null);
  const [fullAudioUrl, setFullAudioUrl] = useState<string | null>(null);
  const [isExtractingWithAI, setIsExtractingWithAI] = useState(false);
  const [isVoiceExtractionSuccess, setIsVoiceExtractionSuccess] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [voiceSessionTranscript, setVoiceSessionTranscript] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sessionRecognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const {
    isSpeechSupported, isListening, activeVoiceField, interimTranscript,
    toggleVoiceDictation, stopVoiceDictation, undoVoiceDictation, canUndoField,
  } = useVoiceDictation(showToast);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startFullAudioRecording = async () => {
    if (isFullAudioRecording) return;
    stopVoiceDictation();
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        showToast('المتصفح لا يدعم تسجيل الصوت عبر الميكروفون المباشر');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeCandidate =
        typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function'
          ? ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((m) => MediaRecorder.isTypeSupported(m))
          : undefined;
      const recorder = new MediaRecorder(stream, mimeCandidate ? { mimeType: mimeCandidate } : undefined);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data?.size > 0) audioChunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setFullAudioBlob(audioBlob);
        if (fullAudioUrl?.startsWith('blob:')) URL.revokeObjectURL(fullAudioUrl);
        setFullAudioUrl(URL.createObjectURL(audioBlob));

        try {
          const reader = new FileReader();
          reader.onloadend = () => {
            if (typeof reader.result === 'string') setFullAudioUrl(reader.result);
          };
          reader.readAsDataURL(audioBlob);
        } catch {
          // keep object URL fallback
        }

        const audioSizeMb = ((audioBlob.size || 240000) / (1024 * 1024)).toFixed(2);
        setUploadedDocs((prev) => [
          {
            id: 'doc-voice-memo',
            category: 'voiceRecording',
            title: 'ملاحظات الباحث الصوتية عن الزيارة',
            fileName: 'ملاحظة صوتية للمعاينة',
            fileSize: `${audioSizeMb} MB`,
            progress: 100,
            status: 'completed',
            customDescription: 'تم حفظ التسجيل الصوتي وجاهز للمراجعة',
          },
          ...prev.filter((item) => item.category !== 'voiceRecording' && item.id !== 'doc-voice-memo'),
        ]);
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      };

      recorder.start(250);
      setIsFullAudioRecording(true);
      setFullAudioDuration(0);
      setIsVoiceExtractionSuccess(false);
      setVoiceSessionTranscript('');

      const win = typeof window !== 'undefined' ? (window as IWindow) : null;
      const SpeechClass = win?.SpeechRecognition || win?.webkitSpeechRecognition;
      if (SpeechClass) {
        try {
          const rec = new SpeechClass();
          rec.lang = 'ar-EG';
          rec.continuous = true;
          rec.interimResults = true;
          rec.onresult = (event) => {
            let text = '';
            for (let i = 0; i < event.results.length; i++) text += `${event.results[i][0].transcript} `;
            if (text.trim()) setVoiceSessionTranscript(text.trim());
          };
          rec.start();
          sessionRecognitionRef.current = rec;
        } catch {
          // ignore
        }
      }

      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = setInterval(() => setFullAudioDuration((prev) => prev + 1), 1000);
      showToast('بدأ التسجيل الصوتي للملاحظات الميدانية');
    } catch {
      showToast('يرجى السماح بالوصول إلى الميكروفون لبدء التسجيل الصوتي');
    }
  };

  const stopFullAudioRecording = () => {
    if (!isFullAudioRecording && !mediaRecorderRef.current) return;
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch {
      // ignore
    }
    try {
      sessionRecognitionRef.current?.stop();
    } catch {
      // ignore
    }
    sessionRecognitionRef.current = null;
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    timerIntervalRef.current = null;
    setIsFullAudioRecording(false);
    showToast('تم حفظ التسجيل الصوتي بنجاح');
  };

  const deleteFullAudioRecording = () => {
    audioPlayerRef.current?.pause();
    setIsPlayingAudio(false);
    if (fullAudioUrl?.startsWith('blob:')) URL.revokeObjectURL(fullAudioUrl);
    setFullAudioBlob(null);
    setFullAudioUrl(null);
    setFullAudioDuration(0);
    setUploadedDocs((prev) => prev.filter((item) => item.category !== 'voiceRecording' && item.id !== 'doc-voice-memo'));
    showToast('تم حذف التسجيل الصوتي، يمكنك التسجيل من جديد في أي وقت');
  };

  const togglePlayRecordedAudio = () => {
    if (!audioPlayerRef.current || !fullAudioUrl) return;
    if (isPlayingAudio) {
      audioPlayerRef.current.pause();
      setIsPlayingAudio(false);
    } else {
      audioPlayerRef.current.play().then(() => setIsPlayingAudio(true)).catch(() => setIsPlayingAudio(false));
    }
  };

  const handleAIVoiceExtraction = async () => {
    if (!fullAudioBlob && !caseSummary && !voiceSessionTranscript) {
      showToast('يرجى تسجيل مقطع صوتي أولاً لتفريغه وتعبئة الاستمارة');
      return;
    }
    setIsExtractingWithAI(true);
    try {
      const data = await requestVoiceExtraction({ audioBlob: fullAudioBlob, transcribedText: voiceSessionTranscript || caseSummary });
      if (data && onApplyExtractedData) onApplyExtractedData(data);
      setIsVoiceExtractionSuccess(true);
      showToast('تم تفريغ الملاحظة الصوتية وتعبئة بيانات الاستمارة بنجاح');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'تعذر استخراج البيانات من التسجيل الصوتي');
    } finally {
      setIsExtractingWithAI(false);
    }
  };

  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      try {
        sessionRecognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const voiceContextValue = useMemo<SurveyVoiceContextValue>(
    () => ({
      isSpeechSupported, isListening, activeVoiceField, interimTranscript,
      toggleVoiceDictation, undoVoiceDictation, canUndoField,
    }),
    [isSpeechSupported, isListening, activeVoiceField, interimTranscript, toggleVoiceDictation, undoVoiceDictation, canUndoField]
  );

  return {
    isFullAudioRecording, fullAudioDuration, setFullAudioDuration,
    fullAudioUrl, setFullAudioUrl, isExtractingWithAI, isVoiceExtractionSuccess,
    isPlayingAudio, setIsPlayingAudio, stopVoiceDictation, voiceContextValue,
    formatDuration, startFullAudioRecording, stopFullAudioRecording,
    deleteFullAudioRecording, togglePlayRecordedAudio, handleAIVoiceExtraction,
  };
}
