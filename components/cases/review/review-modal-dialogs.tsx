'use client';

import React from 'react';
import { RotateCcw, CheckCircle2, Ban } from 'lucide-react';
import type { BeneficiaryCase, UnifiedMobileSurveyData } from '@/types';
import type { SurveyCompletenessResult } from '@/lib/survey-completeness';
import { ReviewReturnDialog } from './review-return-dialog';

interface ReviewModalDialogsProps {
  caseItem: BeneficiaryCase;
  ms: UnifiedMobileSurveyData;
  surveyComp: SurveyCompletenessResult;
  activeAction: 'none' | 'approve' | 'return' | 'reject';
  approvalNotes: string;
  revisionReason: string;
  rejectionReason: string;
  previewDocument: { title: string; fileName: string } | null;
  onSetActiveAction: (action: 'none' | 'approve' | 'return' | 'reject') => void;
  onSetApprovalNotes: (val: string) => void;
  onSetRevisionReason: (val: string) => void;
  onSetRejectionReason: (val: string) => void;
  onClosePreview: () => void;
  onConfirmApprove: () => void;
  onConfirmReturn: () => void;
  onConfirmReject: () => void;
}

export function ReviewModalDialogs({
  caseItem,
  ms,
  surveyComp,
  activeAction,
  approvalNotes,
  revisionReason,
  rejectionReason,
  previewDocument,
  onSetActiveAction,
  onSetApprovalNotes,
  onSetRevisionReason,
  onSetRejectionReason,
  onClosePreview,
  onConfirmApprove,
  onConfirmReturn,
  onConfirmReject,
}: ReviewModalDialogsProps) {
  return (
    <>
      <ReviewReturnDialog
        caseItem={caseItem}
        ms={ms}
        surveyComp={surveyComp}
        isOpen={activeAction === 'return'}
        revisionReason={revisionReason}
        previewDocument={previewDocument}
        onSetRevisionReason={onSetRevisionReason}
        onCloseReturn={() => onSetActiveAction('none')}
        onConfirmReturn={onConfirmReturn}
        onClosePreview={onClosePreview}
      />

      {activeAction === 'approve' && (
        <div className="px-4 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200/80 shrink-0 space-y-2.5">
          <span className="text-xs font-bold text-slate-800 block">
            تأكيد اعتماد الحالة وإدراجها في كشوف الصرف
          </span>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={approvalNotes}
              onChange={(e) => onSetApprovalNotes(e.target.value)}
              placeholder="ملاحظات الاعتماد أو أي شروط (اختياري)..."
              className="flex-1 p-2.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/15"
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onConfirmApprove}
                className="flex-1 sm:flex-none px-4 py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                تأكيد الاعتماد النهائي
              </button>
              <button
                type="button"
                onClick={() => onSetActiveAction('none')}
                className="px-3.5 py-2.5 border border-slate-200 bg-white text-slate-600 rounded-lg text-xs font-semibold cursor-pointer hover:bg-slate-50"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {activeAction === 'reject' && (
        <div className="px-4 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 shrink-0 space-y-2.5">
          <div className="space-y-0.5">
            <span className="text-xs font-bold text-slate-800 block">رفض وحذف الملف</span>
            <p className="text-[11px] text-slate-500">
              سيتم تحويل حالة الملف إلى «محذوفة» مع الاحتفاظ بالسجل للأرشفة والتدقيق.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={rejectionReason}
              onChange={(e) => onSetRejectionReason(e.target.value)}
              placeholder="اكتب سبب الرفض أو عدم الاستحقاق..."
              className="flex-1 p-2.5 text-xs bg-white border border-slate-200 rounded-lg font-medium focus:outline-hidden focus:border-slate-400 focus:ring-2 focus:ring-slate-400/15"
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onConfirmReject}
                disabled={!rejectionReason.trim()}
                className="flex-1 sm:flex-none px-4 py-2.5 bg-rose-700 hover:bg-rose-800 disabled:opacity-50 text-white rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                تأكيد الرفض وحذف الملف
              </button>
              <button
                type="button"
                onClick={() => onSetActiveAction('none')}
                className="px-3.5 py-2.5 border border-slate-200 bg-white text-slate-600 rounded-lg text-xs font-semibold cursor-pointer hover:bg-slate-50"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-slate-50 px-4 sm:px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:py-3.5 border-t border-slate-200/80 shrink-0 flex flex-col sm:flex-row sm:items-center sm:gap-2">
        <button
          type="button"
          onClick={() => onSetActiveAction('approve')}
          className="w-full sm:w-auto h-10 sm:h-9 sm:px-4 bg-[#005756] text-white rounded-lg font-medium text-xs flex items-center justify-center gap-2 hover:bg-[#004746] transition-colors cursor-pointer whitespace-nowrap"
        >
          <CheckCircle2 size={15} className="shrink-0" />
          <span>اعتماد الحالة</span>
        </button>

        <div className="flex items-center gap-2 w-full mt-2 sm:mt-0 sm:flex-1 sm:justify-between">
          <button
            type="button"
            onClick={() => {
              if (surveyComp.missingItems.length > 0 && !revisionReason) {
                onSetRevisionReason(
                  `يرجى استكمال وتعديل نواقص البحث الميداني:\n- ${surveyComp.missingItems.join('\n- ')}`
                );
              }
              onSetActiveAction('return');
            }}
            className="flex-1 sm:flex-initial h-9 sm:px-3 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-none rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw size={14} className="text-slate-400 shrink-0" />
            <span>إعادة للاستكمال</span>
          </button>

          <button
            type="button"
            onClick={() => onSetActiveAction('reject')}
            className="flex-1 sm:flex-initial h-9 sm:px-3 bg-rose-50/50 border border-rose-200 text-rose-600 hover:bg-rose-100/60 shadow-none rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Ban size={14} className="shrink-0" />
            <span>رفض الملف</span>
          </button>
        </div>
      </div>
    </>
  );
}
