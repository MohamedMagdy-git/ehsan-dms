'use client';

import React from 'react';
import { X, FileCheck, RotateCcw } from 'lucide-react';
import type { BeneficiaryCase, UnifiedMobileSurveyData } from '@/types';
import type { SurveyCompletenessResult } from '@/lib/survey-completeness';
import { ModalPortal } from '@/components/ui/modal-portal';

interface ReviewReturnDialogProps {
  caseItem: BeneficiaryCase;
  ms: UnifiedMobileSurveyData;
  surveyComp: SurveyCompletenessResult;
  isOpen: boolean;
  revisionReason: string;
  previewDocument: { title: string; fileName: string } | null;
  onSetRevisionReason: (val: string) => void;
  onCloseReturn: () => void;
  onConfirmReturn: () => void;
  onClosePreview: () => void;
}

export function ReviewReturnDialog({
  caseItem,
  ms,
  surveyComp,
  isOpen,
  revisionReason,
  previewDocument,
  onSetRevisionReason,
  onCloseReturn,
  onConfirmReturn,
  onClosePreview,
}: ReviewReturnDialogProps) {
  const missingCount = surveyComp.missingItems.length;

  return (
    <>
      {previewDocument && (
        <ModalPortal>
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="font-bold text-sm text-slate-900">{previewDocument.title}</span>
              <button
                type="button"
                onClick={onClosePreview}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
                aria-label="إغلاق المعاينة"
              >
                <X size={18} />
              </button>
            </div>
            <div className="h-64 bg-slate-50 rounded-xl border border-dashed border-slate-300 flex flex-col items-center justify-center p-6 text-center space-y-2">
              <FileCheck size={48} className="text-slate-400" />
              <span className="text-xs font-bold text-slate-800">{previewDocument.fileName}</span>
              <span className="text-[11px] text-slate-500">تم التأكد من صحة المستند المرفق</span>
            </div>
            <button
              type="button"
              onClick={onClosePreview}
              className="w-full py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
            >
              إغلاق المعاينة
            </button>
            </div>
          </div>
        </ModalPortal>
      )}

      {isOpen && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs font-sans"
            dir="rtl"
          >
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-50 border-b border-slate-200 px-5 sm:px-6 py-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-bold text-slate-800 leading-tight">
                  إعادة لاستكمال البيانات
                </h3>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5 flex-wrap">
                  <span className="font-semibold text-slate-700">
                    {caseItem.primaryName || caseItem.fullName}
                  </span>
                  <span className="tabular-nums">({caseItem.code})</span>
                  <span>·</span>
                  <span>
                    الباحث:{' '}
                    <strong className="text-slate-700">
                      {ms.section1.caseManagerName || caseItem.assignedResearcher || 'غير محدد'}
                    </strong>
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseReturn}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer shrink-0"
                aria-label="إغلاق النافذة"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <p className="text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200/80 px-3.5 py-2.5 leading-relaxed">
                بمجرد التأكيد، ستنتقل حالة الملف إلى «استكمال البيانات» وتظهر لدى الباحث الميداني لاستيفاء النواقص المطلوبة.
              </p>

              {missingCount > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700">
                    <span>النواقص المكتشفة ({missingCount}):</span>
                    <button
                      type="button"
                      onClick={() =>
                        onSetRevisionReason(
                          `يرجى استكمال وتعديل نواقص البحث الميداني:\n- ${surveyComp.missingItems.join('\n- ')}`
                        )
                      }
                      className="text-[var(--brand-primary)] hover:underline text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      إدراج الكل في الملاحظات
                    </button>
                  </div>
                  <ul className="max-h-32 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg text-[11px] bg-slate-50/70">
                    {surveyComp.missingItems.map((item, idx) => (
                      <li key={idx} className="px-3 py-1.5 text-slate-700">
                        <span className="text-slate-400 tabular-nums ml-1">{idx + 1}.</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  الملاحظات والنواقص المطلوب استكمالها:
                </label>
                <textarea
                  rows={4}
                  value={revisionReason}
                  onChange={(e) => onSetRevisionReason(e.target.value)}
                  placeholder="اكتب التوجيهات والنواقص المطلوب استكمالها من الباحث..."
                  className="w-full p-3 text-xs bg-white border border-slate-200 rounded-xl font-medium focus:outline-hidden focus:ring-2 focus:ring-[var(--brand-primary)]/15 focus:border-[var(--brand-primary)] transition-all leading-relaxed"
                />
              </div>
            </div>

            <div className="bg-slate-50 px-5 sm:px-6 py-3.5 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onCloseReturn}
                className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold rounded-lg text-xs transition-colors cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={onConfirmReturn}
                disabled={!revisionReason.trim()}
                className="px-5 py-2 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <RotateCcw size={14} />
                <span>تأكيد الإعادة لاستكمال البيانات</span>
              </button>
            </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
}
