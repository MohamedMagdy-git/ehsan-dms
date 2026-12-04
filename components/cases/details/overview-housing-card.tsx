'use client';

import React from 'react';
import { Home, MapPin, ExternalLink } from 'lucide-react';
import type { BeneficiaryCase } from '@/types';

interface OverviewHousingCardProps {
  currentCase: BeneficiaryCase;
  summaryText: string;
}

export function OverviewHousingCard({
  currentCase,
  summaryText,
}: OverviewHousingCardProps) {
  const hf = currentCase.housingAndFinance;
  const monthlyRent = hf?.monthlyRent ?? 0;
  const housingDesc = (hf?.housingDescription || '').trim();
  const hasDistinctHousingDesc = Boolean(housingDesc) && housingDesc !== summaryText;

  const resolvedLat = hf?.location?.lat ?? currentCase.gpsLocation?.latitude;
  const resolvedLng = hf?.location?.lng ?? currentCase.gpsLocation?.longitude;
  const hasCoordinates = typeof resolvedLat === 'number' && typeof resolvedLng === 'number';
  const mapsUrl =
    currentCase.gpsLocation?.mapsUrl ||
    (hasCoordinates ? `https://www.google.com/maps?q=${resolvedLat},${resolvedLng}` : '');

  return (
    <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <h4 className="font-bold text-slate-800 flex items-center gap-1.5 text-xs sm:text-sm">
          <Home size={15} className="text-slate-400" />
          <span>بيانات السكن والموقع</span>
        </h4>
        {hasCoordinates && (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-[var(--brand-primary)] border border-slate-200 text-[11px] font-semibold transition-colors"
          >
            <MapPin size={12} className="shrink-0" />
            <span>الموقع على الخريطة</span>
            <ExternalLink size={11} className="shrink-0" />
          </a>
        )}
      </div>

      <dl className="divide-y divide-slate-100 text-xs">
        <div className="py-2 flex items-start justify-between gap-3">
          <dt className="text-slate-500 shrink-0">الحالة السكنية</dt>
          <dd className="font-semibold text-slate-800 text-left tabular-nums">
            {hf?.housingStatus || 'غير محدد'}
            {monthlyRent > 0 ? ` (${monthlyRent.toLocaleString('en-US')} ج.م/شهر)` : ''}
          </dd>
        </div>
        <div className="py-2 flex items-start justify-between gap-3">
          <dt className="text-slate-500 shrink-0">العنوان التفصيلي</dt>
          <dd className="font-semibold text-slate-800 text-left leading-relaxed">
            {hf?.detailedAddress ||
              `${currentCase.governorate} · ${currentCase.district} · ${currentCase.address}`}
          </dd>
        </div>
        {currentCase.directionsNote && (
          <div className="py-2 flex items-start justify-between gap-3">
            <dt className="text-slate-500 shrink-0">علامة مميزة</dt>
            <dd className="text-slate-700 text-left">{currentCase.directionsNote}</dd>
          </div>
        )}
        {hasDistinctHousingDesc && (
          <div className="pt-2 space-y-1">
            <dt className="text-slate-500 text-[11px]">معاينة السكن ميدانياً</dt>
            <dd className="text-slate-700 leading-relaxed">{housingDesc}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
