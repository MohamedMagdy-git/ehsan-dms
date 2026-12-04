'use client';

import React from 'react';
import {
  CheckCircle2,
  RotateCcw,
  Eye,
  FileCheck,
  User,
  Calendar,
  Wallet,
  MapPin,
} from 'lucide-react';
import type { BeneficiaryCase } from '@/types';
import {
  calculateFieldSurveyCompleteness,
  getCoreDocumentsStats,
} from '@/lib/survey-completeness';
import { getEffectiveCasePriorityInfo } from '@/services/scoring-engine';
import { ResearcherVoicePlayer } from '@/components/common/researcher-voice-player';
import { CASE_STATUS_META, normalizeCaseStatus } from '@/lib/case-status';
import { CircularProgressGauge } from './review-progress-gauge';

interface ReviewCardsListProps {
  cases: BeneficiaryCase[];
  hiddenOnDesktop: boolean;
  onInspect: (c: BeneficiaryCase, action: 'none' | 'return' | 'approve') => void;
}

export function ReviewCardsList({
  cases,
  hiddenOnDesktop,
  onInspect,
}: ReviewCardsListProps) {
  return (
    <div className={`space-y-4 ${hiddenOnDesktop ? 'lg:hidden' : 'block'}`}>
      {cases.map((c) => {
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

        return (
          <div
            key={c.id}
            className="bg-white rounded-xl border border-slate-200/80 shadow-none p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 sm:gap-5">
              <div className="flex-1 flex flex-col md:flex-row md:items-center md:justify-between gap-4 sm:gap-5">
                <div className="w-full md:w-auto md:max-w-xs lg:max-w-sm xl:max-w-none xl:flex-1 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <span className="font-semibold text-slate-500 tabular-nums">{c.code}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className={`tabular-nums ${priorityInfo.tableTextClassName}`}>
                      {priorityInfo.badgeText}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className={CASE_STATUS_META[canonicalStatus].badgeClassName}>
                      {CASE_STATUS_META[canonicalStatus].label}
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {checklist.completenessPercentage}%
                    </span>
                    {isFullyReady && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-[var(--brand-primary)] font-semibold">
                          جاهزة للاعتماد
                        </span>
                      </>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <h3
                        onClick={() => onInspect(c, 'none')}
                        className="text-base sm:text-lg font-bold text-slate-900 hover:text-[var(--brand-primary)] transition-colors cursor-pointer"
                      >
                        {c.primaryName || c.fullName}
                      </h3>
                      {c.secondaryName && (
                        <span className="text-xs text-slate-500 font-normal">
                          ({c.secondaryName})
                        </span>
                      )}
                      {c.nationalId && (
                        <span className="text-xs text-slate-400 tabular-nums">
                          · {c.nationalId}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 text-slate-600">
                        <MapPin size={13} className="text-slate-400 shrink-0" />
                        <span>{c.governorate} · {c.district}</span>
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-slate-600">
                        <User size={13} className="text-slate-400 shrink-0" />
                        <span>
                          الباحث:{' '}
                          <strong className="font-semibold text-slate-700">
                            {c.assignedResearcher || 'غير معين'}
                          </strong>
                        </span>
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums text-slate-500">
                        <Calendar size={13} className="text-slate-400 shrink-0" />
                        <span>{c.lastVisitDate || c.registrationDate}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="w-full md:w-auto flex flex-col sm:flex-row md:flex-col lg:flex-row items-stretch sm:items-center md:items-stretch lg:items-center gap-2.5 shrink-0">
                  <div className="w-full sm:w-auto sm:flex-1 md:w-auto px-4 py-3 rounded-xl bg-slate-50/80 border border-slate-200/70 md:min-w-[185px] xl:min-w-[200px]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-500">العجز الشهري المحسوب</span>
                      <Wallet size={14} className="text-slate-400 shrink-0" />
                    </div>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
                        {(c.financials?.netFinancialGap || 0).toLocaleString('en-US')}
                      </span>
                      <span className="text-xs font-medium text-slate-500">ج.م/شهر</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      <span>دخل: {(c.financials?.directIncome || 0).toLocaleString('en-US')}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        مصاريف:{' '}
                        {(
                          (c.financials?.basicExpenses || 0) +
                          (c.financials?.medicalExpenses || 0)
                        ).toLocaleString('en-US')}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 shrink-0">
                    <div className="px-3.5 py-3 rounded-xl bg-slate-50/80 border border-slate-200/70 flex items-center gap-3 sm:min-w-[165px]">
                      <CircularProgressGauge
                        percentage={checklist.completenessPercentage}
                        colorClass={
                          checklist.missingCount === 0
                            ? 'text-[var(--brand-primary)]'
                            : 'text-slate-500'
                        }
                      />
                      <div className="space-y-0.5">
                        <span className="text-[11px] font-medium text-slate-500 block">
                          اكتمال الاستمارة
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-slate-800 block tabular-nums">
                          {checklist.completedFields}/{checklist.totalFields}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500 block">
                          {checklist.missingCount === 0 ? 'مكتمل' : `${checklist.missingCount} ناقص`}
                        </span>
                      </div>
                    </div>

                    <div className="px-3.5 py-3 rounded-xl bg-slate-50/80 border border-slate-200/70 flex flex-col justify-center gap-1.5 sm:min-w-[130px]">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-medium text-slate-600 flex items-center gap-1">
                          <FileCheck size={13} className="text-slate-400 shrink-0" />
                          <span>الأوراق</span>
                        </span>
                        <span className="font-bold text-slate-800 tabular-nums text-xs">
                          {docStats.completed}/{docStats.total}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${docStats.percentage}%` }}
                          className={`h-full rounded-full transition-all duration-500 ${
                            docStats.isComplete ? 'bg-[var(--brand-primary)]' : 'bg-slate-500'
                          }`}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-slate-500">
                        {docStats.isComplete ? 'الأوراق كاملة' : 'ناقص ورق'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="w-full xl:w-[205px] flex items-center gap-2 pt-3.5 md:pt-4 xl:pt-0 border-t xl:border-t-0 border-slate-100 justify-end xl:flex-col xl:items-stretch xl:justify-center shrink-0">
                <button
                  type="button"
                  onClick={() => onInspect(c, isFullyReady ? 'approve' : 'none')}
                  className="flex-1 xl:flex-initial min-h-[42px] py-2.5 px-4 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isFullyReady ? <CheckCircle2 size={15} /> : <Eye size={15} />}
                  <span>{isFullyReady ? 'اعتماد الحالة' : 'فحص واعتماد'}</span>
                </button>

                {isFullyReady || isNeedsRevision ? (
                  <button
                    type="button"
                    onClick={() => onInspect(c, 'none')}
                    className="flex-1 xl:flex-initial min-h-[42px] py-2.5 px-4 bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Eye size={14} className="text-slate-400 shrink-0" />
                    <span>عرض التقرير</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onInspect(c, 'return')}
                    className="flex-1 xl:flex-initial min-h-[42px] py-2.5 px-3.5 bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw size={14} className="text-slate-400 shrink-0" />
                    <span>إعادة لاستكمال البيانات</span>
                  </button>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <ResearcherVoicePlayer
                audioUrl={c.voiceNoteUrl || voiceAttachment?.url || null}
                durationSeconds={c.voiceNoteDuration || voiceAttachment?.durationSeconds || 18}
                researcherName={c.assignedResearcher}
                transcriptHint={c.notes}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
