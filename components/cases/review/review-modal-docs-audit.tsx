'use client';

import React from 'react';
import { FileCheck, FileText, Eye, RotateCcw } from 'lucide-react';
import type { BeneficiaryCase } from '@/types';
import type { CoreDocumentsStats } from '@/lib/survey-completeness';

interface ReviewModalDocsAuditProps {
  caseItem: BeneficiaryCase;
  coreDocs: CoreDocumentsStats;
  onPreviewDocument: (doc: { title: string; fileName: string }) => void;
}

export function ReviewModalDocsAudit({
  caseItem,
  coreDocs,
  onPreviewDocument,
}: ReviewModalDocsAuditProps) {
  const paperAttachments = coreDocs.nonVoiceAttachments;

  return (
    <>
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 space-y-3">
        <h3 className="text-xs font-bold text-slate-700 flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="flex items-center gap-1.5">
            <FileCheck size={15} className="text-slate-400" />
            <span>موقف المرفقات الأساسية والمستندات المرفوعة</span>
          </span>
          <span className="text-[11px] text-slate-500 font-medium tabular-nums">
            مكتمل {coreDocs.completed} من {coreDocs.total} فئات مطلوبة
          </span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
          {coreDocs.checks.map((chk, idx) => (
            <div
              key={idx}
              className="px-3 py-2.5 rounded-lg border border-slate-200/80 bg-slate-50/70 flex items-center justify-between gap-2"
            >
              <span className="font-semibold text-slate-700 truncate">{chk.label}</span>
              <span
                className={`text-[11px] font-bold shrink-0 ${
                  chk.applicable === false
                    ? 'text-slate-400'
                    : chk.done
                    ? 'text-[var(--brand-primary)]'
                    : 'text-amber-700'
                }`}
              >
                {chk.statusLabel || (chk.done ? 'مكتمل' : 'ناقص')}
              </span>
            </div>
          ))}
        </div>

        <div className="divide-y divide-slate-200/80 pt-1">
          {paperAttachments.length > 0 ? (
            paperAttachments.map((att) => (
              <button
                key={att.id}
                type="button"
                onClick={() => onPreviewDocument({ title: att.title, fileName: att.fileName })}
                className="w-full py-2.5 hover:bg-slate-50 text-right transition-colors flex items-center justify-between cursor-pointer group gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText size={16} className="text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <span className="block text-xs font-semibold text-slate-800 truncate">
                      {att.title}
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      {att.fileName} {att.fileSize ? `· ${att.fileSize}` : ''}
                    </span>
                  </div>
                </div>
                <Eye size={15} className="text-slate-400 group-hover:text-[var(--brand-primary)] shrink-0" />
              </button>
            ))
          ) : (
            <div className="text-center py-3 text-xs text-slate-400">
              لا توجد ملفات ورقية مرفوعة للمعاينة
            </div>
          )}
        </div>
      </div>

      {(caseItem.adminRevisionNote || caseItem.notes) && (
        <div className="p-4 bg-white rounded-xl border border-slate-200/80 space-y-3 text-xs">
          <h3 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 border-b border-slate-100 pb-2">
            <RotateCcw size={15} className="text-slate-400" />
            <span>سجل المراجعة والإرجاع الإداري</span>
          </h3>
          {caseItem.adminRevisionNote && (
            <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-lg space-y-1">
              <span className="block text-[11px] font-semibold text-amber-900">
                ملاحظة استكمال البيانات الحالية:
              </span>
              <p className="text-amber-900/90 leading-relaxed whitespace-pre-line">
                {caseItem.adminRevisionNote}
              </p>
            </div>
          )}
          {caseItem.notes && (
            <div className="space-y-1">
              <span className="block text-[11px] font-semibold text-slate-500">السجل الإداري:</span>
              <p className="text-slate-600 leading-relaxed whitespace-pre-line">{caseItem.notes}</p>
            </div>
          )}
        </div>
      )}
    </>
  );
}
