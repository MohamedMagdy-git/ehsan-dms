'use client';

import React, { useEffect, useRef, useState } from 'react';
import { File, FileText, Image as ImageIcon, Trash2, UploadCloud } from 'lucide-react';
import type { SurveyAttachmentItem } from '@/types';

export type { SurveyAttachmentItem };

export interface CalmFileUploaderProps {
  id?: string;
  label: string;
  description?: string;
  files: SurveyAttachmentItem[];
  onUpload: (uploadedFiles: SurveyAttachmentItem[]) => void;
  onRemove: (fileId: string) => void;
  accept?: string;
  multiple?: boolean;
  maxSizeMb?: number;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'مستند مرفق';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return kb < 1024 ? `${Math.round(kb)} KB` : `${(kb / 1024).toFixed(1)} MB`;
}

function getFileIconMeta(file: Pick<SurveyAttachmentItem, 'name' | 'type'>) {
  const lower = file.name.toLowerCase();
  const mime = (file.type || '').toLowerCase();
  if (mime.includes('pdf') || lower.endsWith('.pdf')) {
    return { Icon: FileText, boxClass: 'bg-rose-50 text-rose-600 border-rose-200/70' };
  }
  if (mime.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif|bmp)$/i.test(lower)) {
    return { Icon: ImageIcon, boxClass: 'bg-sky-50 text-sky-600 border-sky-200/70' };
  }
  return { Icon: File, boxClass: 'bg-slate-100 text-slate-600 border-slate-200/80' };
}

export function CalmFileUploader({
  id,
  label,
  description = 'PDF، JPG، PNG بحد أقصى 15 ميجابايت',
  files,
  onUpload,
  onRemove,
  accept = 'image/*,.pdf',
  multiple = false,
  maxSizeMb = 15,
}: CalmFileUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadingItems, setUploadingItems] = useState<SurveyAttachmentItem[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  const processSelectedFiles = (fileList: FileList | null) => {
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

    const batch: SurveyAttachmentItem[] = selected.map((file, idx) => ({
      id: `att-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      size: file.size,
      type: file.type,
      url: URL.createObjectURL(file),
      progress: 25,
      status: 'uploading',
    }));

    const batchIds = new Set(batch.map((b) => b.id));
    setUploadingItems((prev) => [...prev, ...batch]);

    const t1 = window.setTimeout(() => {
      setUploadingItems((prev) =>
        prev.map((item) => (batchIds.has(item.id) ? { ...item, progress: 70 } : item))
      );
    }, 150);

    const t2 = window.setTimeout(() => {
      setUploadingItems((prev) => prev.filter((item) => !batchIds.has(item.id)));
      onUpload(batch.map((item) => ({ ...item, progress: 100, status: 'completed' })));
    }, 420);

    timersRef.current.push(t1, t2);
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
            processSelectedFiles(e.dataTransfer.files);
          }}
          className={`w-full border border-dashed rounded-xl p-5 text-center transition-colors cursor-pointer flex flex-col items-center justify-center gap-1.5 ${
            isDragging
              ? 'border-[#005756] bg-[#005756]/5'
              : 'border-slate-200 hover:border-[#005756]/50 bg-slate-50/50 hover:bg-slate-50'
          }`}
        >
          <UploadCloud size={22} className="text-slate-400" />
          <span className="text-xs font-semibold text-slate-700">
            اسحب الملفات هنا أو اضغط للاختيار من جهازك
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
          processSelectedFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {errorMsg && <p className="text-[11px] font-medium text-rose-600">{errorMsg}</p>}

      {visibleItems.map((file) => {
        const { Icon, boxClass } = getFileIconMeta(file);
        const isUploading = file.status === 'uploading';
        const pct = Math.min(100, Math.max(0, file.progress ?? 100));

        return (
          <div
            key={file.id}
            className="rounded-lg border border-slate-200/80 bg-white p-3 mt-2.5 space-y-2"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex items-center gap-2.5">
                <span className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${boxClass}`}>
                  <Icon size={15} />
                </span>
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-slate-800 block truncate">
                    {file.name}
                  </span>
                  <span className="text-xs text-slate-500 tabular-nums block">
                    {formatFileSize(file.size)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isUploading ? (
                  <span className="text-[11px] font-semibold text-[#005756] tabular-nums">
                    جاري الرفع... {pct}%
                  </span>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                      <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span>مكتمل ✓</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemove(file.id)}
                      aria-label={`حذف ${file.name}`}
                      title="حذف المستند"
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )}
              </div>
            </div>

            {isUploading && (
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#005756] rounded-full transition-all duration-200"
                  style={{ width: `${pct}%` }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
