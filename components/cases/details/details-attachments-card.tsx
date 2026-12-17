'use client';

import React, { useState } from 'react';
import { Download, Eye, FileText, Loader2, Plus, X } from 'lucide-react';
import type { MockAttachment } from '@/types';
import { ModalPortal } from '@/components/ui/modal-portal';
import { resolveStorageSignedUrl } from '@/lib/supabase/storage';

interface DetailsAttachmentsCardProps {
  attachments: MockAttachment[];
  canManageCases: boolean;
  onOpenAddAttachment: () => void;
}

interface PreviewTarget {
  title: string;
  fileName: string;
  url: string;
  isImage: boolean;
}

function isImageAttachment(att: MockAttachment, resolvedUrl: string): boolean {
  if (resolvedUrl.startsWith('data:image/')) return true;
  return /\.(jpg|jpeg|png|webp|gif|bmp)$/i.test(att.fileName || '');
}

export function DetailsAttachmentsCard({
  attachments,
  canManageCases,
  onOpenAddAttachment,
}: DetailsAttachmentsCardProps) {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; downloadUrl?: string; fileName?: string } | null>(null);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);

  const handleOpenAttachment = async (att: MockAttachment) => {
    setNotice(null);
    if (!att.url) {
      setNotice({ text: `المستند «${att.title}» مسجل كمرجع فقط دون ملف مرفوع` });
      return;
    }

    setLoadingId(att.id);
    try {
      const signedUrl = await resolveStorageSignedUrl(att.url);
      if (!signedUrl) {
        setNotice({ text: 'تعذر فتح الملف حالياً، يرجى التأكد من الاتصال بالإنترنت' });
        return;
      }

      if (isImageAttachment(att, signedUrl)) {
        setPreviewTarget({
          title: att.title,
          fileName: att.fileName,
          url: signedUrl,
          isImage: true,
        });
        return;
      }

      const link = document.createElement('a');
      link.href = signedUrl;
      link.download = att.fileName || `${att.title}.pdf`;
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setNotice({
        text: `تم تجهيز المستند: ${att.title}`,
        downloadUrl: signedUrl,
        fileName: att.fileName,
      });
    } catch {
      setNotice({ text: 'تعذر فتح المستند حالياً، يرجى المحاولة مرة أخرى' });
    } finally {
      setLoadingId(null);
    }
  };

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
            className="px-3 py-1.5 bg-[#005756] hover:bg-[#004746] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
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
          {attachments.map((att) => {
            const isLoading = loadingId === att.id;
            const isImg = /\.(jpg|jpeg|png|webp|gif|bmp)$/i.test(att.fileName || '');
            return (
              <div
                key={att.id}
                className="p-3 bg-slate-50/70 border border-slate-200 rounded-xl flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <FileText size={15} className="text-slate-400 shrink-0" />
                    <span className="font-bold text-slate-800 truncate">{att.title}</span>
                  </div>
                  <div className="text-[11px] tabular-nums text-slate-500 mt-0.5 truncate">
                    {att.fileName} {att.fileSize ? `· ${att.fileSize}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    void handleOpenAttachment(att);
                  }}
                  className="p-2 text-slate-600 hover:text-[#005756] hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                  title={isImg ? 'معاينة المستند' : 'تنزيل المستند'}
                  aria-label={isImg ? `معاينة ${att.title}` : `تنزيل ${att.title}`}
                >
                  {isLoading ? (
                    <Loader2 size={14} className="animate-spin text-[#005756]" />
                  ) : isImg && att.url ? (
                    <Eye size={14} />
                  ) : (
                    <Download size={14} />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {notice && (
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 font-medium flex items-center justify-between gap-2">
          <span>{notice.text}</span>
          {notice.downloadUrl && (
            <a
              href={notice.downloadUrl}
              download={notice.fileName || 'document'}
              rel="noopener noreferrer"
              className="text-[#005756] font-bold hover:underline shrink-0"
            >
              تنزيل الملف
            </a>
          )}
        </div>
      )}

      {previewTarget && (
        <ModalPortal>
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 overflow-hidden">
              <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 truncate">{previewTarget.title}</h3>
                  <p className="text-[11px] text-slate-500 truncate tabular-nums">
                    {previewTarget.fileName}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={previewTarget.url}
                    download={previewTarget.fileName}
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-[#005756] hover:bg-[#004746] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Download size={13} />
                    <span>تنزيل</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setPreviewTarget(null)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors cursor-pointer"
                    aria-label="إغلاق المعاينة"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
              <div className="p-4 bg-slate-50 flex items-center justify-center max-h-[75vh] overflow-auto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewTarget.url}
                  alt={previewTarget.title}
                  className="max-w-full max-h-[68vh] rounded-xl border border-slate-200 bg-white object-contain"
                />
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
