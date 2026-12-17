'use client';

export const OFFLINE_MEDIA_PREFIX = 'offline-media://';
const DB_NAME = 'ehsan_offline_media_db';
const STORE_NAME = 'media_blobs';

export type OfflineMediaFolder = 'attachments' | 'voice';

export interface OfflineMediaRecord {
  id: string;
  blob: Blob;
  fileName: string;
  mimeType: string;
  size: number;
  folder: OfflineMediaFolder;
  caseId?: string;
  createdAt: string;
}

const objectUrlCache = new Map<string, string>();

export const isOfflineMediaRef = (value?: string | null): boolean =>
  typeof value === 'string' && value.startsWith(OFFLINE_MEDIA_PREFIX);

export function extractOfflineMediaId(refOrId: string): string | null {
  const t = refOrId.trim();
  const id = t.startsWith(OFFLINE_MEDIA_PREFIX) ? t.slice(OFFLINE_MEDIA_PREFIX.length) : t;
  return id.length > 0 && !id.includes('/') && !id.includes('..') ? id : null;
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE_NAME)) {
          req.result.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () =>
      typeof reader.result === 'string'
        ? resolve(reader.result)
        : reject(new Error('تعذر قراءة الملف محلياً'));
    reader.onerror = () => reject(new Error('تعذر قراءة الملف محلياً'));
    reader.readAsDataURL(blob);
  });
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) throw new Error('صيغة البيانات المرفقة غير صالحة');
  const header = dataUrl.slice(0, commaIdx);
  const body = dataUrl.slice(commaIdx + 1);
  const mimeType = /^data:([^;,]+)/i.exec(header)?.[1] || 'application/octet-stream';
  const binary = /;base64/i.test(header) ? atob(body) : decodeURIComponent(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mimeType });
}

export async function saveOfflineMediaBlob(
  blob: Blob | File,
  meta?: { fileName?: string; mimeType?: string; folder?: OfflineMediaFolder; caseId?: string }
): Promise<string> {
  const id = `med-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const record: OfflineMediaRecord = {
    id,
    blob,
    fileName: meta?.fileName || (blob instanceof File ? blob.name : `${id}.bin`),
    mimeType: meta?.mimeType || blob.type || 'application/octet-stream',
    size: blob.size,
    folder: meta?.folder ?? 'attachments',
    caseId: meta?.caseId,
    createdAt: new Date().toISOString(),
  };
  const db = await openDb();
  if (!db) return blobToDataUrl(blob);

  return new Promise((resolve) => {
    const fallback = () => {
      db.close();
      void blobToDataUrl(blob).then(resolve).catch(() => resolve(''));
    };
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => {
        db.close();
        resolve(`${OFFLINE_MEDIA_PREFIX}${id}`);
      };
      tx.onerror = fallback;
    } catch {
      fallback();
    }
  });
}

export async function saveOfflineMediaFromDataUrl(
  dataUrl: string,
  meta?: { fileName?: string; folder?: OfflineMediaFolder; caseId?: string }
): Promise<string> {
  try {
    const blob = dataUrlToBlob(dataUrl);
    return await saveOfflineMediaBlob(blob, { ...meta, mimeType: blob.type });
  } catch {
    return dataUrl;
  }
}

export async function getOfflineMediaRecord(refOrId: string): Promise<OfflineMediaRecord | null> {
  const id = extractOfflineMediaId(refOrId);
  const db = id ? await openDb() : null;
  if (!id || !db) return null;
  return new Promise((resolve) => {
    const done = (rec: OfflineMediaRecord | null) => {
      db.close();
      resolve(rec);
    };
    try {
      const req = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(id);
      req.onsuccess = () => done((req.result as OfflineMediaRecord | undefined) ?? null);
      req.onerror = () => done(null);
    } catch {
      done(null);
    }
  });
}

export async function deleteOfflineMediaRecord(refOrId: string): Promise<void> {
  const id = extractOfflineMediaId(refOrId);
  if (!id) return;
  const cached = objectUrlCache.get(id);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(id);
  }
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const done = () => {
      db.close();
      resolve();
    };
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = done;
      tx.onerror = done;
    } catch {
      done();
    }
  });
}

export async function resolveOfflineMediaObjectUrl(refOrId: string): Promise<string | null> {
  const id = extractOfflineMediaId(refOrId);
  if (!id) return null;
  const cached = objectUrlCache.get(id);
  if (cached) return cached;
  const record = await getOfflineMediaRecord(id);
  if (!record?.blob) return null;
  const objUrl = URL.createObjectURL(record.blob);
  objectUrlCache.set(id, objUrl);
  return objUrl;
}
