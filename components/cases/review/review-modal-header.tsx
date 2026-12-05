'use client';

import React from 'react';
import { motion } from 'motion/react';
import { X, LayoutList, ClipboardList } from 'lucide-react';
import type { BeneficiaryCase, PriorityLevel, UnifiedMobileSurveyData } from '@/types';
import { CASE_STATUS_META, normalizeCaseStatus } from '@/lib/case-status';

interface ReviewModalHeaderProps {
  caseItem: BeneficiaryCase;
  ms: UnifiedMobileSurveyData;
  activeTab: 'summary' | 'full_survey';
  totalFields: number;
  missingCount: number;
  prefersReducedMotion: boolean | null;
  onSelectTab: (tab: 'summary' | 'full_survey') => void;
  onClose: () => void;
}

function getPriorityMeta(priority: PriorityLevel, rating?: 1 | 2 | 3 | 4 | 5 | null) {
  if (rating === 5 || priority === 'critical') {
    return { label: 'أولوية حرجة جداً (5)', textCls: 'text-rose-700 font-semibold' };
  }
  if (rating === 4 || priority === 'high') {
    return { label: 'أولوية عاجلة (4)', textCls: 'text-slate-700 font-semibold' };
  }
  if (rating === 3 || priority === 'medium') {
    return { label: 'أولوية متوسطة (3)', textCls: 'text-slate-600 font-medium' };
  }
  return { label: `أولوية مستقرة (${rating || 2})`, textCls: 'text-slate-500 font-medium' };
}

export function ReviewModalHeader({
  caseItem,
  ms,
  activeTab,
  totalFields,
  missingCount,
  prefersReducedMotion,
  onSelectTab,
  onClose,
}: ReviewModalHeaderProps) {
  const canonicalStatus = normalizeCaseStatus(caseItem.status, caseItem.isVisitOverdue);
  const priorityMeta = getPriorityMeta(caseItem.priority, ms.section6.priorityRating);

  return (
    <>
      <div className="bg-slate-50 border-b border-slate-200/80 px-4 sm:px-6 py-3.5 sm:py-4 flex items-start sm:items-center justify-between shrink-0 gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
              {ms.section2.fullName || caseItem.primaryName || caseItem.fullName}
            </h2>
            {caseItem.secondaryName && (
              <span className="text-xs text-slate-500 font-normal">({caseItem.secondaryName})</span>
            )}
            <span className={CASE_STATUS_META[canonicalStatus].badgeClassName}>
              {CASE_STATUS_META[canonicalStatus].label}
            </span>
          </div>
          <p className="text-xs text-slate-500 flex items-center gap-x-2 gap-y-1 mt-1 flex-wrap tabular-nums">
            <span>{caseItem.code}</span>
            <span aria-hidden="true">·</span>
            <span>مسؤول الحالة: {ms.section1.caseManagerName || caseItem.assignedResearcher || 'غير محدد'}</span>
            {ms.section1.visitorName && (
              <>
                <span aria-hidden="true">·</span>
                <span>الزائر: {ms.section1.visitorName}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>
              تاريخ الزيارة: {ms.section1.visitDate || caseItem.lastVisitDate || caseItem.registrationDate}
            </span>
            <span aria-hidden="true">·</span>
            <span className={priorityMeta.textCls}>{priorityMeta.label}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer shrink-0"
          aria-label="إغلاق النافذة"
        >
          <X size={20} />
        </button>
      </div>

      {/* 2-Tab Bar */}
      <div
        className="bg-white border-b border-slate-200/80 px-4 sm:px-6 shrink-0 flex items-center gap-5 sm:gap-6 overflow-x-auto"
        role="tablist"
        aria-label="أقسام فحص التقرير"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'summary'}
          onClick={() => onSelectTab('summary')}
          className={`relative py-3 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'summary' ? 'text-[var(--brand-primary)]' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <LayoutList
            size={14}
            className={activeTab === 'summary' ? 'text-[var(--brand-primary)]' : 'text-slate-400'}
          />
          <span>الملخص التنفيذي</span>
          {activeTab === 'summary' && (
            <motion.span
              layoutId="review-modal-tab-indicator"
              initial={false}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 420, damping: 34 }
              }
              className="absolute bottom-0 inset-x-0 h-0.5 bg-[var(--brand-primary)] rounded-full"
            />
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'full_survey'}
          onClick={() => onSelectTab('full_survey')}
          className={`relative py-3 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
            activeTab === 'full_survey'
              ? 'text-[var(--brand-primary)]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <ClipboardList
            size={14}
            className={activeTab === 'full_survey' ? 'text-[var(--brand-primary)]' : 'text-slate-400'}
          />
          <span>كامل الاستمارة ({totalFields} بند)</span>
          {missingCount > 0 && (
            <span className="text-[11px] font-semibold text-amber-700">
              · {missingCount} ناقص
            </span>
          )}
          {activeTab === 'full_survey' && (
            <motion.span
              layoutId="review-modal-tab-indicator"
              initial={false}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 420, damping: 34 }
              }
              className="absolute bottom-0 inset-x-0 h-0.5 bg-[var(--brand-primary)] rounded-full"
            />
          )}
        </button>
      </div>
    </>
  );
}
