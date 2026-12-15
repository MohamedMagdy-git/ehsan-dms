const CHUNK_RELOAD_GUARD_KEY = 'ehsan_chunk_reload_at_v1';
const RELOAD_COOLDOWN_MS = 10_000;

export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  const err = typeof error === 'string' ? { name: '', message: error } : (error as { name?: string; message?: string });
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
  try {
    return await loader();
  } catch (firstError) {
    if (!isChunkLoadError(firstError)) {
      throw firstError;
    }

    await new Promise((resolve) => setTimeout(resolve, 400));

    try {
      return await loader();
    } catch (secondError) {
      if (isChunkLoadError(secondError)) {
        triggerGuardedPageReload();
      }
      throw secondError;
    }
  }
}
