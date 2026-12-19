'use client';

import React from 'react';
import { AlertCircle, ChevronRight, Clock, MessageCircle, Phone } from 'lucide-react';
import { formatCaseCode } from '@/lib/case-code';
import { getCaseStatusMeta } from '@/lib/case-status';
import { getPriorityMeta } from '@/lib/priority';
import { getResearcherPriorityLabel } from '../case-priority-badge';
import {
  formatMembersCount,
  formatTelHref,
  formatWhatsAppUrl,
  type CaseDetailViewModel,
} from './detail-helpers';

const BRAND_ARC_PATH =
  'M232.21,1383.64C93.57,1023.47,267.89,738.16,660.45,732.71c285.91-4,636.09,28.9,721.48-420.19-306,298-599.84,90.91-966.34,191.27-448.79,122.92-570.8,649.36-183.38,879.85';
const BRAND_DOT_PATH =
  'M526.16,7.39C641.1-23.4,759.24,44.81,790,159.75S752.62,392.82,637.69,423.62s-233.08-37.4-263.88-152.34S411.22,38.19,526.16,7.39';

interface CaseDetailHeaderProps {
  vm: CaseDetailViewModel;
  hideHeader?: boolean;
  onBack: () => void;
  onOpenTracker: () => void;
}

export function CaseDetailHeader({
  vm,
  hideHeader = false,
  onBack,
  onOpenTracker,
}: CaseDetailHeaderProps) {
  const statusMeta = getCaseStatusMeta(vm.canonicalStatus);
  const priorityMeta = getPriorityMeta(vm.priority);
  const telHref = formatTelHref(vm.phone);
  const waHref = formatWhatsAppUrl(vm.phone);
  const ringOffset = 94.2 - (94.2 * vm.completionScore) / 100;

  const priorityTone =
    priorityMeta.level >= 4
      ? { dot: 'bg-amber-300', text: 'text-amber-100' }
      : priorityMeta.level === 3
        ? { dot: 'bg-white/70', text: 'text-white/90' }
        : { dot: 'bg-white/45', text: 'text-white/75' };

  const completionTone =
    vm.completionScore >= 90
      ? { stroke: 'stroke-emerald-300', text: 'text-emerald-200' }
      : vm.completionScore >= 50
        ? { stroke: 'stroke-sky-300', text: 'text-sky-100' }
        : { stroke: 'stroke-amber-300', text: 'text-amber-200' };

  return (
    <>
      {!hideHeader && (
        <header className="sticky top-0 z-30 w-full h-12 px-3 bg-[#005756] border-b border-white/10 grid grid-cols-[36px_1fr_36px] items-center">
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            className="w-9 h-9 rounded-xl hover:bg-white/15 flex items-center justify-center text-white transition-transform duration-150 active:scale-95 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
          <h1 className="text-center font-mono text-sm font-bold text-white tracking-tight truncate">
            {formatCaseCode(vm.caseNo)}
          </h1>
          <span aria-hidden="true" className="w-9" />
        </header>
      )}

      {/* Brand-Colored Case Identity Header (#005756) with Subtle Brand Watermark */}
      <section
        aria-label="ملخص الحالة"
        className="relative w-full overflow-hidden bg-[#005756] text-white px-4 pt-3.5 pb-4"
      >
        <svg
          viewBox="-40 -40 1462 1464"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="pointer-events-none select-none absolute -bottom-6 -left-6 w-32 h-32 text-white opacity-[0.06]"
        >
          <path d={BRAND_ARC_PATH} fill="currentColor" fillRule="evenodd" />
          <path d={BRAND_DOT_PATH} fill="currentColor" fillRule="evenodd" />
        </svg>

        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold text-white leading-snug truncate">
              {vm.headName}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-white/80 tabular-nums">
              <span>{vm.area || 'غير محدد'}</span>
              <span aria-hidden="true">·</span>
              <span>{formatMembersCount(vm.totalMembers)}</span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className={`${statusMeta.badgeClassName} border border-white/25 shadow-xs`}>
                {statusMeta.label}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium tabular-nums whitespace-nowrap ${priorityTone.text}`}
              >
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${priorityTone.dot}`}
                />
                <span className="inline-flex items-center gap-1">
                  <span>{getResearcherPriorityLabel(priorityMeta.level)}</span>
                  <span aria-hidden="true" className="opacity-60">
                    ·
                  </span>
                  <span>{priorityMeta.level}</span>
                </span>
              </span>
            </div>
          </div>

          {/* Interactive File Completion Ring Card */}
          <button
            type="button"
            onClick={onOpenTracker}
            title="متابعة بنود ونواقص الاستمارة"
            aria-label={`اكتمال الملف ${vm.completionScore}% — متابعة بنود الاستمارة`}
            className="shrink-0 flex flex-col items-center gap-1 bg-black/15 hover:bg-black/20 ring-1 ring-white/15 p-1.5 rounded-2xl cursor-pointer active:scale-95 transition-transform select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
          >
            <div className="relative w-11 h-11 flex items-center justify-center">
              <svg viewBox="0 0 36 36" className="w-11 h-11 -rotate-90" aria-hidden="true">
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.2)"
                  strokeWidth="3"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  strokeWidth="3"
                  strokeDasharray="94.2"
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                  className={`${completionTone.stroke} transition-all duration-300`}
                />
              </svg>
              <span className={`absolute tabular-nums text-[11px] font-bold ${completionTone.text}`}>
                {vm.completionScore}%
              </span>
            </div>
            <span className="text-[10px] font-medium text-white/85 tracking-tight whitespace-nowrap leading-none px-0.5">
              اكتمال الملف
            </span>
          </button>
        </div>

        {/* Contact Row + Glass Call & WhatsApp Buttons */}
        <div className="relative z-10 mt-3.5 pt-3 border-t border-white/15 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs text-white/80 shrink-0">رقم التليفون:</span>
            <span dir="ltr" className="text-xs font-semibold text-white tabular-nums truncate">
              {vm.phone || 'غير محدد'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {telHref && (
              <a
                href={telHref}
                aria-label="اتصال هاتفي مباشر"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 active:scale-95 backdrop-blur-sm border border-white/25 px-3 py-1.5 text-xs font-medium text-white transition-all"
              >
                <Phone size={14} aria-hidden="true" />
                <span>اتصال</span>
              </a>
            )}
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="مراسلة عبر واتساب"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 active:scale-95 backdrop-blur-sm border border-white/25 px-3 py-1.5 text-xs font-medium text-white transition-all"
              >
                <MessageCircle size={14} aria-hidden="true" />
                <span>واتساب</span>
              </a>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

interface CaseDetailBannersProps {
  vm: CaseDetailViewModel;
}

export function CaseDetailBanners({ vm }: CaseDetailBannersProps) {
  const showUpdateBanner = vm.canonicalStatus === 'needs_update';
  if (!vm.revision.show && !showUpdateBanner) return null;

  return (
    <div className="space-y-2.5 mb-3">
      {vm.revision.show && (
        <div
          role="alert"
          className="bg-amber-50/80 border border-amber-200/80 rounded-2xl p-3.5 space-y-2"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle size={17} className="shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
            <div className="min-w-0 flex-1 space-y-1">
              <h3 className="text-xs font-bold text-amber-900">
                أعاد فريق المراجعة الحالة لاستكمال البيانات
              </h3>
              <p className="text-xs text-slate-700 leading-relaxed">{vm.revision.message}</p>
            </div>
          </div>

          {vm.revision.missingItems.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pr-6">
              {vm.revision.missingItems.slice(0, 5).map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center px-2 py-0.5 rounded-lg bg-white/80 border border-amber-200/70 text-[11px] font-medium text-amber-800"
                >
                  {item}
                </span>
              ))}
            </div>
          )}

          <div className="pt-1.5 border-t border-amber-200/50 flex items-center justify-between gap-2 text-xs text-slate-500">
            <span>المراجع: {vm.revision.reviewerName}</span>
            <span className="tabular-nums">{vm.revision.date}</span>
          </div>
        </div>
      )}

      {showUpdateBanner && (
        <div
          role="status"
          className="rounded-2xl bg-amber-50/60 border border-amber-200/70 px-3.5 py-3 flex items-start gap-2.5"
        >
          <Clock size={16} className="shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
          <p className="text-xs text-slate-700 leading-relaxed">
            مرّ أكثر من 6 أشهر على آخر زيارة ميدانية؛ يرجى تحديث بيانات الأسرة.
          </p>
        </div>
      )}
    </div>
  );
}
