'use client';

import React from 'react';
import { X, AlertTriangle, Clock } from 'lucide-react';
import type { BeneficiaryCase } from '@/types';
import { CASE_STATUS_META, normalizeCaseStatus } from '@/lib/case-status';
import { getEffectiveCasePriorityInfo } from '@/services/scoring-engine';

interface DetailsHeaderProps {
  currentCase: BeneficiaryCase;
  isAdmin: boolean;
  sheetSnap: 'half' | 'full';
  onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
  onSheetKeyUp: () => void;
  onSheetKeyDown: () => void;
  onClose: () => void;
  onOpenExceptionDialog: () => void;
}

export function DetailsHeader({
  currentCase,
  isAdmin,
  sheetSnap,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onSheetKeyUp,
  onSheetKeyDown,
  onClose,
  onOpenExceptionDialog,
}: DetailsHeaderProps) {
  const canonicalStatus = normalizeCaseStatus(currentCase.status, currentCase.isVisitOverdue);
  const isDraft = canonicalStatus === 'draft';
  const priorityInfo = getEffectiveCasePriorityInfo(currentCase);
  const locationLabel = currentCase.district || currentCase.governorate || 'غير محدد';
  const researcherLabel = currentCase.assignedResearcher || 'غير محدد';

  return (
    <>
      {/* Mobile Bottom-Sheet Interactive Drag Handle */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="اسحب الشريط لأعلى لتوسيع النافذة أو لأسفل لتصغيرها أو إغلاقها"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={sheetSnap === 'full' ? 100 : 82}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') onSheetKeyUp();
          if (e.key === 'ArrowDown') onSheetKeyDown();
        }}
        className="sm:hidden w-full pt-3 pb-1.5 flex items-center justify-center shrink-0 touch-none select-none cursor-grab active:cursor-grabbing bg-slate-50"
      >
        <div className="w-12 h-1.5 bg-slate-300 rounded-full" />
      </div>

      {/* Compact 2-Line Header */}
      <div className="px-4 sm:px-6 pt-2.5 pb-3.5 sm:py-4 bg-slate-50 border-b border-slate-200 shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            {/* Line 1: Full Case Name + Status Badge */}
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight truncate max-w-full">
                {currentCase.primaryName || currentCase.fullName}
              </h2>
              <span className={CASE_STATUS_META[canonicalStatus].badgeClassName}>
                {CASE_STATUS_META[canonicalStatus].label}
              </span>
            </div>

            {/* Line 2: Compact Dot-Separated Summary */}
            <p className="text-xs text-slate-500 tabular-nums truncate">
              <span>{currentCase.code}</span>
              <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
              <span>{locationLabel}</span>
              <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
              <span className={priorityInfo.tableTextClassName}>{priorityInfo.badgeText}</span>
              <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
              <span>{researcherLabel}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer shrink-0"
            aria-label="إغلاق النافذة"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Inline Status / Exception Notice Bar */}
      {(isDraft || currentCase.vulnerability.incompleteDocuments) && (
        <div className="px-4 sm:px-6 py-2.5 bg-slate-50 border-b border-slate-200 text-xs text-slate-600 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {isDraft ? (
              <Clock size={14} className="text-slate-400 shrink-0" />
            ) : (
              <AlertTriangle size={14} className="text-slate-400 shrink-0" />
            )}
            {isDraft ? (
              <span className="text-slate-600">
                الملف في مرحلة البحث الميداني — بانتظار إتمام الزيارة وإرسال الاستمارة من الباحث
              </span>
            ) : (
              <span className="truncate">
                <strong className="text-slate-700">مستندات الحالة غير مكتملة</strong> ·{' '}
                {currentCase.vulnerability.exceptionApproved ? (
                  <span className="text-[var(--brand-primary)] font-semibold">
                    تم اعتماد الاستثناء بواسطة {currentCase.vulnerability.exceptionApprovedBy}
                  </span>
                ) : (
                  <span className="text-slate-500">بانتظار مراجعة الإدارة أو استكمال الأوراق</span>
                )}
              </span>
            )}
          </div>

          {!isDraft && !currentCase.vulnerability.exceptionApproved && isAdmin && (
            <button
              type="button"
              onClick={onOpenExceptionDialog}
              className="px-2.5 py-1 bg-[#005756] hover:bg-[#004746] text-white font-semibold rounded-lg transition-colors text-[11px] shrink-0 cursor-pointer whitespace-nowrap"
            >
              موافقة استثنائية
            </button>
          )}
        </div>
      )}
    </>
  );
}
