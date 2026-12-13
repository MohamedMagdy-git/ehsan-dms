'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { CaseStudyReport, UnifiedMobileSurveyData } from '@/types';
import type { SurveyCompletenessResult } from '@/lib/survey-completeness';
import type { SurveyStepNumber } from '@/lib/survey-constants';
import {
  validateEgyptianPhone,
  validateStudyNationalId,
  type DuplicateCaseMatch,
} from '@/components/research/case-study/utils/study-validation';

export const OFFLINE_STUDY_QUEUE_KEY = 'ehsan_offline_study_queue';
export const OFFLINE_STUDY_QUEUE_EVENT = 'ehsan_offline_study_queue_updated';

export interface QueuedOfflineStudyReport {
  id: string;
  caseId: string | null;
  caseName: string;
  queuedAt: string;
  report: CaseStudyReport;
}

export interface SubmissionReadinessResult {
  isReady: boolean;
  missingCount: number;
  missingItems: string[];
  blockingStep?: SurveyStepNumber;
  blockingMessage?: string;
}

function canUseLocalStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function readOfflineStudyQueue(): QueuedOfflineStudyReport[] {
  if (!canUseLocalStorage()) return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_STUDY_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedOfflineStudyReport[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineStudyReport(
  report: CaseStudyReport,
  caseId: string | null
): QueuedOfflineStudyReport | null {
  if (!canUseLocalStorage()) return null;
  try {
    const current = readOfflineStudyQueue();
    const entry: QueuedOfflineStudyReport = {
      id: `off-study-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      caseId,
      caseName: report.caseName,
      queuedAt: new Date().toISOString(),
      report,
    };
    const next = [...current, entry];
    window.localStorage.setItem(OFFLINE_STUDY_QUEUE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(OFFLINE_STUDY_QUEUE_EVENT));
    return entry;
  } catch {
    return null;
  }
}

export function removeOfflineStudyQueueItem(itemId: string): void {
  if (!canUseLocalStorage()) return;
  try {
    const current = readOfflineStudyQueue();
    const next = current.filter((item) => item.id !== itemId);
    if (next.length === 0) {
      window.localStorage.removeItem(OFFLINE_STUDY_QUEUE_KEY);
    } else {
      window.localStorage.setItem(OFFLINE_STUDY_QUEUE_KEY, JSON.stringify(next));
    }
    window.dispatchEvent(new Event(OFFLINE_STUDY_QUEUE_EVENT));
  } catch {
    // Ignore storage cleanup errors
  }
}

export function checkSubmissionReadiness(params: {
  mobileSurvey: UnifiedMobileSurveyData;
  liveCompleteness: SurveyCompletenessResult;
  duplicateNationalIdMatch: DuplicateCaseMatch | null;
}): SubmissionReadinessResult {
  const { mobileSurvey, liveCompleteness, duplicateNationalIdMatch } = params;

  const rawPhone = mobileSurvey.section2.phone.trim();
  if (rawPhone) {
    const phoneCheck = validateEgyptianPhone(rawPhone);
    if (!phoneCheck.isValid) {
      return {
        isReady: false,
        missingCount: liveCompleteness.missingCount + 1,
        missingItems: [phoneCheck.errorMessage || 'رقم التليفون المحمول غير صحيح'],
        blockingStep: 2,
        blockingMessage: phoneCheck.errorMessage,
      };
    }
  }

  const rawNid = mobileSurvey.section2.nationalId.trim();
  if (rawNid) {
    const nidCheck = validateStudyNationalId(rawNid);
    if (!nidCheck.isValid) {
      return {
        isReady: false,
        missingCount: liveCompleteness.missingCount + 1,
        missingItems: [nidCheck.errorMessage || 'الرقم القومي غير صحيح'],
        blockingStep: 2,
        blockingMessage: nidCheck.errorMessage,
      };
    }
  }

  if (duplicateNationalIdMatch) {
    const msg = `الرقم القومي مسجل بالفعل للحالة «${duplicateNationalIdMatch.caseName}» (${duplicateNationalIdMatch.code}) — يرجى المراجعة قبل الإرسال`;
    return {
      isReady: false,
      missingCount: liveCompleteness.missingCount + 1,
      missingItems: [msg],
      blockingStep: 2,
      blockingMessage: msg,
    };
  }

  return {
    isReady: liveCompleteness.missingCount === 0,
    missingCount: liveCompleteness.missingCount,
    missingItems: liveCompleteness.missingItems,
  };
}

function mapGeolocationErrorToArabic(err: GeolocationPositionError): string {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return 'تم رفض إذن الموقع الجغرافي. يرجى السماح بتحديد الموقع من إعدادات المتصفح.';
    case err.POSITION_UNAVAILABLE:
      return 'إشارة الموقع الجغرافي ضعيفة حالياً. حاول الاقتراب من نافذة أو مكان مفتوح وأعد المحاولة.';
    case err.TIMEOUT:
      return 'انتهى وقت انتظار إشارة GPS. يرجى المحاولة مرة أخرى.';
    default:
      return 'تعذر تحديد الموقع الجغرافي حالياً، يرجى المحاولة لاحقاً.';
  }
}

function subscribeOnlineStatus(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

function getOnlineSnapshot(): boolean {
  return typeof navigator !== 'undefined' ? navigator.onLine : true;
}

function subscribeQueueCount(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(OFFLINE_STUDY_QUEUE_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(OFFLINE_STUDY_QUEUE_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

function getQueueCountSnapshot(): number {
  return readOfflineStudyQueue().length;
}

export interface UseFieldOfflineToolsOptions {
  setMobileSurvey: React.Dispatch<React.SetStateAction<UnifiedMobileSurveyData>>;
  showToast: (message: string) => void;
  onSyncReport?: (report: CaseStudyReport) => void;
}

export function useFieldOfflineTools({
  setMobileSurvey,
  showToast,
  onSyncReport,
}: UseFieldOfflineToolsOptions) {
  const [isCapturingGps, setIsCapturingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const isOnline = useSyncExternalStore(subscribeOnlineStatus, getOnlineSnapshot, () => true);
  const queuedCount = useSyncExternalStore(subscribeQueueCount, getQueueCountSnapshot, () => 0);

  const onSyncReportRef = useRef(onSyncReport);
  useEffect(() => {
    onSyncReportRef.current = onSyncReport;
  }, [onSyncReport]);

  const syncOfflineQueue = useCallback(() => {
    if (typeof window === 'undefined' || !navigator.onLine || !onSyncReportRef.current) {
      return 0;
    }
    const items = readOfflineStudyQueue();
    if (items.length === 0) return 0;

    let synced = 0;
    for (const item of items) {
      try {
        onSyncReportRef.current(item.report);
        removeOfflineStudyQueueItem(item.id);
        synced += 1;
      } catch {
        // Keep failed item for next retry
      }
    }
    if (synced > 0) {
      showToast(
        synced === 1
          ? 'تم إرسال الاستمارة المحفوظة تلقائياً فور عودة الاتصال'
          : `تم إرسال (${synced}) استمارات محفوظة تلقائياً فور عودة الاتصال`
      );
    }
    return synced;
  }, [showToast]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => {
      syncOfflineQueue();
    };
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [syncOfflineQueue]);

  const handleCaptureGps = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      const msg = 'تحديد الموقع الجغرافي غير مدعوم في هذا المتصفح.';
      setGpsError(msg);
      showToast(msg);
      return;
    }
    setGpsError(null);
    setIsCapturingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const capturedAt = new Date().toISOString();
        setMobileSurvey((prev) => ({
          ...prev,
          section5: {
            ...prev.section5,
            gpsLocation: {
              lat: Number(pos.coords.latitude.toFixed(6)),
              lng: Number(pos.coords.longitude.toFixed(6)),
              accuracy: Math.round(pos.coords.accuracy || 0),
              capturedAt,
            },
          },
        }));
        setIsCapturingGps(false);
        setGpsError(null);
        showToast('تم تحديد موقع المنزل الجغرافي بنجاح');
      },
      (err) => {
        const msg = mapGeolocationErrorToArabic(err);
        setIsCapturingGps(false);
        setGpsError(msg);
        showToast(msg);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    );
  }, [setMobileSurvey, showToast]);

  const handleClearGps = useCallback(() => {
    setGpsError(null);
    setMobileSurvey((prev) => ({
      ...prev,
      section5: { ...prev.section5, gpsLocation: null },
    }));
  }, [setMobileSurvey]);

  const queueOfflineReport = useCallback(
    (report: CaseStudyReport, caseId: string | null) =>
      enqueueOfflineStudyReport(report, caseId),
    []
  );

  return {
    isOnline,
    queuedCount,
    isCapturingGps,
    gpsError,
    handleCaptureGps,
    handleClearGps,
    queueOfflineReport,
    syncOfflineQueue,
  };
}
