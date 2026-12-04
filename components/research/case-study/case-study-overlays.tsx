'use client';

import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HeartHandshake,
  Save,
} from 'lucide-react';
import { SURVEY_TERM_LABELS } from '@/lib/survey-constants';
import type { SubmittedSummaryData } from './types';

export interface CaseStudyStatusBannersProps {
  hasDraftAvailable: boolean;
  lastSavedTime: string | null;
  onRestoreDraft: () => void;
  onDiscardDraft: () => void;
  isSuccessSubmitted: boolean;
  adminRevisionNote: string | null;
  isRevisionBannerExpanded: boolean;
  onToggleRevisionBanner: () => void;
}

export function CaseStudyStatusBanners({
  hasDraftAvailable,
  lastSavedTime,
  onRestoreDraft,
  onDiscardDraft,
  isSuccessSubmitted,
  adminRevisionNote,
  isRevisionBannerExpanded,
  onToggleRevisionBanner,
}: CaseStudyStatusBannersProps) {
  return (
    <>
      {hasDraftAvailable && (
        <div className="px-5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs text-slate-700">
          <span className="text-[11px] font-semibold">
            توجد مسودة سابقة {lastSavedTime ? `(${lastSavedTime})` : ''}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRestoreDraft}
              className="px-2.5 py-1 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
            >
              استرجاع
            </button>
            <button
              type="button"
              onClick={onDiscardDraft}
              className="text-slate-500 hover:text-slate-800 text-[10px] font-medium cursor-pointer"
            >
              تجاهل
            </button>
          </div>
        </div>
      )}

      {!isSuccessSubmitted && adminRevisionNote && (
        <div className="px-5 py-2.5 bg-amber-50/70 border-b border-amber-200/80 text-right">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <AlertTriangle size={14} className="text-amber-700 shrink-0" />
              <span className="text-xs font-bold text-amber-950 truncate">
                مطلوب استكمال من الإدارة
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleRevisionBanner}
              className="text-[11px] font-semibold text-amber-800 hover:text-amber-950 flex items-center gap-0.5 shrink-0 cursor-pointer"
            >
              <span>{isRevisionBannerExpanded ? 'إخفاء' : 'عرض التفاصيل'}</span>
              {isRevisionBannerExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          </div>
          {isRevisionBannerExpanded && (
            <p className="mt-1.5 text-[11px] text-amber-900/90 leading-relaxed whitespace-pre-line max-h-20 overflow-y-auto pr-0.5">
              {adminRevisionNote}
            </p>
          )}
        </div>
      )}
    </>
  );
}

export interface CaseStudySuccessViewProps {
  submittedSummary: SubmittedSummaryData | null;
  visitorName: string;
  isResearcherPOV: boolean;
  onFinishAndNavigate: () => void;
}

export function CaseStudySuccessView({
  submittedSummary,
  visitorName,
  isResearcherPOV,
  onFinishAndNavigate,
}: CaseStudySuccessViewProps) {
  return (
    <div className="max-w-lg mx-auto py-4 text-center space-y-4 animate-in zoom-in-95 duration-200">
      <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-inner">
        <CheckCircle2 size={36} />
      </div>
      <div className="space-y-2">
        <h3 className="text-xl font-black text-slate-900">
          تم إرسال استمارة «بحث حالة» بنجاح
        </h3>

        <div className="px-4 py-3 bg-[var(--brand-tint)] border border-[var(--brand-primary)]/20 rounded-2xl text-center">
          <p className="text-xs sm:text-sm font-semibold text-slate-800 leading-relaxed flex items-center justify-center gap-2">
            <HeartHandshake size={16} className="text-[var(--brand-primary)] shrink-0" />
            <span>
              جزاك الله خيراً{' '}
              <span className="font-bold text-[var(--brand-primary)]">
                {submittedSummary?.researcher || visitorName || SURVEY_TERM_LABELS.defaultManagerName}
              </span>{' '}
              على جهدك الميداني المبارك، كُتب سعيك في ميزان حسناتك.
            </span>
          </p>
        </div>

        <p className="text-xs text-slate-600">
          أُحيلت الحالة إلى وضع «بانتظار المراجعة» للاعتماد المالي والإداري
        </p>
      </div>

      {submittedSummary && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-right space-y-2">
          <div className="flex justify-between items-center text-xs border-b border-slate-200/60 pb-2">
            <span className="text-slate-500">اسم الحالة:</span>
            <span className="font-bold text-slate-800">{submittedSummary.caseName}</span>
          </div>
          <div className="flex justify-between items-center text-xs border-b border-slate-200/60 pb-2">
            <span className="text-slate-500">أفراد الأسرة:</span>
            <span className="font-bold text-slate-800 tabular-nums">
              {submittedSummary.membersCount} أفراد
            </span>
          </div>
          <div className="flex justify-between items-center text-xs border-b border-slate-200/60 pb-2">
            <span className="text-slate-500">الباحث المسؤول:</span>
            <span className="font-semibold text-slate-700">{submittedSummary.researcher}</span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-500">{SURVEY_TERM_LABELS.monthlyDeficit}:</span>
            <span className="font-black text-[var(--brand-primary)] text-sm tabular-nums">
              {submittedSummary.gap.toLocaleString('en-US')} ج.م
            </span>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onFinishAndNavigate}
        className="w-full py-3.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-2xl font-bold text-xs shadow-sm transition-all cursor-pointer"
      >
        {isResearcherPOV ? 'العودة إلى حالاتي وزياراتي' : 'الانتقال لجدول الحالات والمراجعة'}
      </button>
    </div>
  );
}

export interface CaseStudyCloseConfirmModalProps {
  showCloseConfirm: boolean;
  isSuccessSubmitted: boolean;
  currentQuestion: number;
  totalQuestions: number;
  onConfirmSaveAndClose: () => void;
  onContinueEditing: () => void;
  onDiscardDraftAndClose: () => void;
}

export function CaseStudyCloseConfirmModal({
  showCloseConfirm,
  isSuccessSubmitted,
  currentQuestion,
  totalQuestions,
  onConfirmSaveAndClose,
  onContinueEditing,
  onDiscardDraftAndClose,
}: CaseStudyCloseConfirmModalProps) {
  if (!showCloseConfirm || isSuccessSubmitted) return null;

  return (
    <div
      className="absolute inset-0 z-30 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className="max-w-md w-full rounded-2xl bg-white shadow-xl border border-slate-200/80 p-6 text-center relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="absolute -top-12 left-1/2 -translate-x-1/2 w-48 h-48 bg-amber-400/10 rounded-full blur-2xl pointer-events-none"
        />

        <div className="w-12 h-12 mx-auto rounded-full bg-amber-50 border border-amber-200/60 flex items-center justify-center text-amber-600 mb-3.5 shadow-sm">
          <AlertTriangle size={22} />
        </div>

        <h4 className="font-bold text-slate-900 text-base sm:text-lg mb-1">
          هل تريد حفظ المسودة قبل الإغلاق؟
        </h4>
        <p className="text-xs sm:text-sm text-slate-500 leading-relaxed px-2 mb-6">
          وصلت إلى القسم {currentQuestion} من {totalQuestions}. عند الإغلاق سيتم الاحتفاظ ببياناتك تلقائياً لاستكمالها لاحقاً.
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onConfirmSaveAndClose}
            className="w-full h-11 rounded-xl bg-[#005756] hover:bg-[#004847] text-white font-medium shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save size={16} />
            <span>حفظ المسودة والخروج</span>
          </button>

          <button
            type="button"
            onClick={onContinueEditing}
            className="w-full h-10 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-medium transition-colors cursor-pointer flex items-center justify-center"
          >
            <span>متابعة الاستمارة</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onDiscardDraftAndClose}
          className="text-xs text-rose-500 hover:text-rose-600 transition-colors py-1 cursor-pointer font-normal mt-3 inline-block"
        >
          حذف المسودة والخروج
        </button>
      </div>
    </div>
  );
}
