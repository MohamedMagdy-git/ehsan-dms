'use client';

import type { BeneficiaryCase, CaseStudyReport, SurveyAttachmentItem, UnifiedMobileSurveyData } from '@/types';
import { getSupabaseBrowserClient } from './client';
import { isSupabaseConfigured } from './config';
import {
  blobToDataUrl,
  dataUrlToBlob,
  deleteOfflineMediaRecord,
  getOfflineMediaRecord,
  isOfflineMediaRef,
  resolveOfflineMediaObjectUrl,
  saveOfflineMediaBlob,
  type OfflineMediaFolder,
} from '@/services/offline-media-store';

export const CASE_MEDIA_BUCKET = 'case-media';
export const STORAGE_URI_PREFIX = `storage://${CASE_MEDIA_BUCKET}/`;
export const MAX_MEDIA_FILE_BYTES = 15 * 1024 * 1024;
const SIGNED_URL_TTL_SEC = 3600;
const SIGNED_URL_BUFFER_MS = 5 * 60 * 1000;

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf',
  'audio/webm': 'webm', 'audio/mp4': 'mp4', 'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'audio/wav': 'wav',
};
const EXT_TO_MIME: Record<string, string> = {
  pdf: 'application/pdf', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  mp4: 'audio/mp4', m4a: 'audio/mp4', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', webm: 'audio/webm',
};

const signedUrlCache = new Map<string, { signedUrl: string; expiresAt: number }>();
const uploadedSourceCache = new Map<string, string>();

export const isStorageMediaUri = (v?: string | null): boolean =>
  typeof v === 'string' && v.startsWith(STORAGE_URI_PREFIX);

export const isPendingMediaUri = (v?: string | null): boolean =>
  typeof v === 'string' && (v.startsWith('data:') || v.startsWith('blob:') || isOfflineMediaRef(v));

function normalizeMimeType(raw?: string, fileName?: string, folder?: OfflineMediaFolder): string {
  const base = (raw || '').split(';')[0].trim().toLowerCase();
  if (base === 'image/jpg') return 'image/jpeg';
  if (base === 'audio/x-wav') return 'audio/wav';
  if (MIME_TO_EXT[base]) return base;
  const ext = (fileName || '').toLowerCase().split('.').pop() || '';
  return EXT_TO_MIME[ext] || (folder === 'voice' ? 'audio/webm' : 'image/jpeg');
}

const sanitizeSeg = (v: string, fb: string, max: number): string =>
  v.trim().replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, max) || fb;

function buildObjectPath(caseId: string, folder: OfflineMediaFolder, mime: string, name?: string): string {
  const safeCase = sanitizeSeg(caseId || 'draft', 'draft', 64);
  const ext = MIME_TO_EXT[mime] || 'jpg';
  const safeBase = sanitizeSeg((name || '').replace(/\.[^.]+$/, ''), folder === 'voice' ? 'voice-note' : 'document', 48);
  return `cases/${safeCase}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${safeBase}.${ext}`;
}

async function resolveInputToBlob(
  input: File | Blob | string,
  preferredName?: string
): Promise<{ blob: Blob; fileName?: string; offlineRef?: string } | null> {
  if (typeof input !== 'string') {
    return { blob: input, fileName: preferredName || (input instanceof File ? input.name : undefined) };
  }
  if (isOfflineMediaRef(input)) {
    const rec = await getOfflineMediaRecord(input);
    return rec?.blob ? { blob: rec.blob, fileName: preferredName || rec.fileName, offlineRef: input } : null;
  }
  if (input.startsWith('data:')) return { blob: dataUrlToBlob(input), fileName: preferredName };
  if (input.startsWith('blob:')) {
    const res = await fetch(input);
    return res.ok ? { blob: await res.blob(), fileName: preferredName } : null;
  }
  return null;
}

async function saveFallback(
  blob: Blob,
  caseId: string,
  folder: OfflineMediaFolder,
  fileName?: string,
  existingRef?: string
): Promise<string> {
  if (existingRef) return existingRef;
  try {
    return await saveOfflineMediaBlob(blob, { fileName, mimeType: blob.type, folder, caseId });
  } catch {
    return blobToDataUrl(blob);
  }
}

export async function uploadCaseMediaFile(
  caseId: string,
  fileOrBlob: File | Blob | string,
  folder: OfflineMediaFolder,
  preferredName?: string
): Promise<string> {
  if (typeof fileOrBlob === 'string') {
    if (isStorageMediaUri(fileOrBlob) || /^https?:\/\//i.test(fileOrBlob)) return fileOrBlob;
    const cached = uploadedSourceCache.get(fileOrBlob);
    if (cached) return cached;
  }
  const resolved = await resolveInputToBlob(fileOrBlob, preferredName);
  if (!resolved) return typeof fileOrBlob === 'string' ? fileOrBlob : '';
  const { blob, fileName, offlineRef } = resolved;
  if (blob.size > MAX_MEDIA_FILE_BYTES) {
    throw new Error('حجم الملف يتجاوز الحد الأقصى المسموح به (15 ميجابايت)');
  }

  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
  const supabase = isSupabaseConfigured() ? getSupabaseBrowserClient() : null;
  if (!supabase || !isOnline) return saveFallback(blob, caseId, folder, fileName, offlineRef);

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) return saveFallback(blob, caseId, folder, fileName, offlineRef);
    const contentType = normalizeMimeType(blob.type, fileName, folder);
    const objectPath = buildObjectPath(caseId, folder, contentType, fileName);
    const { error } = await supabase.storage
      .from(CASE_MEDIA_BUCKET)
      .upload(objectPath, blob, { contentType, upsert: false });
    if (error) {
      console.warn('[Supabase Storage] Upload failed, keeping local fallback:', error.message);
      return saveFallback(blob, caseId, folder, fileName, offlineRef);
    }
    const uri = `${STORAGE_URI_PREFIX}${objectPath}`;
    if (typeof fileOrBlob === 'string') uploadedSourceCache.set(fileOrBlob, uri);
    if (offlineRef) void deleteOfflineMediaRecord(offlineRef);
    return uri;
  } catch (err) {
    console.warn('[Supabase Storage] Upload exception, keeping local fallback:', err);
    return saveFallback(blob, caseId, folder, fileName, offlineRef);
  }
}

export async function resolveStorageSignedUrl(urlOrPath?: string | null): Promise<string | null> {
  const trimmed = urlOrPath?.trim() || '';
  if (!trimmed) return null;
  if (/^(https?:\/\/|data:|blob:)/i.test(trimmed)) return trimmed;
  if (isOfflineMediaRef(trimmed)) return resolveOfflineMediaObjectUrl(trimmed);
  if (!isStorageMediaUri(trimmed)) return null;

  const objectPath = trimmed.slice(STORAGE_URI_PREFIX.length).replace(/^\/+/, '');
  if (!objectPath || objectPath.includes('..') || objectPath.includes('\\')) return null;

  const cached = signedUrlCache.get(objectPath);
  if (cached && cached.expiresAt > Date.now() + SIGNED_URL_BUFFER_MS) return cached.signedUrl;
  if (!isSupabaseConfigured() || (typeof navigator !== 'undefined' && !navigator.onLine)) return null;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase.storage.from(CASE_MEDIA_BUCKET).createSignedUrl(objectPath, SIGNED_URL_TTL_SEC);
    if (error || !data?.signedUrl) return null;
    signedUrlCache.set(objectPath, { signedUrl: data.signedUrl, expiresAt: Date.now() + SIGNED_URL_TTL_SEC * 1000 });
    return data.signedUrl;
  } catch {
    return null;
  }
}

async function uploadMetaMap(caseId: string, meta?: Record<string, SurveyAttachmentItem>) {
  if (!meta) return meta;
  let changed = false;
  const next: Record<string, SurveyAttachmentItem> = {};
  for (const [k, item] of Object.entries(meta)) {
    if (item?.url && isPendingMediaUri(item.url)) {
      const url = await uploadCaseMediaFile(caseId, item.url, 'attachments', item.name);
      next[k] = url !== item.url ? { ...item, url } : item;
      if (url !== item.url) changed = true;
    } else next[k] = item;
  }
  return changed ? next : meta;
}

async function uploadPendingSurveyMedia(caseId: string, survey: UnifiedMobileSurveyData): Promise<UnifiedMobileSurveyData> {
  const mapMember = async <T extends { attachmentMeta?: Record<string, SurveyAttachmentItem>; medical: { attachmentMeta?: Record<string, SurveyAttachmentItem> } }>(m: T): Promise<T> => {
    const [attachmentMeta, medMeta] = await Promise.all([uploadMetaMap(caseId, m.attachmentMeta), uploadMetaMap(caseId, m.medical.attachmentMeta)]);
    return attachmentMeta === m.attachmentMeta && medMeta === m.medical.attachmentMeta ? m : { ...m, attachmentMeta, medical: { ...m.medical, attachmentMeta: medMeta } };
  };
  const [s1Meta, s2Meta, s2MedMeta, children, relatives] = await Promise.all([
    uploadMetaMap(caseId, survey.section1.attachmentMeta),
    uploadMetaMap(caseId, survey.section2.attachmentMeta),
    uploadMetaMap(caseId, survey.section2.medical.attachmentMeta),
    Promise.all(survey.section3.children.map(mapMember)),
    Promise.all(survey.section4.relatives.map(mapMember)),
  ]);
  return {
    ...survey,
    section1: { ...survey.section1, attachmentMeta: s1Meta },
    section2: { ...survey.section2, attachmentMeta: s2Meta, medical: { ...survey.section2.medical, attachmentMeta: s2MedMeta } },
    section3: { ...survey.section3, children },
    section4: { ...survey.section4, relatives },
  };
}

export async function uploadPendingMediaInReport(report: CaseStudyReport): Promise<CaseStudyReport> {
  const key = report.caseId || report.id || 'draft';
  const voiceNoteUrl = report.voiceNoteUrl && isPendingMediaUri(report.voiceNoteUrl)
    ? await uploadCaseMediaFile(key, report.voiceNoteUrl, 'voice', 'voice-note.webm')
    : report.voiceNoteUrl;
  const uploadedFiles = report.attachments?.uploadedFiles
    ? await Promise.all(report.attachments.uploadedFiles.map(async (f) => {
        if (!f.url || !isPendingMediaUri(f.url)) return f;
        const url = await uploadCaseMediaFile(key, f.url, f.category === 'voiceRecording' ? 'voice' : 'attachments', f.fileName);
        return url !== f.url ? { ...f, url } : f;
      }))
    : report.attachments?.uploadedFiles;
  const mobileSurvey = report.mobileSurvey ? await uploadPendingSurveyMedia(key, report.mobileSurvey) : report.mobileSurvey;
  return { ...report, voiceNoteUrl, attachments: { ...report.attachments, uploadedFiles }, mobileSurvey };
}

export async function uploadPendingMediaInCase(caseItem: BeneficiaryCase): Promise<BeneficiaryCase> {
  const key = caseItem.id || caseItem.code || 'draft';
  const voiceNoteUrl = caseItem.voiceNoteUrl && isPendingMediaUri(caseItem.voiceNoteUrl)
    ? await uploadCaseMediaFile(key, caseItem.voiceNoteUrl, 'voice', 'voice-note.webm')
    : caseItem.voiceNoteUrl;
  const attachments = Array.isArray(caseItem.attachments)
    ? await Promise.all(caseItem.attachments.map(async (a) => {
        if (!a.url || !isPendingMediaUri(a.url)) return a;
        const url = await uploadCaseMediaFile(key, a.url, a.category === 'voice_memo' ? 'voice' : 'attachments', a.fileName);
        return url !== a.url ? { ...a, url } : a;
      }))
    : caseItem.attachments;
  const survey = caseItem.surveyAnswers?.mobileSurvey ? await uploadPendingSurveyMedia(key, caseItem.surveyAnswers.mobileSurvey) : undefined;
  return {
    ...caseItem,
    voiceNoteUrl,
    attachments,
    surveyAnswers: caseItem.surveyAnswers && survey ? { ...caseItem.surveyAnswers, mobileSurvey: survey } : caseItem.surveyAnswers,
  };
}
