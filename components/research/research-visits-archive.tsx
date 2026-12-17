'use client';

import React, { useRef } from 'react';
import { CalendarClock, ClipboardCheck, FileText, MapPin, Search, Volume2 } from 'lucide-react';
import { BeneficiaryCase, FieldVisit } from '@/types';
import { CASE_STATUS_META, normalizeCaseStatus } from '@/lib/case-status';
import { EmptyState } from '@/components/shared/empty-state';
import { usePagination } from '@/hooks/use-pagination';
import { DataPagination } from '@/components/shared/data-pagination';

function getVisitStatusLabel(status: FieldVisit['status']): string {
  switch (status) {
    case 'completed':
      return 'تمت الزيارة';
    case 'scheduled':
      return 'بانتظار النزول';
    case 'overdue':
      return 'متأخرة عن موعدها';
  }
}

interface ResearchVisitsArchiveProps {
  visits: FieldVisit[];
  totalVisitsCount?: number;
  cases: BeneficiaryCase[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectCase: (caseId: string) => void;
  onOpenReview: (caseId: string) => void;
}

export function ResearchVisitsArchive({
  visits,
  totalVisitsCount,
  cases,
  searchQuery,
  onSearchChange,
  onSelectCase,
  onOpenReview,
}: ResearchVisitsArchiveProps) {
  const hasNoVisitsAtAll = (totalVisitsCount ?? 0) === 0 && !searchQuery.trim();
  const listTopRef = useRef<HTMLDivElement>(null);
  const {
    page,
    pageSize,
    totalItems,
    paginatedItems: paginatedVisits,
    setPage,
    setPageSize,
  } = usePagination(visits, {
    resetKey: searchQuery.trim(),
    scrollTargetRef: listTopRef,
  });

  return (
    <div ref={listTopRef} className="space-y-4 scroll-mt-4">
      <div className="p-3 bg-white rounded-xl border border-slate-200/80 shadow-none flex items-center gap-2.5">
        <Search size={16} className="text-slate-400 shrink-0" />
        <input
          type="text"
          placeholder="دوّر في سجل الزيارات باسم الأسرة، الكود، أو الباحث..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full text-xs text-slate-800 placeholder:text-slate-400 bg-transparent focus:outline-hidden"
        />
      </div>

      {visits.length === 0 ? (
        hasNoVisitsAtAll ? (
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-none">
            <EmptyState
              icon={CalendarClock}
              title="لا توجد زيارات ميدانية مسجلة بعد"
            />
          </div>
        ) : (
          <div className="p-8 text-center bg-white rounded-xl border border-slate-200/80 shadow-none text-slate-500">
            <FileText size={28} className="mx-auto text-slate-400 mb-2" />
            <p className="font-semibold text-sm text-slate-800">مفيش زيارات مطابقة للبحث</p>
            <p className="text-xs text-slate-500 mt-1">
              جرّب تدوّر باسم تاني أو امسح كلمة البحث.
            </p>
          </div>
        )
      ) : (
        <div className="space-y-3">
          {paginatedVisits.map((v) => {
            const linkedCase = cases.find((c) => c.id === v.caseId);
            const linkedCanonicalStatus = linkedCase
              ? normalizeCaseStatus(linkedCase.status, linkedCase.isVisitOverdue)
              : null;
            const linkedStatusMeta = linkedCanonicalStatus
              ? CASE_STATUS_META[linkedCanonicalStatus]
              : null;
            const archiveReviewLabel =
              linkedCanonicalStatus === 'pending_review'
                ? 'مراجعة واعتماد'
                : 'مراجعة الاستمارة';

            return (
              <div
                key={v.id}
                className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-none space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex items-center flex-wrap gap-1.5">
                    <span className="font-bold text-slate-900 text-sm">{v.caseName}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-xs text-slate-500 tabular-nums">{v.caseCode}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-slate-500 text-xs">
                      الباحث: {v.researcherName}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    {linkedStatusMeta ? (
                      <span className={linkedStatusMeta.badgeClassName}>
                        {linkedStatusMeta.label}
                      </span>
                    ) : (
                      <span
                        className={`text-xs font-medium ${
                          v.status === 'overdue'
                            ? 'text-rose-700 font-semibold'
                            : 'text-slate-600'
                        }`}
                      >
                        {getVisitStatusLabel(v.status)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center flex-wrap gap-2 text-xs tabular-nums text-slate-500 shrink-0">
                    <span>تاريخ النزول: {v.visitDate}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span>النزول الجاي: {v.scheduledNextDate}</span>
                  </div>
                </div>

                <div className="text-xs text-slate-700 leading-relaxed">
                  <strong className="text-slate-800 font-semibold block mb-0.5">
                    ملاحظات المعاينة على الطبيعة:
                  </strong>
                  {v.observations}
                </div>

                {(v.gpsLocation || v.voiceNoteUrl) && (
                  <div className="flex items-center gap-3 flex-wrap pt-1">
                    {v.gpsLocation && (
                      <a
                        href={v.gpsLocation.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[var(--brand-primary)] hover:underline"
                      >
                        <MapPin size={13} className="text-slate-400" />
                        <span>موقع موثق على الخريطة</span>
                      </a>
                    )}
                    {v.voiceNoteUrl && (
                      <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-50/80 border border-slate-200/80 text-slate-600 text-xs font-medium">
                        <Volume2 size={13} className="text-slate-400" />
                        <span>ملاحظة صوتية مسجلة</span>
                        <audio src={v.voiceNoteUrl} controls className="h-6 w-32" />
                      </div>
                    )}
                  </div>
                )}

                <div className="text-xs bg-slate-50/80 p-3 rounded-lg border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <span className="text-slate-600 whitespace-pre-line leading-relaxed">
                    <strong className="text-slate-800 font-semibold">توصية الباحث:</strong>{' '}
                    {v.recommendedChanges}
                  </span>
                  <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-center">
                    {linkedCase && (
                      <button
                        type="button"
                        onClick={() => onOpenReview(linkedCase.id)}
                        className="border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400 text-xs font-medium rounded-xl px-3 py-2 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                        <span>{archiveReviewLabel}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectCase(v.caseId)}
                      className="text-slate-500 hover:text-slate-800 hover:bg-slate-100/80 text-xs font-medium rounded-xl px-2.5 py-2 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      عرض الملف
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          <DataPagination
            page={page}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            variant="standalone"
          />
        </div>
      )}
    </div>
  );
}
