'use client';

import React from 'react';
import { X, Edit3, CheckCircle2, AlertTriangle, FileCheck2 } from 'lucide-react';
import type { BeneficiaryCase } from '@/types';
import { CASE_STATUS_META, normalizeCaseStatus } from '@/lib/case-status';
import { getEffectiveCasePriorityInfo } from '@/services/scoring-engine';
import { getEffectivePayoutMethod } from '@/lib/payout-helpers';
import type { DeliveryProofPreviewTarget } from '@/components/custody/delivery-proof-modal';
import type { LedgerEntry } from './details-types';

interface DetailsHeaderProps {
  currentCase: BeneficiaryCase;
  canViewPII: boolean;
  canManageCases: boolean;
  isResearcherPOV: boolean;
  isAdmin: boolean;
  sheetSnap: 'half' | 'full';
  latestDeliveryProofEntry?: LedgerEntry;
  onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
  onSheetKeyUp: () => void;
  onSheetKeyDown: () => void;
  onClose: () => void;
  onOpenReviewApproval: () => void;
  onEditCase: () => void;
  onOpenExceptionDialog: () => void;
  onPreviewDeliveryProof: (target: DeliveryProofPreviewTarget) => void;
}

export function DetailsHeader({
  currentCase,
  canViewPII,
  canManageCases,
  isResearcherPOV,
  isAdmin,
  sheetSnap,
  latestDeliveryProofEntry,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onSheetKeyUp,
  onSheetKeyDown,
  onClose,
  onOpenReviewApproval,
  onEditCase,
  onOpenExceptionDialog,
  onPreviewDeliveryProof,
}: DetailsHeaderProps) {
  const canonicalStatus = normalizeCaseStatus(currentCase.status, currentCase.isVisitOverdue);
  const priorityInfo = getEffectiveCasePriorityInfo(currentCase);
  const isPendingApproval =
    canonicalStatus === 'pending_review' || canonicalStatus === 'needs_revision';
  const showManagerReviewBtn = canManageCases && !isResearcherPOV && isPendingApproval;

  const maskedNid = currentCase.nationalId
    ? canViewPII
      ? currentCase.nationalId
      : `${currentCase.nationalId.substring(0, 5)}*********`
    : 'بدون رقم قومي';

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
        className="sm:hidden w-full pt-3 pb-2 flex items-center justify-center shrink-0 touch-none select-none cursor-grab active:cursor-grabbing bg-slate-50"
      >
        <div className="w-12 h-1.5 bg-slate-300 rounded-full" />
      </div>

      {/* Executive Zero-Pill Header */}
      <div className="px-4 sm:px-6 pt-2 pb-4 sm:py-4 bg-slate-50 border-b border-slate-200 shrink-0 space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug break-words">
                {currentCase.primaryName || currentCase.fullName}
              </h2>
              {currentCase.secondaryName && (
                <span className="text-xs font-normal text-slate-500">
                  ({currentCase.secondaryName})
                </span>
              )}
              <span className={CASE_STATUS_META[canonicalStatus].badgeClassName}>
                {CASE_STATUS_META[canonicalStatus].label}
              </span>
            </div>

            {/* Zero-Pill Inline Metadata Separated by Dots */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
              <span>{maskedNid}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="text-slate-600">{currentCase.governorate}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="text-slate-600">{currentCase.district}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-medium text-slate-600">{currentCase.code}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className={priorityInfo.tableTextClassName}>{priorityInfo.badgeText}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {latestDeliveryProofEntry?.deliveryProof && (
              <button
                type="button"
                onClick={() =>
                  onPreviewDeliveryProof({
                    caseName: currentCase.primaryName || currentCase.fullName,
                    caseCode: currentCase.code,
                    amount: latestDeliveryProofEntry.approvedAmount,
                    batchTitle: latestDeliveryProofEntry.batchTitle,
                    researcherName: currentCase.assignedResearcher,
                    payoutMethod: getEffectivePayoutMethod(currentCase.payoutMethod),
                    walletNumber: currentCase.walletNumber,
                    proof: latestDeliveryProofEntry.deliveryProof!,
                  })
                }
                className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-[var(--brand-primary)] border border-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                title="معاينة إثبات التسليم المرفق"
              >
                <FileCheck2 size={14} className="shrink-0" />
                <span>إثبات التسليم</span>
              </button>
            )}

            {canManageCases && (
              showManagerReviewBtn ? (
                <button
                  type="button"
                  onClick={onOpenReviewApproval}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <CheckCircle2 size={14} className="shrink-0" />
                  <span>فحص واعتماد</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onEditCase}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Edit3 size={14} className="shrink-0 text-slate-400" />
                  <span>تعديل البيانات</span>
                </button>
              )
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
              aria-label="إغلاق النافذة"
            >
              <X size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Inline Exception Notice Bar */}
      {currentCase.vulnerability.incompleteDocuments && (
        <div className="px-4 sm:px-6 py-2.5 bg-slate-50 border-b border-slate-200 text-xs text-slate-600 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle size={14} className="text-slate-400 shrink-0" />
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
          </div>

          {!currentCase.vulnerability.exceptionApproved && isAdmin && (
            <button
              type="button"
              onClick={onOpenExceptionDialog}
              className="px-2.5 py-1 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white font-semibold rounded-lg transition-colors text-[11px] shrink-0 cursor-pointer whitespace-nowrap"
            >
              موافقة استثنائية
            </button>
          )}
        </div>
      )}
    </>
  );
}
