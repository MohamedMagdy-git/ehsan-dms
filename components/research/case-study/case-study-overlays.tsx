'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  HeartHandshake,
  RotateCcw,
  Save,
  WifiOff,
} from 'lucide-react';
import { SURVEY_TERM_LABELS } from '@/lib/survey-constants';
import type { SubmittedSummaryData } from './types';

export interface CaseStudyStatusBannersProps {
  hasRestoredDraftBanner: boolean;
  restoredDraftTime: string | null;
  onResetDraftToEmpty: () => void;
  onDismissRestoredBanner: () => void;
  isSuccessSubmitted: boolean;
  adminRevisionNote: string | null;
  isRevisionBannerExpanded: boolean;
  onToggleRevisionBanner: () => void;
}

export function CaseStudyStatusBanners({
  hasRestoredDraftBanner,
  restoredDraftTime,
  onResetDraftToEmpty,
  onDismissRestoredBanner,
  isSuccessSubmitted,
  adminRevisionNote,
  isRevisionBannerExpanded,
  onToggleRevisionBanner,
}: CaseStudyStatusBannersProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);

  return (
    <>
      {!isSuccessSubmitted && hasRestoredDraftBanner && (
        <div
          role="status"
          className="px-4 py-2 bg-[#005756]/[0.05] border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Clock size={14} className="text-[#005756] shrink-0" />
            <span className="font-semibold text-slate-800">
              تم استرجاع مسودة محفوظة تلقائياً
            </span>
            {restoredDraftTime && (
              <span className="text-[11px] text-slate-500 tabular-nums">
                ({restoredDraftTime})
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {confirmingReset ? (
              <>
                <span className="text-[11px] font-medium text-slate-700">
                  تأكيد حذف المسودة؟
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingReset(false);
                    onResetDraftToEmpty();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#005756] hover:bg-[#004746] text-white text-[11px] font-semibold cursor-pointer transition-colors"
                >
                  تأكيد الحذف
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 text-[11px] font-medium cursor-pointer transition-colors"
                >
                  تراجع
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-semibold cursor-pointer transition-colors"
                >
                  <RotateCcw size={12} className="text-slate-500 shrink-0" />
                  <span>حذف المسودة والبدء من جديد</span>
                </button>
                <button
                  type="button"
                  onClick={onDismissRestoredBanner}
                  className="text-slate-400 hover:text-slate-600 text-[11px] font-medium px-1 cursor-pointer transition-colors"
                >
                  إخفاء
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {!isSuccessSubmitted && adminRevisionNote && (
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-right">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <AlertTriangle size={14} className="text-[#005756] shrink-0" />
              <span className="text-xs font-bold text-slate-800 truncate">
                ملاحظات مطلوبة للمراجعة
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleRevisionBanner}
              className="text-[11px] font-semibold text-[#005756] hover:text-[#004746] flex items-center gap-0.5 shrink-0 cursor-pointer"
            >
              <span>{isRevisionBannerExpanded ? 'إخفاء' : 'عرض التفاصيل'}</span>
              {isRevisionBannerExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          </div>
          {isRevisionBannerExpanded && (
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed whitespace-pre-line max-h-20 overflow-y-auto pr-0.5">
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
  const isQueuedOffline = Boolean(submittedSummary?.queuedOffline);

  return (
    <div className="max-w-lg mx-auto py-6 text-center space-y-4">
      <div className="w-16 h-16 rounded-full bg-[#005756]/[0.08] text-[#005756] flex items-center justify-center mx-auto">
        {isQueuedOffline ? <WifiOff size={30} /> : <CheckCircle2 size={34} />}
      </div>

      <div className="space-y-2">
        <h3 className="text-lg font-bold text-slate-800">
          {isQueuedOffline
            ? 'تم حفظ الاستمارة بأمان دون اتصال'
            : 'تم إرسال استمارة دراسة الحالة بنجاح'}
        </h3>

        <div className="px-4 py-3 bg-[#005756]/[0.06] border border-[#005756]/15 rounded-2xl text-center">
          <p className="text-xs sm:text-sm font-semibold text-slate-800 leading-relaxed flex items-center justify-center gap-2">
            <HeartHandshake size={16} className="text-[#005756] shrink-0" />
            <span>
              {isQueuedOffline ? (
                'الاستمارة محفوظة بأمان وستُرسل تلقائياً فور عودة الاتصال'
              ) : (
                <>
                  جزاك الله خيراً{' '}
                  <span className="font-bold text-[#005756]">
                    {submittedSummary?.researcher ||
                      visitorName ||
                      SURVEY_TERM_LABELS.defaultManagerName}
                  </span>{' '}
                  على جهدك الميداني، كُتب سعيك في ميزان حسناتك.
                </>
              )}
            </span>
          </p>
        </div>

        <p className="text-xs text-slate-500">
          {isQueuedOffline
            ? 'يمكنك متابعة عملك الميداني بشكل طبيعي، وسيتم الرفع تلقائياً عند توفر الشبكة.'
            : 'أُحيلت الحالة إلى وضع «بانتظار المراجعة» للاعتماد المالي والإداري'}
        </p>
      </div>

      {submittedSummary && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-right space-y-2">
          <div className="flex justify-between items-center text-xs border-b border-slate-200/80 pb-2">
            <span className="text-slate-500">اسم الحالة:</span>
            <span className="font-bold text-slate-800">{submittedSummary.caseName}</span>
          </div>
          <div className="flex justify-between items-center text-xs border-b border-slate-200/80 pb-2">
            <span className="text-slate-500">أفراد الأسرة:</span>
            <span className="font-bold text-slate-800 tabular-nums">
              {submittedSummary.membersCount} أفراد
            </span>
          </div>
          <div className="flex justify-between items-center text-xs border-b border-slate-200/80 pb-2">
            <span className="text-slate-500">الباحث المسؤول:</span>
            <span className="font-semibold text-slate-700">{submittedSummary.researcher}</span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-500">{SURVEY_TERM_LABELS.monthlyDeficit}:</span>
            <span className="font-bold text-[#005756] text-sm tabular-nums">
              {submittedSummary.gap.toLocaleString('en-US')} ج.م
            </span>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onFinishAndNavigate}
        className="w-full h-12 bg-[#005756] hover:bg-[#004746] text-white rounded-2xl font-bold text-sm transition-colors cursor-pointer"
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
      className="absolute inset-0 z-30 bg-slate-900/40 flex items-center justify-center p-4"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className="bg-white rounded-3xl p-6 max-w-sm w-full border border-slate-200/80 relative overflow-hidden text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_top,rgba(0,87,86,0.14)_0%,rgba(0,87,86,0.04)_48%,transparent_75%)]"
        />

        <div className="relative z-10 mx-auto w-14 h-14 rounded-full bg-white shadow-[0_8px_24px_rgba(15,23,42,0.06)] border border-slate-100/80 flex items-center justify-center mb-4">
          <Save className="w-6 h-6 text-[#005756]" />
        </div>

        <h4 className="relative z-10 font-bold text-slate-800 text-base mb-1.5">
          هل تريد حفظ المسودة قبل الإغلاق؟
        </h4>
        <p className="relative z-10 text-xs text-slate-500 leading-relaxed px-2 mb-5">
          وصلت إلى القسم {currentQuestion} من {totalQuestions}. عند الإغلاق سيتم الاحتفاظ ببياناتك تلقائياً لاستكمالها لاحقاً.
        </p>

        <div className="relative z-10 space-y-2.5">
          <button
            type="button"
            onClick={onConfirmSaveAndClose}
            className="w-full h-12 rounded-2xl bg-[#005756] hover:bg-[#004746] text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save size={16} />
            <span>حفظ المسودة والخروج</span>
          </button>

          <button
            type="button"
            onClick={onContinueEditing}
            className="w-full h-11 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium text-sm transition-colors cursor-pointer flex items-center justify-center"
          >
            <span>متابعة الاستمارة</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onDiscardDraftAndClose}
          className="relative z-10 text-xs text-slate-500 hover:text-slate-800 transition-colors py-1.5 cursor-pointer font-medium mt-3 inline-block"
        >
          حذف المسودة والخروج
        </button>
      </div>
    </div>
  );
}
