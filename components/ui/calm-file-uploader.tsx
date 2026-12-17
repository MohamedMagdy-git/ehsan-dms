'use client';

import React, { useEffect, useRef, useState } from 'react';
import { File, FileText, Image as ImageIcon, Loader2, Trash2, UploadCloud } from 'lucide-react';
import type { SurveyAttachmentItem } from '@/types';
import { compressDocumentImage, formatBytesArabic } from '@/utils/image-compressor';
import {
  isStorageMediaUri,
  resolveStorageSignedUrl,
  uploadCaseMediaFile,
} from '@/lib/supabase/storage';
import { isOfflineMediaRef } from '@/services/offline-media-store';

export type { SurveyAttachmentItem };

export interface CalmFileUploaderProps {
  id?: string;
  caseId?: string;
  label: string;
  description?: string;
  files: SurveyAttachmentItem[];
  onUpload: (uploadedFiles: SurveyAttachmentItem[]) => void;
  onRemove: (fileId: string) => void;
  accept?: string;
  multiple?: boolean;
  maxSizeMb?: number;
}

interface LocalPreviewMeta {
  url: string;
  size: number;
}

function isImageAttachment(file: Pick<SurveyAttachmentItem, 'name' | 'type' | 'url'>): boolean {
  const mime = (file.type || '').toLowerCase();
  const lower = file.name.toLowerCase();
  if (mime.startsWith('image/')) return true;
  if (file.url && file.url.startsWith('data:image/')) return true;
  return /\.(jpg|jpeg|png|webp|gif|bmp)$/i.test(lower);
}

function isDirectImgSrc(url?: string): boolean {
  if (!url) return false;
  return /^(https?:\/\/|data:image\/|blob:)/i.test(url);
}

function getFileIconMeta(file: Pick<SurveyAttachmentItem, 'name' | 'type' | 'url'>) {
  const lower = file.name.toLowerCase();
  const mime = (file.type || '').toLowerCase();
  if (mime.includes('pdf') || lower.endsWith('.pdf')) {
    return { Icon: FileText, boxClass: 'bg-slate-100 text-slate-700 border-slate-200' };
  }
  if (isImageAttachment(file)) {
    return { Icon: ImageIcon, boxClass: 'bg-slate-100 text-[#005756] border-slate-200' };
  }
  return { Icon: File, boxClass: 'bg-slate-100 text-slate-600 border-slate-200' };
}

export function CalmFileUploader({
  id,
  caseId = 'draft',
  label,
  description = 'صور المستندات (تُضغط تلقائياً) أو PDF بحد أقصى 15 ميجابايت',
  files,
  onUpload,
  onRemove,
  accept = 'image/*,.pdf',
  multiple = false,
  maxSizeMb = 15,
}: CalmFileUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadingItems, setUploadingItems] = useState<SurveyAttachmentItem[]>([]);
  const [localPreviews, setLocalPreviews] = useState<Record<string, LocalPreviewMeta>>({});
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    const toResolve = files.filter(
      (f) =>
        isImageAttachment(f) &&
        f.url &&
        (isStorageMediaUri(f.url) || isOfflineMediaRef(f.url)) &&
        !resolvedUrls[f.url]
    );
    if (toResolve.length === 0) return;

    let cancelled = false;
    void Promise.all(
      toResolve.map(async (f) => {
        const signed = await resolveStorageSignedUrl(f.url);
        return signed && f.url ? ([f.url, signed] as const) : null;
      })
    ).then((pairs) => {
      if (cancelled) return;
      const updates: Record<string, string> = {};
      for (const pair of pairs) {
        if (pair) updates[pair[0]] = pair[1];
      }
      if (Object.keys(updates).length > 0) {
        setResolvedUrls((prev) => ({ ...prev, ...updates }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [files, resolvedUrls]);

  const processSelectedFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    const maxBytes = maxSizeMb * 1024 * 1024;
    const raw = Array.from(fileList);
    const selected = multiple ? raw : [raw[0]];
    const oversized = selected.find((f) => f.size > maxBytes);
    if (oversized) {
      setErrorMsg(`حجم الملف «${oversized.name}» يتجاوز الحد المسموح (${maxSizeMb} ميجابايت)`);
      return;
    }

    const placeholders: SurveyAttachmentItem[] = selected.map((file, idx) => ({
      id: `att-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      size: file.size,
      type: file.type,
      progress: 35,
      status: 'uploading',
    }));

    const placeholderIds = new Set(placeholders.map((p) => p.id));
    setUploadingItems((prev) => [...prev, ...placeholders]);

    const completed: SurveyAttachmentItem[] = [];
    const previewUpdates: Record<string, LocalPreviewMeta> = {};

    for (let i = 0; i < selected.length; i += 1) {
      const file = selected[i];
      const placeholder = placeholders[i];

      if (file.type.startsWith('image/')) {
        try {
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
          previewUpdates[compressed.name] = {
            url: compressed.dataUrl,
            size: compressed.size,
          };
          completed.push({
            id: compressed.id,
            name: compressed.name,
            size: compressed.size,
            type: compressed.type,
            url: persistedUrl,
            progress: 100,
            status: 'completed',
          });
        } catch (err) {
          setErrorMsg(
            err instanceof Error ? err.message : `تعذر تجهيز الصورة «${file.name}»`
          );
        }
      } else {
        try {
          const persistedUrl = await uploadCaseMediaFile(caseId, file, 'attachments', file.name);
          completed.push({
            id: placeholder.id,
            name: file.name,
            size: file.size,
            type: file.type,
            url: persistedUrl,
            progress: 100,
            status: 'completed',
          });
        } catch (err) {
          setErrorMsg(
            err instanceof Error ? err.message : `تعذر إرفاق الملف «${file.name}»`
          );
        }
      }
    }

    setUploadingItems((prev) => prev.filter((item) => !placeholderIds.has(item.id)));
    if (Object.keys(previewUpdates).length > 0) {
      setLocalPreviews((prev) => ({ ...prev, ...previewUpdates }));
    }
    if (completed.length > 0) {
      onUpload(completed);
    }
  };

  const handleRemoveFile = (file: SurveyAttachmentItem) => {
    setLocalPreviews((prev) => {
      if (!prev[file.name]) return prev;
      const next = { ...prev };
      delete next[file.name];
      return next;
    });
    onRemove(file.id);
  };

  const visibleItems = [...files, ...uploadingItems];
  const showDropzone = multiple || visibleItems.length === 0;

  return (
    <div id={id} className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-800">{label}</span>
        {visibleItems.length > 0 && (
          <span className="text-[11px] font-medium text-slate-500 tabular-nums">
            {visibleItems.length} {visibleItems.length === 1 ? 'ملف' : 'ملفات'}
          </span>
        )}
      </div>

      {showDropzone && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            void processSelectedFiles(e.dataTransfer.files);
          }}
          className={`w-full border border-dashed rounded-xl p-4 text-center transition-colors cursor-pointer flex flex-col items-center justify-center gap-1.5 ${
            isDragging
              ? 'border-[#005756] bg-[#005756]/5'
              : 'border-slate-200 hover:border-[#005756]/50 bg-slate-50/50 hover:bg-slate-50'
          }`}
        >
          <UploadCloud size={21} className="text-slate-400" />
          <span className="text-xs font-semibold text-slate-700">
            اسحب المستندات هنا أو اضغط للالتقاط والاختيار
          </span>
          <span className="text-[11px] text-slate-500">{description}</span>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          void processSelectedFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {errorMsg && <p className="text-[11px] font-medium text-slate-700">{errorMsg}</p>}

      {visibleItems.map((file) => {
        const { Icon, boxClass } = getFileIconMeta(file);
        const isUploading = file.status === 'uploading';
        const isImg = isImageAttachment(file);
        const cached = localPreviews[file.name];
        const previewUrl =
          cached?.url ||
          (file.url && isDirectImgSrc(file.url) ? file.url : undefined) ||
          (file.url ? resolvedUrls[file.url] : undefined);
        const effectiveSize = file.size && file.size > 0 ? file.size : cached?.size;

        return (
          <div
            key={file.id}
            className="rounded-lg border border-slate-200/80 bg-white p-2.5 mt-2 space-y-2"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex items-center gap-2.5">
                {previewUrl && isImg ? (
                  <div className="w-11 h-11 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt={file.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <span
                    className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${boxClass}`}
                  >
                    <Icon size={15} />
                  </span>
                )}
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-slate-800 block truncate">
                    {file.name}
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums block">
                    {effectiveSize ? formatBytesArabic(effectiveSize) : 'مستند مرفق'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isUploading ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#005756]">
                    <Loader2 size={13} className="animate-spin" />
                    <span>{isImg ? 'جاري رفع الصورة...' : 'جاري رفع الملف...'}</span>
                  </span>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#005756]">
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-[#005756]"
                      />
                      <span>مرفق ✓</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFile(file)}
                      aria-label={`حذف ${file.name}`}
                      title="حذف المستند"
                      className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
