'use client';

import React from 'react';
import { CheckCircle2, ClipboardList, Edit3 } from 'lucide-react';

interface DetailsFooterProps {
  canManageCases: boolean;
  showManagerReviewBtn: boolean;
  showStartFieldSurveyBtn?: boolean;
  onStartFieldSurvey?: () => void;
  onOpenReviewApproval: () => void;
  onEditCase: () => void;
  onClose: () => void;
}

export function DetailsFooter({
  canManageCases,
  showManagerReviewBtn,
  showStartFieldSurveyBtn = false,
  onStartFieldSurvey,
  onOpenReviewApproval,
  onEditCase,
  onClose,
}: DetailsFooterProps) {
  return (
    <div className="px-4 sm:px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
      {canManageCases && (
        showManagerReviewBtn ? (
          <button
            type="button"
            onClick={onOpenReviewApproval}
            className="h-9 px-4 bg-[#005756] hover:bg-[#004746] text-white rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <CheckCircle2 size={14} className="shrink-0" />
            <span>فحص واعتماد</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onEditCase}
            className="h-9 px-4 bg-[#005756] hover:bg-[#004746] text-white rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Edit3 size={14} className="shrink-0" />
            <span>تعديل البيانات</span>
          </button>
        )
      )}

      {showStartFieldSurveyBtn && onStartFieldSurvey && (
        <button
          type="button"
          onClick={onStartFieldSurvey}
          className="h-9 px-4 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-none rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ClipboardList size={14} className="text-slate-400 shrink-0" />
          <span>بدء البحث الميداني</span>
        </button>
      )}

      <button
        type="button"
        onClick={onClose}
        className="h-9 px-4 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-none rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
      >
        إغلاق
      </button>
    </div>
  );
}
