const CHUNK_RELOAD_GUARD_KEY = 'ehsan_chunk_reload_at_v1';
const RELOAD_COOLDOWN_MS = 10_000;
const CHUNK_RETRY_DELAYS_MS = [600, 1500, 3000] as const;

export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  const err =
    typeof error === 'string'
      ? { name: '', message: error }
      : (error as { name?: string; message?: string });
  const name = String(err.name || '');
  const message = String(err.message || '');
  return (
    name === 'ChunkLoadError' ||
    message.includes('ChunkLoadError') ||
    message.includes('Loading chunk') ||
    message.includes('Loading CSS chunk') ||
    message.includes('Failed to fetch dynamically imported module') ||
    message.includes("Unexpected token '<'")
  );
}

export function extractChunkUrlFromError(error: unknown): string | null {
  if (!error || typeof window === 'undefined') return null;
  const err = error as { request?: unknown; message?: unknown };
  const candidates = [
    typeof err.request === 'string' ? err.request : '',
    typeof err.message === 'string' ? err.message : '',
  ];

  for (const text of candidates) {
    if (!text) continue;
    const match = text.match(/https?:\/\/[^\s)'"]+\/_next\/static\/[^\s)'"]+|\/_next\/static\/[^\s)'"]+/);
    if (!match) continue;
    try {
      const resolved = new URL(match[0], window.location.origin);
      if (resolved.origin === window.location.origin) {
        return resolved.href;
      }
    } catch {
      // Ignore malformed URLs
    }
  }
  return null;
}

export interface RealAppUpdateCheckResult {
  isRealUpdate: boolean;
  waitingWorker: ServiceWorker | null;
}

export async function detectRealAppUpdate(error: unknown): Promise<RealAppUpdateCheckResult> {
  if (typeof window === 'undefined') {
    return { isRealUpdate: false, waitingWorker: null };
  }

  // 1. Confirmed waiting Service Worker
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.getRegistration('/');
      if (registration?.waiting) {
        return { isRealUpdate: true, waitingWorker: registration.waiting };
      }
    } catch {
      // Ignore SW lookup failures
    }
  }

  // 2. Confirmed HTTP 404 on the specific missing chunk URL (stale deployment hash)
  const chunkUrl = extractChunkUrlFromError(error);
  if (chunkUrl && (typeof navigator === 'undefined' || navigator.onLine)) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2500);
    try {
      const res = await fetch(chunkUrl, {
        method: 'HEAD',
        cache: 'no-store',
        signal: controller.signal,
      });
      if (res.status === 404) {
        return { isRealUpdate: true, waitingWorker: null };
      }
    } catch {
      // Network/timeout error -> transient connectivity failure, not a confirmed update
    } finally {
      window.clearTimeout(timer);
    }
  }

  return { isRealUpdate: false, waitingWorker: null };
}

export function triggerGuardedPageReload(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return false;
  }
  try {
    const now = Date.now();
    const lastRaw = window.sessionStorage.getItem(CHUNK_RELOAD_GUARD_KEY);
    const last = lastRaw ? Number(lastRaw) : 0;
    if (last && now - last < RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(CHUNK_RELOAD_GUARD_KEY, String(now));
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

export async function retryDynamicImport<T>(loader: () => Promise<T>): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= CHUNK_RETRY_DELAYS_MS.length; attempt += 1) {
    try {
      return await loader();
    } catch (error) {
      lastError = error;
      if (!isChunkLoadError(error) || attempt === CHUNK_RETRY_DELAYS_MS.length) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, CHUNK_RETRY_DELAYS_MS[attempt]));
    }
  }

  throw lastError;
}
