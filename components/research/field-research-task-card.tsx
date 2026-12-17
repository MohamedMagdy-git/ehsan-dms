'use client';

import React from 'react';
import { BeneficiaryCase } from '@/types';
import { CASE_STATUS_META, normalizeCaseStatus } from '@/lib/case-status';
import {
  calculateFieldSurveyCompleteness,
  getCoreDocumentsStats,
} from '@/lib/survey-completeness';
import {
  ClipboardCheck,
  ClipboardList,
  FileCheck2,
  FileText,
  MapPin,
  MessageSquare,
  History,
  Calendar,
  Wallet,
  Users,
} from 'lucide-react';
import {
  formatNotesCountLabel,
  getCasePrimaryCategoryTag,
  getResearcherInitial,
  parseRevisionItems,
} from './research-notes-helpers';
import { checkVisitOverdueStatus } from '@/services/scoring-engine';

export interface FieldResearchTaskCardProps {
  caseItem: BeneficiaryCase;
  variant: 'first_visit' | 'revision' | 'overdue';
  notesCount: number;
  visitsCount: number;
  onOpenDetails: (caseId: string) => void;
  onOpenNotes: (caseId: string) => void;
  onOpenVisits?: (caseId: string) => void;
  onStartSurvey: (caseId: string) => void;
  onOpenReview: (caseId: string) => void;
}

export function FieldResearchTaskCard({
  caseItem: c,
  variant,
  notesCount,
  visitsCount,
  onOpenDetails,
  onOpenNotes,
  onOpenVisits,
  onStartSurvey,
  onOpenReview,
}: FieldResearchTaskCardProps) {
  const estimatedNeed =
    c.financials?.estimatedAssistanceNeed ||
    c.financials?.netFinancialGap ||
    0;
  const familyCount = c.householdMembers?.length || 1;
  const researcherName = c.assignedResearcher || 'مش متحدد';
  const completeness = calculateFieldSurveyCompleteness(c);
  const docStats = getCoreDocumentsStats(c);
  const completenessPercent = Math.min(100, Math.max(0, completeness.completenessPercentage));

  const statusMeta =
    variant === 'first_visit'
      ? CASE_STATUS_META.draft
      : variant === 'revision'
        ? CASE_STATUS_META.needs_revision
        : CASE_STATUS_META.needs_update;

  const primaryCtaLabel =
    variant === 'revision'
      ? 'استكمال البحث'
      : variant === 'overdue'
        ? 'تحديث الزيارة'
        : 'بدء بحث الحالة';

  const reviewCtaLabel =
    variant === 'revision' ? 'مراجعة النواقص' : 'مراجعة الاستمارة';

  const isDraftCase =
    variant === 'first_visit' ||
    normalizeCaseStatus(c.status, c.isVisitOverdue) === 'draft';

  const revisionInstruction =
    variant === 'revision'
      ? c.adminRevisionNote || c.notes?.split('\n\n')[0]
      : undefined;

  const revisionItems = parseRevisionItems(revisionInstruction);
  const primaryCategoryTag = getCasePrimaryCategoryTag(c);

  const isOverdueState =
    variant === 'overdue' ||
    c.status === 'needs_update' ||
    Boolean(c.isVisitOverdue);
  const overdueInfo =
    isOverdueState && c.lastVisitDate
      ? checkVisitOverdueStatus(c.lastVisitDate, 180)
      : null;
  const daysOverdue = overdueInfo?.daysOverdue || 0;

  return (
    <article className="p-5 bg-white rounded-2xl border border-slate-200/80 hover:border-slate-300/90 transition-colors shadow-none flex flex-col justify-between gap-4 h-full">
      <div className="space-y-3.5">
        <div>
          <div className="flex items-start justify-between gap-2.5">
            <button
              type="button"
              onClick={() => onOpenDetails(c.id)}
              className="font-bold text-base text-slate-900 hover:text-[var(--brand-primary)] transition-colors text-right cursor-pointer leading-snug min-w-0 truncate"
            >
              {c.fullName}
            </button>
            <span
              className={`${statusMeta.badgeClassName} ${
                variant === 'revision' || variant === 'overdue' ? 'border border-amber-200' : ''
              } whitespace-nowrap shrink-0`}
            >
              {statusMeta.label}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mt-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin size={13} className="text-slate-400 shrink-0" />
              <span className="truncate">
                {c.governorate} · {c.district}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 shrink-0 select-none">
              <span
                dir="ltr"
                className="font-mono text-[11px] font-medium text-slate-400 tracking-wider"
              >
                <span className="text-slate-300">#</span>
                {c.code}
              </span>
              <span className="text-slate-300 text-[10px]" aria-hidden="true">
                •
              </span>
              <span className="text-[11px] font-medium text-slate-400">
                <span className="text-slate-300">#</span>
                {primaryCategoryTag || 'كفالة شهرية'}
              </span>
            </div>
          </div>
        </div>

        <div className="px-3.5 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Wallet size={14} className="text-slate-400 shrink-0" />
              <span className="text-slate-500">الاحتياج التقديري:</span>
              <strong className="text-sm font-bold text-slate-900 tabular-nums">
                {estimatedNeed.toLocaleString('en-US')} ج.م
              </strong>
            </div>

            <span className="inline-flex items-center gap-1 text-slate-500 tabular-nums shrink-0">
              <Users size={13} className="text-slate-400 shrink-0" />
              <span>
                {familyCount} {familyCount === 1 ? 'فرد' : 'أفراد'}
              </span>
            </span>
          </div>

          <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap shrink-0">
                اكتمال الملف
              </span>
              <div
                className="h-1.5 flex-1 min-w-[56px] max-w-[104px] rounded-full bg-slate-200/80 overflow-hidden"
                role="progressbar"
                aria-label="اكتمال الملف"
                aria-valuenow={completenessPercent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  style={{ width: `${completenessPercent}%` }}
                  className="h-full rounded-full bg-[#005756] transition-all duration-300"
                />
              </div>
              <span
                className={`text-[11px] font-semibold tabular-nums shrink-0 ${
                  completenessPercent === 100 ? 'text-[#005756]' : 'text-slate-700'
                }`}
              >
                {completenessPercent}%
              </span>
            </div>

            <span
              className={`inline-flex items-center gap-1 text-[11px] tabular-nums whitespace-nowrap shrink-0 ${
                docStats.isComplete
                  ? 'text-[#005756] font-semibold'
                  : 'text-slate-500 font-medium'
              }`}
            >
              {docStats.isComplete ? (
                <FileCheck2 size={13} className="text-[#005756] shrink-0" aria-hidden="true" />
              ) : (
                <FileText size={13} className="text-slate-400 shrink-0" aria-hidden="true" />
              )}
              <span>
                الأوراق: {docStats.completed}/{docStats.total}
              </span>
            </span>
          </div>
        </div>

        {revisionItems.length > 0 && (
          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 text-xs space-y-2">
            <strong className="block text-xs font-bold text-amber-900">
              ملاحظات الإدارة لاستكمال الملف:
            </strong>
            <ul className="space-y-1.5 text-amber-900/90 leading-relaxed">
              {revisionItems.map((item, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-amber-700 font-bold select-none shrink-0">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 pt-0.5">
          <button
            type="button"
            onClick={() => onOpenNotes(c.id)}
            title="عرض سجل المناقشة والملاحظات"
            className="group inline-flex items-center gap-1.5 text-slate-500 hover:bg-slate-100/80 hover:text-[#005756] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#005756]/30 px-1.5 py-0.5 -mx-1.5 rounded-lg transition-colors duration-150 cursor-pointer tabular-nums"
          >
            <MessageSquare
              size={13}
              className="text-slate-400 group-hover:text-[#005756] transition-colors duration-150 shrink-0"
            />
            <span>{formatNotesCountLabel(notesCount)}</span>
          </button>

          <span className="text-slate-300" aria-hidden="true">·</span>

          <button
            type="button"
            onClick={() => (onOpenVisits ? onOpenVisits(c.id) : onOpenNotes(c.id))}
            title="عرض سجل الزيارات الميدانية"
            className="group inline-flex items-center gap-1.5 text-slate-500 hover:bg-slate-100/80 hover:text-[#005756] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#005756]/30 px-1.5 py-0.5 -mx-1.5 rounded-lg transition-colors duration-150 cursor-pointer tabular-nums"
          >
            <History
              size={13}
              className="text-slate-400 group-hover:text-[#005756] transition-colors duration-150 shrink-0"
            />
            <span>
              {visitsCount === 0
                ? '0 زيارات سابقة'
                : visitsCount === 1
                  ? 'زيارة سابقة واحدة'
                  : `${visitsCount} زيارات سابقة`}
            </span>
          </button>

          <span className="text-slate-300" aria-hidden="true">·</span>

          <span className="inline-flex items-center gap-1.5 tabular-nums flex-wrap">
            <Calendar size={13} className="text-slate-400 shrink-0" />
            {isOverdueState && c.lastVisitDate ? (
              <>
                <span>آخر نزول: {c.lastVisitDate}</span>
                <span className="text-slate-300" aria-hidden="true">•</span>
                <span className="bg-amber-50 text-amber-700 font-medium text-[11px] px-1.5 py-0.5 rounded border border-amber-200">
                  تجاوزت المدة ({daysOverdue} يوم تأخير)
                </span>
              </>
            ) : (
              <span>تسجيل: {c.registrationDate}</span>
            )}
          </span>

          <span className="text-slate-300" aria-hidden="true">·</span>

          <div className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
            <span
              className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200/80 text-slate-700 font-bold text-[11px] flex items-center justify-center shrink-0 select-none"
              aria-hidden="true"
            >
              {getResearcherInitial(researcherName)}
            </span>
            <div className="min-w-0 text-xs truncate">
              <span className="text-slate-400 ml-1">الباحث:</span>
              <strong className="text-slate-700 font-semibold">{researcherName}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onStartSurvey(c.id)}
          className="px-3.5 py-2 bg-[#005756] hover:bg-[#004746] text-white font-semibold rounded-xl transition-colors inline-flex items-center gap-1.5 text-xs whitespace-nowrap cursor-pointer"
        >
          <ClipboardList size={13} className="shrink-0" aria-hidden="true" />
          <span>{primaryCtaLabel}</span>
        </button>

        {!isDraftCase && (
          <button
            type="button"
            onClick={() => onOpenReview(c.id)}
            className="border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400 text-xs font-medium rounded-xl px-3 py-2 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
            <span>{reviewCtaLabel}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onOpenDetails(c.id)}
          className="text-slate-500 hover:text-slate-800 hover:bg-slate-100/80 text-xs font-medium rounded-xl px-2.5 py-2 transition-colors whitespace-nowrap cursor-pointer"
        >
          عرض الملف
        </button>
      </div>
    </article>
  );
}
