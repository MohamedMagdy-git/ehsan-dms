'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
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
  const heroSectionRef = useRef<HTMLElement>(null);
  const [isCompact, setIsCompact] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (hideHeader) return;
    const target = heroSectionRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsCompact(!entry.isIntersecting);
      },
      {
        root: null,
        rootMargin: '-48px 0px 0px 0px',
        threshold: 0,
      }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hideHeader]);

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

  const transitionClass = prefersReducedMotion
    ? ''
    : 'transition-all duration-[220ms] ease-out';

  return (
    <>
      {!hideHeader && (
        <header className="sticky top-0 z-30 w-full h-12 px-3 bg-[#005756] border-b border-white/10 flex items-center justify-between gap-2 overflow-hidden">
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            className="relative z-10 w-9 h-9 shrink-0 rounded-xl hover:bg-white/15 flex items-center justify-center text-white transition-transform duration-150 active:scale-95 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>

          {/* Top-of-page centered case code (cross-fades out on scroll) */}
          <div
            aria-hidden={isCompact}
            className={`absolute inset-x-12 inset-y-0 flex items-center justify-center pointer-events-none ${transitionClass} ${
              isCompact ? 'opacity-0 -translate-y-2' : 'opacity-100 translate-y-0'
            }`}
          >
            <span className="font-mono text-sm font-bold text-white tracking-tight truncate">
              {formatCaseCode(vm.caseNo)}
            </span>
          </div>

          {/* Scrolled compact case identity (name + small code) */}
          <div
            className={`flex-1 min-w-0 flex flex-col justify-center text-right ${transitionClass} ${
              isCompact
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-2 pointer-events-none'
            }`}
          >
            <span className="text-xs font-bold text-white leading-tight truncate">
              {vm.headName}
            </span>
            <span className="font-mono text-[10px] text-white/75 leading-tight truncate tabular-nums">
              {formatCaseCode(vm.caseNo)}
            </span>
          </div>

          {/* Scrolled calm completion percentage pill balancing the back button */}
          <button
            type="button"
            onClick={onOpenTracker}
            tabIndex={isCompact ? 0 : -1}
            aria-hidden={!isCompact}
            aria-label={`اكتمال الملف ${vm.completionScore}%`}
            className={`relative z-10 shrink-0 min-w-[36px] inline-flex items-center justify-center rounded-full bg-white/15 hover:bg-white/25 ring-1 ring-white/20 px-2 py-0.5 text-[11px] font-bold tabular-nums cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${completionTone.text} ${transitionClass} ${
              isCompact
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-1.5 pointer-events-none'
            }`}
          >
            {vm.completionScore}%
          </button>
        </header>
      )}

      {/* Brand-Colored Case Identity Header (#005756) with Subtle Bottom-Right Organic Wave */}
      <section
        ref={heroSectionRef}
        aria-label="ملخص الحالة"
        className="relative w-full overflow-hidden bg-[#005756] text-white px-4 pt-3.5 pb-4"
      >
        <svg
          viewBox="0 0 260 120"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-56 h-24 text-white opacity-[0.06]"
        >
          <path
            d="M260,120 L260,12 C210,18 175,48 135,76 C95,104 52,114 0,120 Z"
            fill="currentColor"
          />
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
