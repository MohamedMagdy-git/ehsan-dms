import { useState, useEffect, useCallback, useRef } from 'react';
import { getPendingSyncQueue, removeSyncQueueItem } from '@/services/offline-storage';
import { BeneficiaryCase, FieldVisit } from '@/types';

export interface UseOfflineSyncParams {
  updateCase: (id: string, updates: Partial<BeneficiaryCase>) => void;
  addVisit: (visitData: Omit<FieldVisit, 'id'>) => void;
  addCase: (
    caseData: Omit<BeneficiaryCase, 'id' | 'code' | 'historicalAssistanceTotal' | 'isVisitOverdue'>
  ) => { success: boolean; error?: string; caseId?: string };
  addAuditLog: (action: string, details: string) => void;
}

export function useOfflineSync({
  updateCase,
  addVisit,
  addCase,
  addAuditLog,
}: UseOfflineSyncParams) {
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncSuccessMessage, setSyncSuccessMessage] = useState<string | null>(null);

  const syncActionsRef = useRef({ updateCase, addVisit, addCase, addAuditLog });
  useEffect(() => {
    syncActionsRef.current = { updateCase, addVisit, addCase, addAuditLog };
  });

  const triggerSync = useCallback(async () => {
    if (typeof window === 'undefined' || !navigator.onLine || isSyncing) return;
    try {
      setIsSyncing(true);
      const queue = await getPendingSyncQueue();
      if (!queue || queue.length === 0) {
        setIsSyncing(false);
        return;
      }

      const {
        updateCase: doUpdateCase,
        addVisit: doAddVisit,
        addCase: doAddCase,
        addAuditLog: doAddAuditLog,
      } = syncActionsRef.current;

      let syncedCount = 0;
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

      if (syncedCount > 0) {
        const msg = `تمت مزامنة (${syncedCount}) استمارات بحث ميداني تلقائياً وتحديث النظام`;
        setSyncSuccessMessage(msg);
        doAddAuditLog('مزامنة تلقائية PWA', `تمت مزامنة ${syncedCount} استمارات بحث ميداني تلقائياً بعد استعادة الاتصال`);
        setTimeout(() => setSyncSuccessMessage(null), 6000);
      }
    } catch (err) {
      console.error('Auto sync error:', err);
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing]);

  // Listen to window online event to trigger background sync automatically
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleOnline = () => {
      setTimeout(() => {
        triggerSync();
      }, 1500);
    };

    window.addEventListener('online', handleOnline);

    // Initial check on mount
    if (navigator.onLine) {
      setTimeout(() => {
        triggerSync();
      }, 2500);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [triggerSync]);

  return {
    isSyncing,
    syncSuccessMessage,
    setSyncSuccessMessage,
    triggerSync,
  };
}
