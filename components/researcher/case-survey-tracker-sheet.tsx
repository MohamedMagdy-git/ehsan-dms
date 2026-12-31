'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, Check, CheckCircle2, X } from 'lucide-react';
import { formatCaseCode } from '@/lib/case-code';
import { RESEARCHER_DRAFT_EVENT } from '@/lib/researcher/offline-queue';
import type { BeneficiaryCase } from '@/types';
import type { Case } from '@/types/field-case';
import {
  computeUnifiedSurveyProgressFromBeneficiaryCase,
  computeUnifiedSurveyProgressFromCase,
} from './survey-progress-helper';
import { MobileBottomSheet } from './mobile-bottom-sheet';

export interface CaseSurveyTrackerSheetProps {
  isOpen: boolean;
  caseData: Case;
  sourceCase?: BeneficiaryCase;
  draftVersion?: number;
  headName?: string;
  caseNo?: string;
  onSelectStep: (stepIndex: number) => void;
  onClose: () => void;
}

type TrackerFilter = 'all' | 'missing';

export function CaseSurveyTrackerSheet({
  isOpen,
  caseData,
  sourceCase,
  draftVersion = 0,
  headName,
  caseNo,
  onSelectStep,
  onClose,
}: CaseSurveyTrackerSheetProps) {
  const prefersReducedMotion = useReducedMotion();
  const [filter, setFilter] = useState<TrackerFilter>('all');
  const [localDraftVersion, setLocalDraftVersion] = useState(0);

  useEffect(() => {
    const bump = () => setLocalDraftVersion((v) => v + 1);
    window.addEventListener(RESEARCHER_DRAFT_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(RESEARCHER_DRAFT_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);

  const progress = useMemo(() => {
    void draftVersion;
    void localDraftVersion;
    return sourceCase
      ? computeUnifiedSurveyProgressFromBeneficiaryCase(sourceCase, { includeLocalDraft: true })
      : computeUnifiedSurveyProgressFromCase(caseData, { includeLocalDraft: true });
  }, [caseData, sourceCase, draftVersion, localDraftVersion]);

  const visibleGroups = useMemo(() => {
    if (filter === 'all') return progress.groups;
    return progress.groups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => !item.isDone),
      }))
      .filter((group) => group.items.length > 0);
  }, [filter, progress.groups]);

  const displayName = headName?.trim() || caseData.form.head.fullName || 'غير محدد';
  const displayCode = formatCaseCode(caseNo || caseData.caseNo);

  const handleJumpToStep = (stepIndex: number) => {
    onClose();
    onSelectStep(stepIndex);
  };

  const handleContinueMissing = () => {
    const targetIndex = progress.firstMissingIndex ?? 0;
    handleJumpToStep(targetIndex);
  };

  const headerContent = (
    <header className="bg-white border-b border-slate-200 px-4 pt-1.5 pb-3.5">
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold text-slate-900 leading-tight">
            متابعة الاستمارة
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
            <span className="font-semibold text-slate-700 truncate max-w-[180px]">
              {displayName}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[11px] text-slate-500">{displayCode}</span>
          </div>
          <p className="mt-1.5 text-xs font-semibold text-[#005756] tabular-nums">
            مكتمل {progress.completedCount} من {progress.totalCount}
          </p>
        </div>

        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onClose}
          aria-label="إغلاق متابعة الاستمارة"
          className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        >
          <X size={17} aria-hidden="true" />
        </button>
      </div>

      {/* Quick Filter Pills */}
      <div
        role="tablist"
        aria-label="تصفية بنود الاستمارة"
        className="mt-3 flex items-center gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'all'}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setFilter('all')}
          className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            filter === 'all'
              ? 'bg-slate-100 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
          }`}
        >
          {filter === 'all' && (
            <motion.span
              layoutId="researcher-survey-tracker-tab-pill"
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 460, damping: 36 }
              }
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-[#005756]"
            />
          )}
          <span className="relative z-10">كل البنود ({progress.totalCount})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={filter === 'missing'}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setFilter('missing')}
          className={`relative inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
            filter === 'missing'
              ? 'bg-slate-100 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
          }`}
        >
          {filter === 'missing' && (
            <motion.span
              layoutId="researcher-survey-tracker-tab-pill"
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 460, damping: 36 }
              }
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-[#005756]"
            />
          )}
          <span className="relative z-10">الناقص فقط</span>
          <span
            className={`relative z-10 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold leading-none transition-colors ${
              filter === 'missing'
                ? 'bg-white/20 text-white'
                : 'bg-slate-200 text-slate-600'
            }`}
          >
            {progress.missingCount}
          </span>
        </button>
      </div>
    </header>
  );

  const footerContent = (
    <footer className="bg-white border-t border-slate-200 px-4 py-3">
      <button
        type="button"
        onClick={handleContinueMissing}
        className="w-full min-h-[46px] px-4 rounded-xl bg-[#005756] hover:bg-[#004746] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer"
      >
        <span>
          {progress.missingCount > 0
            ? 'استكمال النواقص في الاستمارة'
            : 'فتح الاستمارة للمراجعة والتعديل'}
        </span>
        <ArrowLeft size={16} aria-hidden="true" />
      </button>
    </footer>
  );

  return (
    <MobileBottomSheet
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="متابعة الاستمارة"
      surfaceClassName="bg-slate-50"
      bodyClassName="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3.5 space-y-4"
      header={headerContent}
      footer={footerContent}
    >
      {visibleGroups.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center space-y-2">
          <CheckCircle2 size={24} className="text-[#005756] mx-auto" aria-hidden="true" />
          <p className="text-sm font-bold text-slate-800">
            جميع بنود الاستمارة مكتملة
          </p>
          <p className="text-xs text-slate-500">
            لا توجد بنود ناقصة في هذا الملف حالياً.
          </p>
        </div>
      ) : (
        visibleGroups.map((group) => (
          <section key={group.section} className="space-y-1.5">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs font-bold text-[#005756]">
                {group.sectionNumber}. {group.section}
              </h3>
              <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                {group.doneCount} من {group.totalCount}
              </span>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden">
              {group.items.map(({ question, index, isDone }) => (
                <button
                  key={question.id}
                  type="button"
                  onClick={() => handleJumpToStep(index)}
                  className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-right hover:bg-slate-50 active:bg-slate-100/70 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full text-[11px] font-bold tabular-nums flex items-center justify-center shrink-0 ${
                        isDone
                          ? 'bg-[#005756] text-white'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {isDone ? <Check size={12} strokeWidth={2.8} /> : index + 1}
                    </span>
                    <span className="text-xs font-medium text-slate-800 leading-snug truncate">
                      {question.label}
                    </span>
                  </div>

                  {isDone ? (
                    <span className="text-[11px] font-semibold text-[#005756] shrink-0 whitespace-nowrap">
                      مكتمل
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-semibold shrink-0 whitespace-nowrap">
                      ناقص
                    </span>
                  )}
                </button>
              ))}
            </div>
          </section>
        ))
      )}
    </MobileBottomSheet>
  );
}
