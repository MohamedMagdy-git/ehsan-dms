'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import {
  RESEARCHER_TAB_VIEWS,
  type ResearcherTabId,
  type ResearcherViewMode,
} from './bottom-nav';
import type { DetailTab } from './case-detail';

export type ResearcherHistoryTransition = 'push' | 'back' | 'fade';

export interface ResearcherHistoryScreen {
  view: ResearcherViewMode;
  caseId: string | null;
  detailTab: DetailTab;
  intakeStep?: number;
}

interface ResearcherHistoryEntry {
  marker: 'ihsan-researcher';
  portalSessionId: string;
  depth: number;
  screen: ResearcherHistoryScreen;
  overlayStack: string[];
}

const HISTORY_STATE_KEY = '__ihsanResearcher';

const ROOT_SCREEN: ResearcherHistoryScreen = {
  view: 'home',
  caseId: null,
  detailTab: 'overview',
  intakeStep: undefined,
};

function generateSessionId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function readHistoryEntry(
  rawState: unknown,
  sessionId: string
): ResearcherHistoryEntry | null {
  if (!rawState || typeof rawState !== 'object') return null;
  const candidate = (rawState as Record<string, unknown>)[HISTORY_STATE_KEY];
  if (!candidate || typeof candidate !== 'object') return null;
  const entry = candidate as Partial<ResearcherHistoryEntry>;
  if (
    entry.marker !== 'ihsan-researcher' ||
    entry.portalSessionId !== sessionId ||
    typeof entry.depth !== 'number' ||
    !entry.screen ||
    !Array.isArray(entry.overlayStack)
  ) {
    return null;
  }
  return entry as ResearcherHistoryEntry;
}

function writeHistoryEntry(
  mode: 'push' | 'replace',
  entry: ResearcherHistoryEntry
): void {
  if (typeof window === 'undefined') return;
  const baseState =
    window.history.state && typeof window.history.state === 'object'
      ? (window.history.state as Record<string, unknown>)
      : {};
  const nextState = {
    ...baseState,
    [HISTORY_STATE_KEY]: entry,
  };
  const url = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (mode === 'push') {
    window.history.pushState(nextState, '', url);
  } else {
    window.history.replaceState(nextState, '', url);
  }
}

function areScreensEqual(
  a: ResearcherHistoryScreen,
  b: ResearcherHistoryScreen
): boolean {
  return (
    a.view === b.view &&
    a.caseId === b.caseId &&
    a.detailTab === b.detailTab &&
    a.intakeStep === b.intakeStep
  );
}

interface ResearcherHistoryContextValue {
  openOverlay: (overlayId: string) => void;
  closeOverlay: (overlayId: string) => void;
  registerOverlayCloser: (overlayId: string, onClose: () => void) => void;
  unregisterOverlay: (overlayId: string) => void;
}

const ResearcherHistoryContext =
  createContext<ResearcherHistoryContextValue | null>(null);

export interface ResearcherHistoryController {
  Provider: React.FC<{ children: React.ReactNode }>;
  navigateTab: (tabId: ResearcherTabId) => void;
  pushScreen: (screen: ResearcherHistoryScreen) => void;
  replaceScreen: (screen: ResearcherHistoryScreen) => void;
  goBack: () => void;
  unwindScreen: () => void;
  unwindToHome: () => void;
  unwindToCases: (caseId: string | null) => void;
}

export function useResearcherPortalHistory(
  onSyncScreen: (
    screen: ResearcherHistoryScreen,
    dir: ResearcherHistoryTransition
  ) => void
): ResearcherHistoryController {
  const sessionIdRef = useRef<string>('');
  if (!sessionIdRef.current) {
    sessionIdRef.current = generateSessionId();
  }

  const onSyncRef = useRef(onSyncScreen);
  useEffect(() => {
    onSyncRef.current = onSyncScreen;
  });

  // Tracks the latest known history entry synchronized with our portal
  const currentEntryRef = useRef<ResearcherHistoryEntry>({
    marker: 'ihsan-researcher',
    portalSessionId: sessionIdRef.current,
    depth: 0,
    screen: ROOT_SCREEN,
    overlayStack: [],
  });

  // Registry of open overlays so popstate can close them silently
  const overlayClosersRef = useRef<Map<string, () => void>>(new Map());
  // Prevents duplicate history.back() when an overlay is closed via popstate, replace, or multi-step unwind
  const suppressedCloseIdsRef = useRef<Set<string>>(new Set());
  // Tracks pending destination after a multi-step history.go(-n) unwind
  const pendingPostPopRef = useRef<{
    screen: ResearcherHistoryScreen;
    dir: ResearcherHistoryTransition;
  } | null>(null);
  const isUnwindingRef = useRef(false);
  const unwindTimerRef = useRef<number | null>(null);

  const clearUnwindGuard = useCallback(() => {
    isUnwindingRef.current = false;
    if (unwindTimerRef.current !== null) {
      window.clearTimeout(unwindTimerRef.current);
      unwindTimerRef.current = null;
    }
  }, []);

  const suppressCurrentOverlays = useCallback((stack: readonly string[]) => {
    for (const id of stack) {
      suppressedCloseIdsRef.current.add(id);
    }
  }, []);

  // Tag initial history entry on mount & subscribe to popstate
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sessionId = sessionIdRef.current;

    const rootEntry: ResearcherHistoryEntry = {
      marker: 'ihsan-researcher',
      portalSessionId: sessionId,
      depth: 0,
      screen: ROOT_SCREEN,
      overlayStack: [],
    };
    currentEntryRef.current = rootEntry;
    writeHistoryEntry('replace', rootEntry);

    const handlePopState = (event: PopStateEvent) => {
      const nextEntry = readHistoryEntry(event.state, sessionId);
      if (!nextEntry) {
        clearUnwindGuard();
        pendingPostPopRef.current = null;
        return;
      }

      const prevEntry = currentEntryRef.current;
      currentEntryRef.current = nextEntry;

      // Close any overlays that were popped by this navigation
      const nextOverlaySet = new Set(nextEntry.overlayStack);
      const removedOverlays = prevEntry.overlayStack.filter(
        (id) => !nextOverlaySet.has(id)
      );
      if (removedOverlays.length > 0) {
        suppressCurrentOverlays(removedOverlays);
        // Close top-to-bottom for clean UX order
        for (let i = removedOverlays.length - 1; i >= 0; i -= 1) {
          const id = removedOverlays[i];
          const closeFn = overlayClosersRef.current.get(id);
          if (closeFn) {
            closeFn();
          }
        }
      }

      const pending = pendingPostPopRef.current;
      if (pending) {
        pendingPostPopRef.current = null;
        clearUnwindGuard();

        if (pending.screen.view === 'home') {
          onSyncRef.current(nextEntry.screen, pending.dir);
          return;
        }

        const isNextTabHome = nextEntry.screen.view === 'home';
        const targetEntry: ResearcherHistoryEntry = {
          marker: 'ihsan-researcher',
          portalSessionId: sessionId,
          depth: isNextTabHome ? 1 : nextEntry.depth,
          screen: pending.screen,
          overlayStack: [],
        };
        currentEntryRef.current = targetEntry;
        writeHistoryEntry(isNextTabHome ? 'push' : 'replace', targetEntry);
        onSyncRef.current(pending.screen, pending.dir);
        return;
      }

      clearUnwindGuard();

      if (!areScreensEqual(prevEntry.screen, nextEntry.screen)) {
        const isTabToHome =
          nextEntry.screen.view === 'home' &&
          RESEARCHER_TAB_VIEWS.has(prevEntry.screen.view);
        const dir: ResearcherHistoryTransition = isTabToHome
          ? 'fade'
          : nextEntry.depth < prevEntry.depth
            ? 'back'
            : 'push';
        onSyncRef.current(nextEntry.screen, dir);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      clearUnwindGuard();
    };
  }, [clearUnwindGuard, suppressCurrentOverlays]);

  const openOverlay = useCallback((overlayId: string) => {
    if (typeof window === 'undefined') return;
    const sessionId = sessionIdRef.current;
    const liveEntry =
      readHistoryEntry(window.history.state, sessionId) ?? currentEntryRef.current;

    // Idempotent guard (safe under React StrictMode & re-renders)
    if (liveEntry.overlayStack[liveEntry.overlayStack.length - 1] === overlayId) {
      currentEntryRef.current = liveEntry;
      return;
    }

    suppressedCloseIdsRef.current.delete(overlayId);
    const nextEntry: ResearcherHistoryEntry = {
      marker: 'ihsan-researcher',
      portalSessionId: sessionId,
      depth: liveEntry.depth + 1,
      screen: liveEntry.screen,
      overlayStack: [...liveEntry.overlayStack, overlayId],
    };
    currentEntryRef.current = nextEntry;
    writeHistoryEntry('push', nextEntry);
  }, []);

  const closeOverlay = useCallback((overlayId: string) => {
    if (typeof window === 'undefined') return;

    if (suppressedCloseIdsRef.current.has(overlayId)) {
      suppressedCloseIdsRef.current.delete(overlayId);
      return;
    }
    if (isUnwindingRef.current) return;

    const sessionId = sessionIdRef.current;
    const liveEntry = readHistoryEntry(window.history.state, sessionId);
    if (!liveEntry) return;

    const topOverlay = liveEntry.overlayStack[liveEntry.overlayStack.length - 1];
    if (topOverlay === overlayId && liveEntry.depth > 0) {
      window.history.back();
    }
  }, []);

  const registerOverlayCloser = useCallback(
    (overlayId: string, onClose: () => void) => {
      overlayClosersRef.current.set(overlayId, onClose);
    },
    []
  );

  const unregisterOverlay = useCallback((overlayId: string) => {
    overlayClosersRef.current.delete(overlayId);
  }, []);

  const navigateTab = useCallback(
    (tabId: ResearcherTabId) => {
      const sessionId = sessionIdRef.current;
      const cur =
        (typeof window !== 'undefined'
          ? readHistoryEntry(window.history.state, sessionId)
          : null) ?? currentEntryRef.current;

      const targetScreen: ResearcherHistoryScreen = {
        view: tabId,
        caseId: null,
        detailTab: 'overview',
        intakeStep: undefined,
      };

      if (cur.screen.view === tabId) {
        if (cur.overlayStack.length === 0) return;
        if (typeof window !== 'undefined' && cur.depth > 0) {
          const steps = Math.min(cur.depth, cur.overlayStack.length);
          isUnwindingRef.current = true;
          unwindTimerRef.current = window.setTimeout(clearUnwindGuard, 400);
          window.history.go(-steps);
        }
        return;
      }

      if (cur.overlayStack.length > 0) {
        suppressCurrentOverlays(cur.overlayStack);
      }

      if (tabId === 'home') {
        if (typeof window !== 'undefined' && cur.depth > 0) {
          isUnwindingRef.current = true;
          unwindTimerRef.current = window.setTimeout(clearUnwindGuard, 400);
          window.history.go(-cur.depth);
        } else {
          const rootEntry: ResearcherHistoryEntry = {
            marker: 'ihsan-researcher',
            portalSessionId: sessionId,
            depth: 0,
            screen: targetScreen,
            overlayStack: [],
          };
          currentEntryRef.current = rootEntry;
          writeHistoryEntry('replace', rootEntry);
          onSyncRef.current(targetScreen, 'fade');
        }
        return;
      }

      // If switching tabs while an overlay/sub-view is stacked above depth 1,
      // unwind to root (depth 0) and push the target tab at depth 1.
      if (typeof window !== 'undefined' && cur.depth > 1) {
        pendingPostPopRef.current = { screen: targetScreen, dir: 'fade' };
        isUnwindingRef.current = true;
        unwindTimerRef.current = window.setTimeout(() => {
          pendingPostPopRef.current = null;
          clearUnwindGuard();
        }, 400);
        window.history.go(-cur.depth);
        return;
      }

      // From home (depth 0), push ONE tab entry; from another non-home tab, replace it
      // so back from any non-home tab always returns cleanly to home.
      const shouldPush = cur.depth === 0;
      const nextEntry: ResearcherHistoryEntry = {
        marker: 'ihsan-researcher',
        portalSessionId: sessionId,
        depth: shouldPush ? 1 : cur.depth,
        screen: targetScreen,
        overlayStack: [],
      };
      currentEntryRef.current = nextEntry;
      writeHistoryEntry(shouldPush ? 'push' : 'replace', nextEntry);
      onSyncRef.current(targetScreen, 'fade');
    },
    [clearUnwindGuard, suppressCurrentOverlays]
  );

  const pushScreen = useCallback(
    (screen: ResearcherHistoryScreen) => {
      const sessionId = sessionIdRef.current;
      const cur =
        (typeof window !== 'undefined'
          ? readHistoryEntry(window.history.state, sessionId)
          : null) ?? currentEntryRef.current;

      // If an overlay (e.g. notifications sheet, tracker sheet, visits subview) is triggering
      // navigation, replace the overlay entry so pressing Back skips the closed overlay.
      const replacingOverlay = cur.overlayStack.length > 0;
      if (replacingOverlay) {
        suppressCurrentOverlays(cur.overlayStack);
      }

      const nextEntry: ResearcherHistoryEntry = {
        marker: 'ihsan-researcher',
        portalSessionId: sessionId,
        depth: replacingOverlay ? cur.depth : cur.depth + 1,
        screen,
        overlayStack: [],
      };
      currentEntryRef.current = nextEntry;
      writeHistoryEntry(replacingOverlay ? 'replace' : 'push', nextEntry);
      onSyncRef.current(screen, 'push');
    },
    [suppressCurrentOverlays]
  );

  const replaceScreen = useCallback(
    (screen: ResearcherHistoryScreen) => {
      const sessionId = sessionIdRef.current;
      const cur =
        (typeof window !== 'undefined'
          ? readHistoryEntry(window.history.state, sessionId)
          : null) ?? currentEntryRef.current;

      if (cur.overlayStack.length > 0) {
        suppressCurrentOverlays(cur.overlayStack);
      }

      const nextEntry: ResearcherHistoryEntry = {
        marker: 'ihsan-researcher',
        portalSessionId: sessionId,
        depth: cur.depth,
        screen,
        overlayStack: [],
      };
      currentEntryRef.current = nextEntry;
      writeHistoryEntry('replace', nextEntry);
      onSyncRef.current(screen, 'fade');
    },
    [suppressCurrentOverlays]
  );

  const goBack = useCallback(() => {
    const sessionId = sessionIdRef.current;
    const cur =
      (typeof window !== 'undefined'
        ? readHistoryEntry(window.history.state, sessionId)
        : null) ?? currentEntryRef.current;

    if (typeof window !== 'undefined' && cur.depth > 0) {
      window.history.back();
      return;
    }

    onSyncRef.current(ROOT_SCREEN, 'back');
  }, []);

  const unwindScreen = useCallback(() => {
    const sessionId = sessionIdRef.current;
    const cur =
      (typeof window !== 'undefined'
        ? readHistoryEntry(window.history.state, sessionId)
        : null) ?? currentEntryRef.current;

    if (cur.overlayStack.length > 0) {
      suppressCurrentOverlays(cur.overlayStack);
    }

    const steps = Math.min(cur.depth, 1 + cur.overlayStack.length);
    if (typeof window !== 'undefined' && steps > 0) {
      isUnwindingRef.current = true;
      unwindTimerRef.current = window.setTimeout(clearUnwindGuard, 400);
      window.history.go(-steps);
      return;
    }

    onSyncRef.current(ROOT_SCREEN, 'back');
  }, [clearUnwindGuard, suppressCurrentOverlays]);

  const unwindToHome = useCallback(() => {
    const sessionId = sessionIdRef.current;
    const cur =
      (typeof window !== 'undefined'
        ? readHistoryEntry(window.history.state, sessionId)
        : null) ?? currentEntryRef.current;

    if (cur.overlayStack.length > 0) {
      suppressCurrentOverlays(cur.overlayStack);
    }

    if (typeof window !== 'undefined' && cur.depth > 0) {
      pendingPostPopRef.current = { screen: ROOT_SCREEN, dir: 'back' };
      isUnwindingRef.current = true;
      unwindTimerRef.current = window.setTimeout(() => {
        pendingPostPopRef.current = null;
        clearUnwindGuard();
      }, 400);
      window.history.go(-cur.depth);
      return;
    }

    onSyncRef.current(ROOT_SCREEN, 'back');
  }, [clearUnwindGuard, suppressCurrentOverlays]);

  const unwindToCases = useCallback(
    (caseId: string | null) => {
      const sessionId = sessionIdRef.current;
      const cur =
        (typeof window !== 'undefined'
          ? readHistoryEntry(window.history.state, sessionId)
          : null) ?? currentEntryRef.current;

      const casesScreen: ResearcherHistoryScreen = {
        view: 'cases',
        caseId,
        detailTab: 'overview',
        intakeStep: undefined,
      };

      if (cur.overlayStack.length > 0) {
        suppressCurrentOverlays(cur.overlayStack);
      }

      if (typeof window !== 'undefined' && cur.depth > 0) {
        pendingPostPopRef.current = { screen: casesScreen, dir: 'back' };
        isUnwindingRef.current = true;
        unwindTimerRef.current = window.setTimeout(() => {
          pendingPostPopRef.current = null;
          clearUnwindGuard();
        }, 400);
        window.history.go(-cur.depth);
        return;
      }

      const nextEntry: ResearcherHistoryEntry = {
        marker: 'ihsan-researcher',
        portalSessionId: sessionId,
        depth: 1,
        screen: casesScreen,
        overlayStack: [],
      };
      currentEntryRef.current = nextEntry;
      writeHistoryEntry('push', nextEntry);
      onSyncRef.current(casesScreen, 'back');
    },
    [clearUnwindGuard, suppressCurrentOverlays]
  );

  const contextValue = useMemo<ResearcherHistoryContextValue>(
    () => ({
      openOverlay,
      closeOverlay,
      registerOverlayCloser,
      unregisterOverlay,
    }),
    [openOverlay, closeOverlay, registerOverlayCloser, unregisterOverlay]
  );

  const Provider = useMemo<React.FC<{ children: React.ReactNode }>>(() => {
    const HistoryProvider: React.FC<{ children: React.ReactNode }> = ({
      children,
    }) => (
      <ResearcherHistoryContext.Provider value={contextValue}>
        {children}
      </ResearcherHistoryContext.Provider>
    );
    HistoryProvider.displayName = 'ResearcherHistoryProvider';
    return HistoryProvider;
  }, [contextValue]);

  return {
    Provider,
    navigateTab,
    pushScreen,
    replaceScreen,
    goBack,
    unwindScreen,
    unwindToHome,
    unwindToCases,
  };
}

/**
 * Syncs a modal, bottom sheet, or sub-view with the Researcher Portal's Browser History stack.
 * Safely acts as a no-op when rendered outside `<ResearcherHistoryProvider>` (e.g., Admin Portal).
 */
export function useResearcherOverlayHistory(
  overlayId: string,
  isOpen: boolean,
  onClose: () => void
): void {
  const ctx = useContext(ResearcherHistoryContext);
  const wasOpenRef = useRef(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!ctx || !isOpen) return;
    ctx.registerOverlayCloser(overlayId, () => onCloseRef.current());
    return () => {
      ctx.unregisterOverlay(overlayId);
    };
  }, [ctx, isOpen, overlayId]);

  useEffect(() => {
    if (!ctx) return;
    if (isOpen && !wasOpenRef.current) {
      wasOpenRef.current = true;
      ctx.openOverlay(overlayId);
    } else if (!isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      ctx.closeOverlay(overlayId);
    }
  }, [ctx, isOpen, overlayId]);
}
