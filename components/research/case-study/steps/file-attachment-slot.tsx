'use client';

import React, { useState } from 'react';
import { Check, FileText, Loader2, Trash2, Upload } from 'lucide-react';
import type { SurveyAttachmentItem } from '@/types';
import { compressDocumentImage, formatBytesArabic } from '@/utils/image-compressor';
import { uploadCaseMediaFile } from '@/lib/supabase/storage';

export interface FileAttachmentSlotProps {
  id?: string;
  caseId?: string;
  label: string;
  fileName?: string;
  onSelectFile: (fileName: string) => void;
  onSelectAttachment?: (item: SurveyAttachmentItem) => void;
  onClearFile: () => void;
  defaultMockFileName: string;
}

export function FileAttachmentSlot({
  id,
  caseId = 'draft',
  label,
  fileName,
  onSelectFile,
  onSelectAttachment,
  onClearFile,
  defaultMockFileName,
}: FileAttachmentSlotProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ url?: string; size?: number } | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setIsProcessing(true);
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
        setPreview({ url: compressed.dataUrl, size: compressed.size });
        onSelectFile(compressed.name);
        onSelectAttachment?.({
          id: compressed.id,
          name: compressed.name,
          size: compressed.size,
          type: compressed.type,
          url: persistedUrl,
          progress: 100,
          status: 'completed',
        });
        return;
      }

      const persistedUrl = await uploadCaseMediaFile(caseId, file, 'attachments', file.name);
      setPreview({ size: file.size });
      onSelectFile(file.name);
      onSelectAttachment?.({
        id: `slot-${Date.now()}`,
        name: file.name,
        size: file.size,
        type: file.type,
        url: persistedUrl,
        progress: 100,
        status: 'completed',
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر حفظ الملف المرفق');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClear = () => {
    setPreview(null);
    setErrorMsg(null);
    onClearFile();
  };

  return (
    <div id={id} className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex items-center gap-2.5">
          {fileName && preview?.url ? (
            <div className="w-10 h-10 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview.url}
                alt={fileName}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                fileName
                  ? 'bg-[#005756]/10 border-[#005756]/30 text-[#005756]'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              {fileName ? <Check size={14} /> : <FileText size={14} />}
            </div>
          )}

          <div className="min-w-0">
            <span className="text-xs font-bold text-slate-800 block truncate">{label}</span>
            {isProcessing ? (
              <span className="text-[11px] text-[#005756] font-medium inline-flex items-center gap-1">
                <Loader2 size={11} className="animate-spin" />
                <span>جاري حفظ الملف...</span>
              </span>
            ) : fileName ? (
              <span className="text-[11px] text-[#005756] font-medium block truncate tabular-nums">
                {fileName}
                {preview?.size ? ` • ${formatBytesArabic(preview.size)}` : ''}
              </span>
            ) : (
              <span className="text-[11px] text-slate-400 block">لم يُرفق بعد</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {fileName ? (
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              title="حذف المستند"
              aria-label={`حذف ${fileName}`}
            >
              <Trash2 size={14} />
            </button>
          ) : (
            <>
              <label className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1 transition-colors">
                <Upload size={12} />
                <span>رفع ملف</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    void handleFileChange(e);
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setPreview(null);
                  onSelectFile(defaultMockFileName);
                }}
                className="px-2 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-[#005756] rounded-lg text-[11px] font-semibold cursor-pointer transition-colors"
                title="توثيق سريع"
              >
                توثيق
              </button>
            </>
          )}
        </div>
      </div>

      {errorMsg && <p className="text-[11px] font-medium text-slate-700">{errorMsg}</p>}
    </div>
  );
}
