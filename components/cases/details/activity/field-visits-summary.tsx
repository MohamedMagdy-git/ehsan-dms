'use client';

import React, { useMemo } from 'react';
import { MapPin } from 'lucide-react';
import type { FieldVisit } from '@/types';

interface FieldVisitsSummaryProps {
  caseVisits: FieldVisit[];
}

function getVisitStatusMeta(status: FieldVisit['status']) {
  if (status === 'completed') {
    return { label: 'زيارة مكتملة', className: 'text-[var(--brand-primary)] font-semibold' };
  }
  if (status === 'scheduled') {
    return { label: 'زيارة مجدولة', className: 'text-slate-600 font-semibold' };
  }
  return { label: 'زيارة متأخرة', className: 'text-amber-700 font-semibold' };
}

export function FieldVisitsSummary({ caseVisits }: FieldVisitsSummaryProps) {
  const sortedVisits = useMemo(
    () => [...caseVisits].sort((a, b) => b.visitDate.localeCompare(a.visitDate)),
    [caseVisits]
  );

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
        <h3 className="font-bold text-slate-800 text-xs sm:text-sm flex items-center gap-1.5">
          <MapPin size={15} className="text-slate-400 shrink-0" />
          <span>سجل الزيارات الميدانية</span>
        </h3>
        <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
          {sortedVisits.length} {sortedVisits.length === 1 ? 'زيارة' : 'زيارات'}
        </span>
      </div>

      {sortedVisits.length === 0 ? (
        <p className="text-xs text-slate-400 py-1">
          لا توجد زيارات ميدانية مسجلة حتى الآن لهذا الملف.
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {sortedVisits.map((visit) => {
            const statusMeta = getVisitStatusMeta(visit.status);
            return (
              <div key={visit.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-slate-600">
                    <span className="font-bold text-slate-800">{visit.researcherName}</span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="tabular-nums text-slate-500">{visit.visitDate}</span>
                  </div>
                  <span className={`text-[11px] ${statusMeta.className}`}>{statusMeta.label}</span>
                </div>

                <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                  {visit.observations || 'تم توثيق الزيارة الميدانية.'}
                </p>

                {visit.recommendedChanges && (
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    التوصية الميدانية: {visit.recommendedChanges}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
