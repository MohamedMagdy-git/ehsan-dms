'use client';

import React, { useEffect } from 'react';
import type { MonthlyAllocation } from '@/types';
import { STORAGE_KEYS } from './app-context.helpers';

interface UseDeliveryCrossTabSyncParams {
  setAllocations: React.Dispatch<React.SetStateAction<Record<string, MonthlyAllocation>>>;
  setDeliveredCustodyIds: React.Dispatch<React.SetStateAction<string[]>>;
  setDeliveredDates: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}

/**
 * Keeps delivery confirmations and approved monthly allocations synchronized live
 * when Admin (/) and Researcher (/researcher) portals are open in separate tabs.
 */
export function useDeliveryCrossTabSync({
  setAllocations,
  setDeliveredCustodyIds,
  setDeliveredDates,
}: UseDeliveryCrossTabSyncParams) {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorage = (event: StorageEvent) => {
      if (!event.key || event.newValue === null) return;

      try {
        if (event.key === STORAGE_KEYS.DELIVERED_CUSTODY) {
          const parsed = JSON.parse(event.newValue);
          if (Array.isArray(parsed)) {
            setDeliveredCustodyIds(
              parsed.filter((item): item is string => typeof item === 'string')
            );
          }
          return;
        }

        if (event.key === STORAGE_KEYS.DELIVERY_DATES) {
          const parsed = JSON.parse(event.newValue);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            setDeliveredDates(parsed as Record<string, string>);
          }
          return;
        }

        if (event.key === STORAGE_KEYS.ALLOCATIONS) {
          const parsed = JSON.parse(event.newValue);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            setAllocations(parsed as Record<string, MonthlyAllocation>);
          }
        }
      } catch {
        // Ignore malformed external storage payloads
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [setAllocations, setDeliveredCustodyIds, setDeliveredDates]);
}
