'use client';

import React, { useEffect, useState } from 'react';
import { FileText, Loader2, Trash2, Upload } from 'lucide-react';
import { compressDocumentImage, formatBytesArabic } from '@/utils/image-compressor';
import type { UploadedDocMeta, UploadedDocValue } from '@/lib/researcher/case-mappers';
import {
  isStorageMediaUri,
  resolveStorageSignedUrl,
  uploadCaseMediaFile,
} from '@/lib/supabase/storage';
import { isOfflineMediaRef } from '@/services/offline-media-store';

export interface DocumentUploadFieldProps {
  docs: string[];
  value: unknown;
  onChange: (next: Record<string, UploadedDocValue>) => void;
  caseId?: string;
}

function toDocMap(val: unknown): Record<string, UploadedDocValue> {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return {};
  return val as Record<string, UploadedDocValue>;
}

function parseEntry(entry: UploadedDocValue | undefined): UploadedDocMeta | null {
  if (!entry) return null;
  if (typeof entry === 'string') return entry.trim() ? { name: entry.trim() } : null;
  if (typeof entry === 'object' && typeof entry.name === 'string' && entry.name.trim()) {
    return entry;
  }
  return null;
}

function isImageEntry(entry: UploadedDocMeta): boolean {
  if (entry.type?.startsWith('image/')) return true;
  if (entry.dataUrl?.startsWith('data:image/')) return true;
  return /\.(jpg|jpeg|png|webp|gif)$/i.test(entry.name);
}

function isDirectImageUrl(url?: string): boolean {
  return Boolean(url && /^(https?:\/\/|data:image\/|blob:)/i.test(url));
}

export function DocumentUploadField({
  docs,
  value,
  onChange,
  caseId = 'draft',
}: DocumentUploadFieldProps) {
  const uploaded = toDocMap(value);
  const docList = docs.length > 0 ? docs : ['مستند مرفق'];
  const [processingDoc, setProcessingDoc] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [localThumbs, setLocalThumbs] = useState<Record<string, string>>({});
  const [resolvedThumbs, setResolvedThumbs] = useState<Record<string, string>>({});

  useEffect(() => {
    const urlsToResolve = Object.values(uploaded)
      .map(parseEntry)
      .filter(
        (entry): entry is UploadedDocMeta =>
          Boolean(
            entry &&
              isImageEntry(entry) &&
              entry.dataUrl &&
              (isStorageMediaUri(entry.dataUrl) || isOfflineMediaRef(entry.dataUrl)) &&
              !resolvedThumbs[entry.dataUrl]
          )
      )
      .map((entry) => entry.dataUrl!);

    if (urlsToResolve.length === 0) return;

    let cancelled = false;
    void Promise.all(
      urlsToResolve.map(async (u) => {
        const signed = await resolveStorageSignedUrl(u);
        return signed ? ([u, signed] as const) : null;
      })
    ).then((pairs) => {
      if (cancelled) return;
      const updates: Record<string, string> = {};
      for (const pair of pairs) {
        if (pair) updates[pair[0]] = pair[1];
      }
      if (Object.keys(updates).length > 0) {
        setResolvedThumbs((prev) => ({ ...prev, ...updates }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [uploaded, resolvedThumbs]);

  const handleSelectFile = async (docLabel: string, file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setProcessingDoc(docLabel);

    try {
      if (file.type.startsWith('image/')) {
        const compressed = await compressDocumentImage(file, {
          maxWidth: 1200,
          quality: 0.72,
        });
        const persistedUrl = await uploadCaseMediaFile(
          caseId,
          compressed.dataUrl,
          'attachments',
          compressed.name
        );
        setLocalThumbs((prev) => ({ ...prev, [docLabel]: compressed.dataUrl }));
        onChange({
          ...uploaded,
          [docLabel]: {
            name: compressed.name,
            dataUrl: persistedUrl,
            size: compressed.size,
            type: compressed.type,
          },
        });
        return;
      }

      const persistedUrl = await uploadCaseMediaFile(caseId, file, 'attachments', file.name);
      onChange({
        ...uploaded,
        [docLabel]: {
          name: file.name,
          dataUrl: persistedUrl,
          size: file.size,
          type: file.type,
        },
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر حفظ الملف المرفق');
    } finally {
      setProcessingDoc(null);
    }
  };

  const handleRemove = (docLabel: string) => {
    const next = { ...uploaded };
    delete next[docLabel];
    setLocalThumbs((prev) => {
      if (!prev[docLabel]) return prev;
      const copy = { ...prev };
      delete copy[docLabel];
      return copy;
    });
    onChange(next);
  };

  return (
    <div className="space-y-2.5">
      {docList.map((docLabel) => {
        const entry = parseEntry(uploaded[docLabel]);
        const isProcessing = processingDoc === docLabel;
        const thumbSrc =
          localThumbs[docLabel] ||
          (entry && isImageEntry(entry) && isDirectImageUrl(entry.dataUrl)
            ? entry.dataUrl
            : undefined) ||
          (entry?.dataUrl ? resolvedThumbs[entry.dataUrl] : undefined);

        return (
          <div
            key={docLabel}
            className={`rounded-2xl border p-3.5 transition-colors ${
              entry
                ? 'bg-[#005756]/[0.04] border-[#005756]/35'
                : 'bg-white border-dashed border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {thumbSrc ? (
                  <div className="w-12 h-12 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumbSrc}
                      alt={docLabel}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      entry ? 'bg-[#005756] text-white' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    <FileText size={18} />
                  </div>
                )}

                <div className="min-w-0 text-right">
                  <span className="block text-sm font-semibold text-slate-800 truncate">
                    {docLabel}
                  </span>
                  {isProcessing ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#005756]">
                      <Loader2 size={12} className="animate-spin" />
                      <span>جاري حفظ الملف...</span>
                    </span>
                  ) : entry ? (
                    <span className="block text-[11px] text-slate-500 truncate tabular-nums">
                      {entry.name}
                      {entry.size ? ` · ${formatBytesArabic(entry.size)}` : ''}
                    </span>
                  ) : (
                    <span className="block text-[11px] text-slate-500">
                      اضغط للتصوير أو اختيار ملف
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {entry && (
                  <button
                    type="button"
                    onClick={() => handleRemove(docLabel)}
                    aria-label={`حذف ${docLabel}`}
                    className="w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-slate-800 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Trash2 size={15} />
                  </button>
                )}

                <label className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#005756] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                  <Upload size={14} />
                  <span>{entry ? 'تغيير' : 'رفع'}</span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      void handleSelectFile(docLabel, file);
                    }}
                  />
                </label>
              </div>
            </div>
          </div>
        );
      })}

      {errorMsg && (
        <p role="alert" className="text-xs font-medium text-slate-700 px-1">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
