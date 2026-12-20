'use client';

import React from 'react';
import {
  FileText,
  MessageSquareText,
  ClipboardCheck,
  Lock,
} from 'lucide-react';
import type { BeneficiaryCase, CaseNote } from '@/types';
import { normalizeCaseStatus } from '@/lib/case-status';
import { ResearcherVoicePlayer } from '@/components/common/researcher-voice-player';
import { OverviewHousingCard } from './overview-housing-card';
import { OverviewFollowUpCard } from './overview-followup-card';

interface TabOverviewProps {
  currentCase: BeneficiaryCase;
  latestNote: CaseNote | null;
  activityCount: number;
  canViewPII: boolean;
  isResearcherPOV: boolean;
  onOpenReassignDialog: () => void;
  onOpenActivity: () => void;
}

export function TabOverview({
  currentCase,
  latestNote,
  activityCount,
  canViewPII,
  isResearcherPOV,
  onOpenReassignDialog,
  onOpenActivity,
}: TabOverviewProps) {
  const evalAssessment = currentCase.assessment;
  const canonicalStatus = normalizeCaseStatus(currentCase.status, currentCase.isVisitOverdue);
  const summaryText = (
    evalAssessment?.caseSummary ||
    currentCase.caseSummary ||
    currentCase.notes ||
    ''
  ).trim();

  const assistanceTypeLabel =
    evalAssessment?.assistanceType ||
    (currentCase.recommendedAssistanceType?.includes('عينية') ? 'عينية' : 'مادية');
  const payoutScheduleLabel =
    assistanceTypeLabel === 'عينية'
      ? 'حسب الاحتياج العيني'
      : evalAssessment?.cashFrequency || 'بشكل دوري';
  const proposedAmount =
    evalAssessment?.estimatedAmount ??
    currentCase.recommendedMonthlyAmount ??
    currentCase.financials?.estimatedAssistanceNeed ??
    0;
  const recommendationText = (
    currentCase.researcherRecommendation ||
    evalAssessment?.needDescription ||
    currentCase.researcherJustification ||
    ''
  ).trim();

  const voiceAttachment = currentCase.attachments?.find(
    (a) =>
      a.category === 'voice_memo' ||
      a.fileName.endsWith('.webm') ||
      a.fileName.endsWith('.mp3') ||
      a.fileName.endsWith('.wav')
  );
  const showVoicePlayer = Boolean(
    currentCase.voiceNoteUrl || canonicalStatus === 'pending_review' || voiceAttachment
  );

  return (
    <div className="space-y-4">
      <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-1.5">
            <FileText size={15} className="text-slate-400 shrink-0" />
            <h3 className="font-bold text-slate-800 text-sm">ملخص وصف الحالة</h3>
          </div>
          <span className="text-[11px] text-slate-500">
            أسباب الاحتياج:{' '}
            <strong className="text-slate-700 font-semibold">
              {currentCase.assistanceReasons?.length
                ? currentCase.assistanceReasons.join(' · ')
                : 'غير محدد'}
            </strong>
          </span>
        </div>

        <p className="text-slate-700 leading-relaxed whitespace-pre-line">
          {summaryText || 'لا يوجد ملخص مسجل للحالة حتى الآن.'}
        </p>
      </div>

      {/* بطاقة توصية الباحث المهذبة بنظام Key-Value */}
      <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
        <div className="flex items-center gap-1.5 pb-2 border-b border-slate-100">
          <ClipboardCheck size={15} className="text-slate-400 shrink-0" />
          <h3 className="font-bold text-slate-800 text-xs sm:text-sm">توصية الباحث</h3>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-3 text-xs">
          <div className="pb-3 sm:pb-0 sm:pe-4 space-y-0.5">
            <dt className="text-[11px] text-slate-500">نوع المساعدة</dt>
            <dd className="font-bold text-slate-800">{assistanceTypeLabel}</dd>
          </div>
          <div className="py-3 sm:py-0 border-t sm:border-t-0 sm:border-s border-slate-200/80 sm:px-4 space-y-0.5">
            <dt className="text-[11px] text-slate-500">نظام الصرف</dt>
            <dd className="font-bold text-slate-800">{payoutScheduleLabel}</dd>
          </div>
          <div className="pt-3 sm:pt-0 border-t sm:border-t-0 sm:border-s border-slate-200/80 sm:ps-4 space-y-0.5">
            <dt className="text-[11px] text-slate-500">المبلغ المقترح</dt>
            <dd className="font-bold text-[var(--brand-primary)] tabular-nums">
              {proposedAmount > 0 ? `${proposedAmount.toLocaleString('en-US')} ج.م` : 'غير محدد'}
            </dd>
          </div>
        </dl>

        <div className="pt-2.5 border-t border-slate-100 space-y-1">
          <span className="text-[11px] font-semibold text-slate-500 block">
            نص التوصية والملاحظات الميدانية
          </span>
          <p className="text-slate-700 leading-relaxed whitespace-pre-line">
            {recommendationText || 'لا توجد توصية نصية إضافية مسجلة حتى الآن.'}
          </p>
        </div>
      </div>

      {showVoicePlayer && (
        <ResearcherVoicePlayer
          audioUrl={currentCase.voiceNoteUrl || voiceAttachment?.url || null}
          durationSeconds={currentCase.voiceNoteDuration || voiceAttachment?.durationSeconds || 18}
          researcherName={currentCase.assignedResearcher}
          transcriptHint={currentCase.notes}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <OverviewHousingCard currentCase={currentCase} summaryText={summaryText} />
        <OverviewFollowUpCard
          currentCase={currentCase}
          canViewPII={canViewPII}
          isResearcherPOV={isResearcherPOV}
          onOpenReassignDialog={onOpenReassignDialog}
        />
      </div>

      {/* بطاقة مصغرة: آخر المستجدات والملاحظات */}
      <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <h4 className="font-bold text-slate-800 text-xs sm:text-sm flex items-center gap-1.5">
            <MessageSquareText size={15} className="text-slate-400 shrink-0" />
            <span>آخر المستجدات والملاحظات</span>
            {activityCount > 0 && (
              <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                ({activityCount})
              </span>
            )}
          </h4>

          <button
            type="button"
            onClick={onOpenActivity}
            className="text-xs font-semibold text-[var(--brand-primary)] hover:underline cursor-pointer whitespace-nowrap"
          >
            عرض كامل سجل المناقشة والزيارات ←
          </button>
        </div>

        {latestNote ? (
          <div className="space-y-1.5">
            <p className="text-slate-700 leading-relaxed line-clamp-3 whitespace-pre-wrap">
              {latestNote.content}
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 tabular-nums">
              <span className="font-semibold text-slate-700">{latestNote.authorName}</span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span>{latestNote.createdAt}</span>
              {latestNote.isPrivate && (
                <>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <Lock size={10} />
                    <span>خاصة بي فقط</span>
                  </span>
                </>
              )}
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500 leading-relaxed">
            لا توجد ملاحظات مسجلة حتى الآن. يمكنك إضافة ملاحظة أو مراجعة الزيارات من سجل المناقشة والمتابعة.
          </p>
        )}
      </div>
    </div>
  );
}
