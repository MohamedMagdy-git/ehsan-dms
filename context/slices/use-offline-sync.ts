import { useState, useEffect, useCallback, useRef } from 'react';
import { getPendingSyncQueue, removeSyncQueueItem } from '@/services/offline-storage';
import {
  OFFLINE_STUDY_QUEUE_EVENT,
  readOfflineStudyQueue,
  removeOfflineStudyQueueItem,
} from '@/hooks/use-field-offline-tools';
import type { BeneficiaryCase, CaseStudyReport, FieldVisit } from '@/types';

export interface UseOfflineSyncParams {
  updateCase: (id: string, updates: Partial<BeneficiaryCase>) => void;
  addVisit: (visitData: Omit<FieldVisit, 'id'>) => void;
  addCase: (
    caseData: Omit<BeneficiaryCase, 'id' | 'code' | 'historicalAssistanceTotal' | 'isVisitOverdue'>
  ) => { success: boolean; error?: string; caseId?: string };
  submitCaseStudyReport?: (report: CaseStudyReport) => void;
  addAuditLog: (action: string, details: string) => void;
}

export function useOfflineSync({
  updateCase,
  addVisit,
  addCase,
  submitCaseStudyReport,
  addAuditLog,
}: UseOfflineSyncParams) {
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncSuccessMessage, setSyncSuccessMessage] = useState<string | null>(null);

  const syncActionsRef = useRef({
    updateCase,
    addVisit,
    addCase,
    submitCaseStudyReport,
    addAuditLog,
  });
  useEffect(() => {
    syncActionsRef.current = {
      updateCase,
      addVisit,
      addCase,
      submitCaseStudyReport,
      addAuditLog,
    };
  });

  const triggerSync = useCallback(async () => {
    if (typeof window === 'undefined' || !navigator.onLine || isSyncing) return;
    try {
      setIsSyncing(true);
      const {
        updateCase: doUpdateCase,
        addVisit: doAddVisit,
        addCase: doAddCase,
        submitCaseStudyReport: doSubmitCaseStudyReport,
        addAuditLog: doAddAuditLog,
      } = syncActionsRef.current;

      let syncedCount = 0;

      // 1. Sync offline case-study reports queued in localStorage (ehsan_offline_study_queue)
      const offlineStudyQueue = readOfflineStudyQueue();
      if (offlineStudyQueue.length > 0 && doSubmitCaseStudyReport) {
        for (const entry of offlineStudyQueue) {
          try {
            doSubmitCaseStudyReport(entry.report);
            removeOfflineStudyQueueItem(entry.id);
            syncedCount++;
          } catch (studyErr) {
            console.error('Failed to sync offline study report:', entry.id, studyErr);
          }
        }
      }

      // 2. Sync legacy IndexedDB offline queue
      const queue = await getPendingSyncQueue();
      if (queue && queue.length > 0) {
        for (const item of queue) {
          try {
            if (item.surveyMode === 'update_existing' && item.caseId) {
              if (item.payload.caseUpdates) {
                doUpdateCase(item.caseId, item.payload.caseUpdates);
              }
              if (item.payload.visitRecord) {
                doAddVisit(item.payload.visitRecord);
              }
            } else if (item.surveyMode === 'new_case' && item.payload.newCaseData) {
              const res = doAddCase(item.payload.newCaseData);
              if (res.success && res.caseId && item.payload.visitRecord) {
                doAddVisit({
                  ...item.payload.visitRecord,
                  caseId: res.caseId,
                });
              }
            }
            await removeSyncQueueItem(item.id);
            syncedCount++;
          } catch (itemErr) {
            console.error('Failed to sync item:', item.id, itemErr);
          }
        }
        window.dispatchEvent(new Event('ehsan_sync_queue_updated'));
      }

      if (syncedCount > 0) {
        const msg =
          syncedCount === 1
            ? 'تمت مزامنة استمارة بحث ميداني محفوظة تلقائياً فور عودة الاتصال'
            : `تمت مزامنة (${syncedCount}) استمارات بحث ميداني تلقائياً فور عودة الاتصال`;
        setSyncSuccessMessage(msg);
        doAddAuditLog(
          'مزامنة تلقائية',
          `تمت مزامنة ${syncedCount} استمارات بحث ميداني تلقائياً بعد استعادة الاتصال`
        );
        setTimeout(() => setSyncSuccessMessage(null), 6000);
      }
    } catch (err) {
      console.error('Auto sync error:', err);
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleOnline = () => {
      setTimeout(() => {
        void triggerSync();
      }, 1200);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener(OFFLINE_STUDY_QUEUE_EVENT, handleOnline);

    if (navigator.onLine) {
      setTimeout(() => {
        void triggerSync();
      }, 2000);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener(OFFLINE_STUDY_QUEUE_EVENT, handleOnline);
    };
  }, [triggerSync]);

  return {
    isSyncing,
    syncSuccessMessage,
    setSyncSuccessMessage,
    triggerSync,
  };
}
