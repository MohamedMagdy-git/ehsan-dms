'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AuditLog,
  BeneficiaryCase,
  CaseNote,
  CaseResearchReport,
  ChronicDiseaseConfig,
  Donation,
  FieldVisit,
  MonthlyAllocation,
  NeedReasonConfig,
  OrganizationBrandingInfo,
  ReferralSourceConfig,
  ResearcherProfile,
  ScoringRulesConfig,
} from '@/types';
import { STORAGE_KEYS } from '@/context/app-context.helpers';
import { hydrateFromLocalStorage } from '@/context/local-cache-hydrator';
import { RESEARCHER_OFFLINE_QUEUE_KEY } from '@/lib/researcher/offline-queue';
import { OFFLINE_STUDY_QUEUE_KEY } from '@/hooks/use-field-offline-tools';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import {
  fetchInitialAppDataFromSupabase,
  type SupabaseInitialAppData,
} from '@/lib/supabase/read-repository';
import { researcherToDb } from '@/lib/supabase/mappers';
import {
  buildSyncSnapshotFromAppState,
  syncAppStateDiffToSupabase,
  type SyncableAppState,
  type SyncSnapshot,
} from '@/lib/supabase/write-sync';

export interface UseAppPersistenceParams {
  isAuthenticated: boolean;
  authUserId: string;
  cases: BeneficiaryCase[];
  setCases: React.Dispatch<React.SetStateAction<BeneficiaryCase[]>>;
  donations: Donation[];
  setDonations: React.Dispatch<React.SetStateAction<Donation[]>>;
  visits: FieldVisit[];
  setVisits: React.Dispatch<React.SetStateAction<FieldVisit[]>>;
  researchReports: CaseResearchReport[];
  setResearchReports: React.Dispatch<React.SetStateAction<CaseResearchReport[]>>;
  allocations: Record<string, MonthlyAllocation>;
  setAllocations: React.Dispatch<React.SetStateAction<Record<string, MonthlyAllocation>>>;
  scoringConfig: ScoringRulesConfig;
  setScoringConfig: React.Dispatch<React.SetStateAction<ScoringRulesConfig>>;
  auditLogs: AuditLog[];
  setAuditLogs: React.Dispatch<React.SetStateAction<AuditLog[]>>;
  chronicDiseases: ChronicDiseaseConfig[];
  setChronicDiseases: React.Dispatch<React.SetStateAction<ChronicDiseaseConfig[]>>;
  needReasons: NeedReasonConfig[];
  setNeedReasons: React.Dispatch<React.SetStateAction<NeedReasonConfig[]>>;
  referralSources: ReferralSourceConfig[];
  setReferralSources: React.Dispatch<React.SetStateAction<ReferralSourceConfig[]>>;
  caseNotes: CaseNote[];
  setCaseNotes: React.Dispatch<React.SetStateAction<CaseNote[]>>;
  researcherProfiles: ResearcherProfile[];
  setResearcherProfiles: React.Dispatch<React.SetStateAction<ResearcherProfile[]>>;
  researchers: string[];
  deliveredCustodyIds: string[];
  setDeliveredCustodyIds: React.Dispatch<React.SetStateAction<string[]>>;
  deliveredDates: Record<string, string>;
  setDeliveredDates: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  organizationBranding: OrganizationBrandingInfo;
  setOrganizationBranding: React.Dispatch<React.SetStateAction<OrganizationBrandingInfo>>;
  isHydrated: boolean;
  setIsHydrated: React.Dispatch<React.SetStateAction<boolean>>;
}

export interface UseAppPersistenceResult {
  isSupabaseHydrated: boolean;
  refreshFromSupabase: () => Promise<boolean>;
  markResearcherSyncedInSnapshot: (profile: ResearcherProfile) => void;
}

const CLOUD_WRITE_DEBOUNCE_MS = 400;
const ONLINE_PULL_DELAY_MS = 1500;
const MAX_ONLINE_PULL_DEFERRALS = 6;

function usePersistKey(canPersist: () => boolean, key: string, value: unknown, label: string): void {
  useEffect(() => {
    if (!canPersist()) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn(`Failed to save ${label} to localStorage:`, e);
    }
  }, [canPersist, key, value, label]);
}

function hasPendingOfflineQueues(): boolean {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return false;
  for (const key of [RESEARCHER_OFFLINE_QUEUE_KEY, OFFLINE_STUDY_QUEUE_KEY]) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return true;
    } catch {
      // Ignore malformed queue entries
    }
  }
  return false;
}

export function useAppPersistence(params: UseAppPersistenceParams): UseAppPersistenceResult {
  const {
    isAuthenticated,
    authUserId,
    cases,
    setCases,
    donations,
    setDonations,
    visits,
    setVisits,
    researchReports,
    setResearchReports,
    allocations,
    setAllocations,
    scoringConfig,
    setScoringConfig,
    auditLogs,
    setAuditLogs,
    chronicDiseases,
    setChronicDiseases,
    needReasons,
    setNeedReasons,
    referralSources,
    setReferralSources,
    caseNotes,
    setCaseNotes,
    researcherProfiles,
    setResearcherProfiles,
    researchers,
    deliveredCustodyIds,
    setDeliveredCustodyIds,
    deliveredDates,
    setDeliveredDates,
    organizationBranding,
    setOrganizationBranding,
    isHydrated,
    setIsHydrated,
  } = params;

  const isSupabaseMode = isSupabaseConfigured();
  const [hydratedUserId, setHydratedUserId] = useState<string | null>(null);
  const hasLocalCacheRef = useRef<boolean>(false);
  const inFlightRefreshRef = useRef<Promise<boolean> | null>(null);
  const lastSyncedSnapshotRef = useRef<SyncSnapshot | null>(null);
  const inFlightCloudWriteRef = useRef<boolean>(false);
  const pendingCloudRetryRef = useRef<boolean>(false);
  const latestSyncStateRef = useRef<SyncableAppState | null>(null);
  const isSupabaseHydratedRef = useRef<boolean>(false);

  const isSupabaseHydrated = Boolean(
    isSupabaseMode && isAuthenticated && hydratedUserId === authUserId
  );

  useEffect(() => {
    isSupabaseHydratedRef.current = isSupabaseHydrated;
  }, [isSupabaseHydrated]);

  useEffect(() => {
    latestSyncStateRef.current = {
      cases,
      visits,
      researchReports,
      caseNotes,
      donations,
      allocations,
      researcherProfiles,
      chronicDiseases,
      needReasons,
      referralSources,
      scoringConfig,
      organizationBranding,
      auditLogs,
    };
  }, [
    cases,
    visits,
    researchReports,
    caseNotes,
    donations,
    allocations,
    researcherProfiles,
    chronicDiseases,
    needReasons,
    referralSources,
    scoringConfig,
    organizationBranding,
    auditLogs,
  ]);

  const applySupabaseData = useCallback(
    (data: SupabaseInitialAppData) => {
      // Capture snapshot BEFORE updating React state so fetched rows are not echoed back
      lastSyncedSnapshotRef.current = buildSyncSnapshotFromAppState(data);
      setScoringConfig(data.scoringConfig);
      setOrganizationBranding(data.organizationBranding);
      setChronicDiseases(data.chronicDiseases);
      setNeedReasons(data.needReasons);
      setReferralSources(data.referralSources);
      setCases(data.cases);
      setVisits(data.visits);
      setResearchReports(data.researchReports);
      setCaseNotes(data.caseNotes);
      setDonations(data.donations);
      setAllocations(data.allocations);
      setDeliveredCustodyIds(data.deliveredCustodyIds);
      setDeliveredDates(data.deliveredDates);
      setResearcherProfiles(data.researcherProfiles);
      setAuditLogs(data.auditLogs);
    },
    [
      setScoringConfig,
      setOrganizationBranding,
      setChronicDiseases,
      setNeedReasons,
      setReferralSources,
      setCases,
      setVisits,
      setResearchReports,
      setCaseNotes,
      setDonations,
      setAllocations,
      setDeliveredCustodyIds,
      setDeliveredDates,
      setResearcherProfiles,
      setAuditLogs,
    ]
  );

  const flushCloudWrite = useCallback(async (): Promise<void> => {
    if (!isSupabaseMode || !isAuthenticated || !isSupabaseHydratedRef.current) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    if (!lastSyncedSnapshotRef.current || !latestSyncStateRef.current) return;

    if (inFlightCloudWriteRef.current) {
      pendingCloudRetryRef.current = true;
      return;
    }

    inFlightCloudWriteRef.current = true;
    try {
      let shouldRun = true;
      while (shouldRun) {
        pendingCloudRetryRef.current = false;
        const snapshot = lastSyncedSnapshotRef.current;
        const currentState = latestSyncStateRef.current;
        if (!snapshot || !currentState || (typeof navigator !== 'undefined' && !navigator.onLine)) {
          break;
        }
        const result = await syncAppStateDiffToSupabase(currentState, snapshot);
        lastSyncedSnapshotRef.current = result.nextSnapshot;
        shouldRun = pendingCloudRetryRef.current;
      }
    } finally {
      inFlightCloudWriteRef.current = false;
    }
  }, [isSupabaseMode, isAuthenticated]);

  const refreshFromSupabase = useCallback(async (): Promise<boolean> => {
    if (!isSupabaseMode || !isAuthenticated) return false;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
    if (inFlightRefreshRef.current) return inFlightRefreshRef.current;

    const request = (async () => {
      const result = await fetchInitialAppDataFromSupabase();
      if (result.status === 'ok') {
        applySupabaseData(result.data);
        setHydratedUserId(authUserId);
        return true;
      }
      if (result.status === 'error') {
        console.warn('[Supabase] Initial hydration error:', result.error);
      }
      return false;
    })();

    inFlightRefreshRef.current = request;
    try {
      return await request;
    } finally {
      if (inFlightRefreshRef.current === request) inFlightRefreshRef.current = null;
    }
  }, [isSupabaseMode, isAuthenticated, authUserId, applySupabaseData]);

  const markResearcherSyncedInSnapshot = useCallback((profile: ResearcherProfile) => {
    if (!lastSyncedSnapshotRef.current) return;
    lastSyncedSnapshotRef.current.researchers.set(
      profile.id,
      JSON.stringify(researcherToDb(profile))
    );
  }, []);

  // Step 1 (Cache-First): Restore persisted local cache after initial client mount
  useEffect(() => {
    try {
      hasLocalCacheRef.current = hydrateFromLocalStorage(
        {
          setCases,
          setDonations,
          setVisits,
          setResearchReports,
          setAllocations,
          setScoringConfig,
          setAuditLogs,
          setChronicDiseases,
          setNeedReasons,
          setReferralSources,
          setCaseNotes,
          setResearcherProfiles,
          setDeliveredCustodyIds,
          setDeliveredDates,
          setOrganizationBranding,
        },
        isSupabaseMode
      );
    } catch (e) {
      console.warn('Failed to restore from localStorage:', e);
    } finally {
      setIsHydrated(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Step 2 (Background Cloud Hydration + Safe Reconnect Sequence)
  useEffect(() => {
    if (!isSupabaseMode || !isAuthenticated) return;

    let cancelled = false;
    let deferredPullTimer: ReturnType<typeof setTimeout> | null = null;

    const runSync = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      const result = await fetchInitialAppDataFromSupabase();
      if (cancelled) return;
      if (result.status === 'ok') {
        applySupabaseData(result.data);
        setHydratedUserId(authUserId);
      } else if (result.status === 'error') {
        console.warn('[Supabase] Background hydration error:', result.error);
      }
    };

    const scheduleSafeReconnectPull = (attempt = 0) => {
      if (cancelled) return;
      const shouldDefer =
        attempt < MAX_ONLINE_PULL_DEFERRALS &&
        (hasPendingOfflineQueues() || inFlightCloudWriteRef.current);

      if (shouldDefer) {
        deferredPullTimer = setTimeout(() => {
          void (async () => {
            await flushCloudWrite();
            scheduleSafeReconnectPull(attempt + 1);
          })();
        }, ONLINE_PULL_DELAY_MS);
        return;
      }

      void (async () => {
        await flushCloudWrite();
        if (!cancelled && !inFlightCloudWriteRef.current && !hasPendingOfflineQueues()) {
          await runSync();
        }
      })();
    };

    if (!hasPendingOfflineQueues()) void runSync();
    else scheduleSafeReconnectPull(0);

    const handleOnline = () => {
      if (deferredPullTimer) clearTimeout(deferredPullTimer);
      deferredPullTimer = setTimeout(() => scheduleSafeReconnectPull(0), ONLINE_PULL_DELAY_MS);
    };

    window.addEventListener('online', handleOnline);
    return () => {
      cancelled = true;
      if (deferredPullTimer) clearTimeout(deferredPullTimer);
      window.removeEventListener('online', handleOnline);
    };
  }, [isSupabaseMode, isAuthenticated, authUserId, applySupabaseData, flushCloudWrite]);

  // Step 3 (Debounced Cloud Write Sync): Push only changed/deleted rows after hydration
  useEffect(() => {
    if (!isSupabaseMode || !isAuthenticated || !isSupabaseHydrated) return;
    const timer = setTimeout(() => void flushCloudWrite(), CLOUD_WRITE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [
    isSupabaseMode,
    isAuthenticated,
    isSupabaseHydrated,
    flushCloudWrite,
    cases,
    donations,
    visits,
    researchReports,
    allocations,
    auditLogs,
    scoringConfig,
    chronicDiseases,
    needReasons,
    referralSources,
    caseNotes,
    researcherProfiles,
    organizationBranding,
  ]);

  // Instant localStorage offline cache (never overwrite before hydration)
  const canPersistNow = useCallback(
    () =>
      isHydrated &&
      (!isSupabaseMode || (isAuthenticated && (isSupabaseHydrated || hasLocalCacheRef.current))),
    [isHydrated, isSupabaseMode, isAuthenticated, isSupabaseHydrated]
  );

  usePersistKey(canPersistNow, STORAGE_KEYS.CASES, cases, 'cases');
  usePersistKey(canPersistNow, STORAGE_KEYS.DONATIONS, donations, 'donations');
  usePersistKey(canPersistNow, STORAGE_KEYS.VISITS, visits, 'visits');
  usePersistKey(canPersistNow, STORAGE_KEYS.RESEARCH_REPORTS, researchReports, 'research reports');
  usePersistKey(canPersistNow, STORAGE_KEYS.ALLOCATIONS, allocations, 'allocations');
  usePersistKey(canPersistNow, STORAGE_KEYS.AUDIT, auditLogs, 'audit logs');
  usePersistKey(canPersistNow, STORAGE_KEYS.SCORING, scoringConfig, 'scoring config');
  usePersistKey(canPersistNow, STORAGE_KEYS.CHRONIC_DISEASES, chronicDiseases, 'chronic diseases');
  usePersistKey(canPersistNow, STORAGE_KEYS.NEED_REASONS, needReasons, 'need reasons');
  usePersistKey(canPersistNow, STORAGE_KEYS.REFERRAL_SOURCES, referralSources, 'referral sources');
  usePersistKey(canPersistNow, STORAGE_KEYS.CASE_NOTES, caseNotes, 'case notes');
  usePersistKey(canPersistNow, STORAGE_KEYS.RESEARCHER_PROFILES, researcherProfiles, 'researcher profiles');
  usePersistKey(canPersistNow, STORAGE_KEYS.RESEARCHERS, researchers, 'researchers');
  usePersistKey(canPersistNow, STORAGE_KEYS.DELIVERED_CUSTODY, deliveredCustodyIds, 'delivered custody');
  usePersistKey(canPersistNow, STORAGE_KEYS.DELIVERY_DATES, deliveredDates, 'delivery dates');
  usePersistKey(canPersistNow, STORAGE_KEYS.ORGANIZATION_BRANDING, organizationBranding, 'branding');

  return { isSupabaseHydrated, refreshFromSupabase, markResearcherSyncedInSnapshot };
}
