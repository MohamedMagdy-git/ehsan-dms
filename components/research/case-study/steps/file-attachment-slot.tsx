'use client';

import React from 'react';
import { Check, FileText, Upload, X } from 'lucide-react';

export interface FileAttachmentSlotProps {
  id?: string;
  label: string;
  fileName?: string;
  onSelectFile: (fileName: string) => void;
  onClearFile: () => void;
  defaultMockFileName: string;
}

export function FileAttachmentSlot({
  id,
  label,
  fileName,
  onSelectFile,
  onClearFile,
  defaultMockFileName,
}: FileAttachmentSlotProps) {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectFile(file.name);
      e.target.value = '';
    }
  };

  return (
    <div id={id} className="p-2.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-2">
      <div className="min-w-0 flex items-center gap-2">
        <div
          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
            fileName
              ? 'bg-[var(--brand-tint)] border-[var(--brand-primary)]/40 text-[var(--brand-primary)]'
              : 'bg-slate-50 border-slate-200 text-slate-400'
          }`}
        >
          {fileName ? <Check size={14} /> : <FileText size={14} />}
        </div>
        <div className="min-w-0">
          <span className="text-xs font-bold text-slate-800 block truncate">{label}</span>
          {fileName ? (
            <span className="text-[11px] text-[var(--brand-primary)] font-medium block truncate">
              {fileName}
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
            onClick={onClearFile}
            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            title="إزالة المرفق"
          >
            <X size={14} />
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
                onChange={handleFileChange}
              />
            </label>
            <button
              type="button"
              onClick={() => onSelectFile(defaultMockFileName)}
              className="px-2 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-[var(--brand-primary)] rounded-lg text-[11px] font-semibold cursor-pointer transition-colors"
              title="توثيق سريع"
            >
              توثيق
            </button>
          </>
        )}
      </div>
    </div>
  );
}
