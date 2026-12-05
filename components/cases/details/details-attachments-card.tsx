'use client';

import React, { useState } from 'react';
import { FileText, Download, Plus } from 'lucide-react';
import type { MockAttachment } from '@/types';

interface DetailsAttachmentsCardProps {
  attachments: MockAttachment[];
  canManageCases: boolean;
  onOpenAddAttachment: () => void;
}

export function DetailsAttachmentsCard({
  attachments,
  canManageCases,
  onOpenAddAttachment,
}: DetailsAttachmentsCardProps) {
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="font-bold text-slate-800 text-xs sm:text-sm tabular-nums">
            المرفقات والأوراق المسجلة ({attachments.length})
          </h4>
          <p className="text-[11px] text-slate-500">
            صور البطاقات، شهادات الميلاد، والتقارير الطبية
          </p>
        </div>
        {canManageCases && (
          <button
            type="button"
            onClick={onOpenAddAttachment}
            className="px-3 py-1.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
          >
            <Plus size={13} />
            <span>إضافة مستند</span>
          </button>
        )}
      </div>

      {attachments.length === 0 ? (
        <div className="py-6 text-center text-slate-400 border border-dashed border-slate-200 rounded-xl text-xs">
          لا توجد مرفقات ورقية مضافة حتى الآن
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="p-3 bg-slate-50/70 border border-slate-200 rounded-xl flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <FileText size={15} className="text-slate-400 shrink-0" />
                  <span className="font-bold text-slate-800 truncate">{att.title}</span>
                </div>
                <div className="text-[11px] tabular-nums text-slate-400 mt-0.5 truncate">
                  {att.fileName} {att.fileSize ? `· ${att.fileSize}` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDownloadNotice(att.title);
                  setTimeout(() => setDownloadNotice(null), 3000);
                }}
                className="p-2 text-slate-600 hover:text-[var(--brand-primary)] hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-colors cursor-pointer shrink-0"
                title="معاينة أو تنزيل"
              >
                <Download size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {downloadNotice && (
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-[var(--brand-primary)] font-semibold">
          تم تجهيز المستند: {downloadNotice}
        </div>
      )}
    </div>
  );
}
