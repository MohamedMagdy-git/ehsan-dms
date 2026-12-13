'use client';

import { useEffect } from 'react';

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const CHUNK_RELOAD_KEY = 'ehsan_chunk_reload_at';
    const tryRecoverChunkError = (err: unknown) => {
      const msg =
        typeof err === 'string'
          ? err
          : err && typeof err === 'object'
            ? `${(err as { name?: string }).name ?? ''} ${(err as { message?: string }).message ?? ''}`
            : '';
      if (!msg.includes('ChunkLoadError') && !msg.includes('Loading chunk')) return;
      try {
        const last = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
        if (Date.now() - last < 15000) return;
        window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
      } catch {
        // Ignore storage restrictions
      }
      window.location.reload();
    };

    const onWindowError = (event: ErrorEvent) => tryRecoverChunkError(event.error ?? event.message);
    const onUnhandledRejection = (event: PromiseRejectionEvent) => tryRecoverChunkError(event.reason);
    window.addEventListener('error', onWindowError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);

    if (!('serviceWorker' in navigator)) {
      return () => {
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
        window.removeEventListener('error', onWindowError);
        window.removeEventListener('unhandledrejection', onUnhandledRejection);
      };
    }

    const handleLoad = () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          reg.onupdatefound = () => {
            const installing = reg.installing;
            if (installing) {
              installing.onstatechange = () => {
                if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                  console.log('Ehsan PWA: App shell updated and cached for offline use.');
                }
              };
            }
          };
        })
        .catch((err) => {
          console.warn('Service worker registration failed:', err);
        });
    };

    window.addEventListener('load', handleLoad);
    return () => {
      window.removeEventListener('load', handleLoad);
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, []);

  return null;
}
