'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isChunkLoadError, triggerGuardedPageReload } from '@/lib/dynamic-with-retry';
import { PwaUpdateBanner } from './pwa-update-banner';

export function ServiceWorkerRegister() {
  const router = useRouter();
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isPageReady, setIsPageReady] = useState(false);
  const reloadingRef = useRef(false);
  const userRequestedUpdateRef = useRef(false);
  const readyToReloadRef = useRef(false);
  const pendingControllerReloadRef = useRef(false);
  const updatingStartedRef = useRef(false);
  const updateTimerRef = useRef<number | null>(null);
  const completionTimerRef = useRef<number | null>(null);
  const fallbackReloadTimerRef = useRef<number | null>(null);
  const routesWarmedRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let readyRafId: number | null = null;
    const markPageReady = () => {
      readyRafId = window.requestAnimationFrame(() => {
        setIsPageReady(true);
      });
    };

    if (document.readyState === 'complete') {
      markPageReady();
    } else {
      window.addEventListener('load', markPageReady, { once: true });
    }

    const tryRecoverChunkError = (err: unknown) => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      if (!isChunkLoadError(err)) return;
      triggerGuardedPageReload();
    };

    const onWindowError = (event: ErrorEvent) =>
      tryRecoverChunkError(event.error ?? event.message);
    const onUnhandledRejection = (event: PromiseRejectionEvent) =>
      tryRecoverChunkError(event.reason);

    window.addEventListener('error', onWindowError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);

    if (!('serviceWorker' in navigator)) {
      return () => {
        if (readyRafId !== null) window.cancelAnimationFrame(readyRafId);
        window.removeEventListener('load', markPageReady);
        window.removeEventListener('error', onWindowError);
        window.removeEventListener('unhandledrejection', onUnhandledRejection);
      };
    }

    const hostname = window.location.hostname;
    const isDevEnvironment =
      process.env.NODE_ENV !== 'production' ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.startsWith('ais-dev-');

    if (isDevEnvironment) {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => {
          registrations.forEach((registration) => {
            registration.unregister();
          });
        })
        .catch(() => {});
      if ('caches' in window) {
        caches
          .keys()
          .then((keys) => {
            keys.forEach((key) => {
              caches.delete(key);
            });
          })
          .catch(() => {});
      }
      return () => {
        if (readyRafId !== null) window.cancelAnimationFrame(readyRafId);
        window.removeEventListener('load', markPageReady);
        window.removeEventListener('error', onWindowError);
        window.removeEventListener('unhandledrejection', onUnhandledRejection);
      };
    }

    // Only reload when the user explicitly clicked "تحديث الآن" AND the completion checkmark phase finished
    const onControllerChange = () => {
      if (!userRequestedUpdateRef.current || reloadingRef.current) return;
      if (!readyToReloadRef.current) {
        pendingControllerReloadRef.current = true;
        return;
      }
      reloadingRef.current = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    const registerSw = () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then((reg) => {
          if (reg.waiting && navigator.serviceWorker.controller) {
            setWaitingWorker(reg.waiting);
            setDismissed(false);
          }

          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;

            installing.addEventListener('statechange', () => {
              if (
                installing.state === 'installed' &&
                navigator.serviceWorker.controller
              ) {
                setWaitingWorker(installing);
                setDismissed(false);
              }
            });
          });
        })
        .catch((err) => {
          console.warn('Service worker registration failed:', err);
        });
    };

    if (document.readyState === 'complete') {
      registerSw();
    } else {
      window.addEventListener('load', registerSw);
    }

    return () => {
      if (readyRafId !== null) window.cancelAnimationFrame(readyRafId);
      window.removeEventListener('load', markPageReady);
      window.removeEventListener('load', registerSw);
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      if (updateTimerRef.current !== null) {
        window.clearTimeout(updateTimerRef.current);
      }
      if (completionTimerRef.current !== null) {
        window.clearTimeout(completionTimerRef.current);
      }
      if (fallbackReloadTimerRef.current !== null) {
        window.clearTimeout(fallbackReloadTimerRef.current);
      }
    };
  }, []);

  // Quietly warm /researcher and / HTML & RSC caches once page and active SW are ready
  useEffect(() => {
    if (!isPageReady || routesWarmedRef.current) return;
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    if (!navigator.onLine) return;

    const hostname = window.location.hostname;
    const isDevEnvironment =
      process.env.NODE_ENV !== 'production' ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.startsWith('ais-dev-');
    if (isDevEnvironment) return;

    routesWarmedRef.current = true;
    const warmRoutes = () => {
      if (!navigator.onLine) return;
      router.prefetch('/researcher');
      router.prefetch('/');
      navigator.serviceWorker.ready
        .then(() => {
          if (!navigator.serviceWorker.controller || !navigator.onLine) return;
          void fetch('/researcher', {
            credentials: 'same-origin',
            headers: { Accept: 'text/html' },
            cache: 'no-store',
          }).catch(() => {});
        })
        .catch(() => {});
    };

    if ('requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(warmRoutes, { timeout: 2500 });
      return () => window.cancelIdleCallback(idleId);
    }
    const timer = setTimeout(warmRoutes, 800);
    return () => clearTimeout(timer);
  }, [isPageReady, router]);

  const handleApplyUpdate = useCallback(() => {
    if (updatingStartedRef.current || reloadingRef.current) return;
    userRequestedUpdateRef.current = true;
    updatingStartedRef.current = true;
    readyToReloadRef.current = false;
    pendingControllerReloadRef.current = false;
    setIsUpdating(true);
    setIsCompleted(false);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const waveDurationMs = prefersReducedMotion ? 100 : 550;
    const completionHoldMs = prefersReducedMotion ? 150 : 600;

    updateTimerRef.current = window.setTimeout(() => {
      setIsCompleted(true);
      if (waitingWorker) {
        waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      }

      completionTimerRef.current = window.setTimeout(() => {
        readyToReloadRef.current = true;
        if (reloadingRef.current) return;

        if (pendingControllerReloadRef.current || !waitingWorker) {
          reloadingRef.current = true;
          window.location.reload();
          return;
        }

        fallbackReloadTimerRef.current = window.setTimeout(() => {
          if (reloadingRef.current) return;
          reloadingRef.current = true;
          window.location.reload();
        }, 500);
      }, completionHoldMs);
    }, waveDurationMs);
  }, [waitingWorker]);

  // Session-only dismiss via local state (never persisted to localStorage)
  const handleDismiss = useCallback(() => {
    if (updatingStartedRef.current) return;
    setDismissed(true);
  }, []);

  return (
    <PwaUpdateBanner
      visible={isPageReady && Boolean(waitingWorker) && !dismissed}
      isUpdating={isUpdating}
      isCompleted={isCompleted}
      onUpdate={handleApplyUpdate}
      onDismiss={handleDismiss}
    />
  );
}
