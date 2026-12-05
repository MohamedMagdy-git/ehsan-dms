'use client';

import React from 'react';
import { CheckCircle2, RotateCcw, Eye } from 'lucide-react';
import type { BeneficiaryCase } from '@/types';
import {
  calculateFieldSurveyCompleteness,
  getCoreDocumentsStats,
} from '@/lib/survey-completeness';
import { getEffectiveCasePriorityInfo } from '@/services/scoring-engine';
import { ResearcherVoicePlayer } from '@/components/common/researcher-voice-player';
import { CASE_STATUS_META, normalizeCaseStatus } from '@/lib/case-status';

interface ReviewCaseCardProps {
  caseItem: BeneficiaryCase;
  onInspect: (c: BeneficiaryCase, action: 'none' | 'return' | 'approve') => void;
}

export function ReviewCaseCard({ caseItem: c, onInspect }: ReviewCaseCardProps) {
  const priorityInfo = getEffectiveCasePriorityInfo(c);
  const canonicalStatus = normalizeCaseStatus(c.status, c.isVisitOverdue);
  const isNeedsRevision = canonicalStatus === 'needs_revision';
  const docStats = getCoreDocumentsStats(c);
  const checklist = calculateFieldSurveyCompleteness(c);
  const isFullyReady = checklist.missingCount === 0 && !isNeedsRevision;

  const voiceAttachment = c.attachments?.find(
    (a) =>
      a.category === 'voice_memo' ||
      a.fileName.endsWith('.webm') ||
      a.fileName.endsWith('.mp3') ||
      a.fileName.endsWith('.wav')
  );

  const totalExpenses =
    (c.financials?.basicExpenses || 0) + (c.financials?.medicalExpenses || 0);

  return (
    <article className="bg-white rounded-2xl border border-slate-200/80 shadow-none p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-slate-300/90 transition-colors">
      <div className="space-y-4">
        {/* 1. Identity & Status Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <h3
                onClick={() => onInspect(c, 'none')}
                className="text-[15px] sm:text-base font-bold text-slate-900 hover:text-[var(--brand-primary)] transition-colors cursor-pointer leading-snug"
              >
                {c.primaryName || c.fullName}
              </h3>
              {c.secondaryName && (
                <span className="text-xs text-slate-400 font-normal">
                  ({c.secondaryName})
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500">
              <span className="font-mono tabular-nums text-slate-500">{c.code}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="text-slate-600 font-medium">
                {c.assignedResearcher || 'غير معين'}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="truncate">
                {c.governorate} - {c.district}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="tabular-nums text-slate-400">
                {c.lastVisitDate || c.registrationDate}
              </span>
            </div>
          </div>

          <div className="shrink-0 flex flex-col items-end gap-1 text-left">
            <span className={CASE_STATUS_META[canonicalStatus].badgeClassName}>
              {CASE_STATUS_META[canonicalStatus].label}
            </span>
            <span className={`text-[11px] tabular-nums ${priorityInfo.tableTextClassName}`}>
              {priorityInfo.badgeText}
            </span>
          </div>
        </div>

        {/* 2. Borderless Unified Metrics Strip */}
        <div className="grid grid-cols-[1fr_1px_1fr_1px_1fr] items-center py-2.5 border-y border-slate-100">
          <div className="px-2 flex flex-col items-center justify-center text-center gap-0.5 min-w-0">
            <span className="text-[11px] text-slate-400">العجز الشهري</span>
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-sm sm:text-base font-bold text-slate-900 tabular-nums">
                {(c.financials?.netFinancialGap || 0).toLocaleString('en-US')}
              </span>
              <span className="text-[10.5px] font-medium text-slate-500">ج.م</span>
            </div>
            <span className="text-[10.5px] text-slate-400 tabular-nums truncate max-w-full">
              مصاريف {totalExpenses.toLocaleString('en-US')}
            </span>
          </div>

          <span aria-hidden="true" className="w-px h-9 bg-slate-100 self-center" />

          <div className="px-2 flex flex-col items-center justify-center text-center gap-0.5 min-w-0">
            <span className="text-[11px] text-slate-400">الاستمارة</span>
            <div className="flex items-baseline justify-center gap-1">
              <span
                className={`text-sm sm:text-base font-bold tabular-nums ${
                  checklist.missingCount === 0
                    ? 'text-[var(--brand-primary)]'
                    : 'text-slate-900'
                }`}
              >
                {checklist.completenessPercentage}%
              </span>
              <span className="text-[10.5px] text-slate-400 tabular-nums">
                ({checklist.completedFields}/{checklist.totalFields})
              </span>
            </div>
            <span className="text-[10.5px] text-slate-400 truncate max-w-full">
              {checklist.missingCount === 0 ? 'مكتملة' : `${checklist.missingCount} ناقص`}
            </span>
          </div>

          <span aria-hidden="true" className="w-px h-9 bg-slate-100 self-center" />

          <div className="px-2 flex flex-col items-center justify-center text-center gap-0.5 min-w-0">
            <span className="text-[11px] text-slate-400">الأوراق</span>
            <span
              className={`text-sm sm:text-base font-bold tabular-nums ${
                docStats.isComplete ? 'text-[var(--brand-primary)]' : 'text-slate-900'
              }`}
            >
              {docStats.completed}/{docStats.total}
            </span>
            <span className="text-[10.5px] text-slate-400 truncate max-w-full">
              {docStats.isComplete ? 'مستوفاة' : 'ناقص ورق'}
            </span>
          </div>
        </div>

        {/* 3. Integrated Minimal Voice Waveform (no outer box) */}
        <ResearcherVoicePlayer
          variant="minimal"
          audioUrl={c.voiceNoteUrl || voiceAttachment?.url || null}
          durationSeconds={c.voiceNoteDuration || voiceAttachment?.durationSeconds || 18}
          researcherName={c.assignedResearcher}
          transcriptHint={c.notes}
        />
      </div>

      {/* 4. Unified Decision Footer */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <span
          className={`text-[11px] font-medium ${
            isFullyReady
              ? 'text-[var(--brand-primary)] font-semibold'
              : isNeedsRevision
                ? 'text-amber-700'
                : 'text-slate-500'
          }`}
        >
          {isFullyReady
            ? 'جاهزة للاعتماد'
            : isNeedsRevision
              ? 'بانتظار استكمال الباحث'
              : 'بحاجة لمراجعة'}
        </span>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onInspect(c, isFullyReady ? 'approve' : 'none')}
            className="min-h-[38px] py-2 px-3.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-xl font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            {isFullyReady ? <CheckCircle2 size={14} /> : <Eye size={14} />}
            <span>{isFullyReady ? 'اعتماد الحالة' : 'فحص واعتماد'}</span>
          </button>

          {isFullyReady || isNeedsRevision ? (
            <button
              type="button"
              onClick={() => onInspect(c, 'none')}
              className="min-h-[38px] py-2 px-3 bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 rounded-xl font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Eye size={13} className="text-slate-400 shrink-0" />
              <span>عرض التقرير</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onInspect(c, 'return')}
              className="min-h-[38px] py-2 px-3 bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 rounded-xl font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw size={13} className="text-slate-400 shrink-0" />
              <span>إعادة للاستكمال</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
