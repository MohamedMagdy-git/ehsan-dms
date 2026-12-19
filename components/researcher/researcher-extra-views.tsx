'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  CalendarDays,
  ChevronLeft,
  Compass,
  DoorOpen,
  Download,
  FolderHeart,
  HelpCircle,
  Info,
  LayoutDashboard,
  Phone,
  Plus,
} from 'lucide-react';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { usePwaInstall } from '@/hooks/use-pwa-install';
import { ResearcherOnboarding } from '@/components/auth/researcher-onboarding';
import type { Case } from '@/types/field-case';
import { AboutAppView } from './about-app-view';
import { FaqView } from './faq-view';
import { useResearcherOverlayHistory } from './researcher-history';
import { ScheduleView } from './schedule-view';

export { ScheduleView, type ScheduleViewProps } from './schedule-view';

export interface MoreViewProps {
  researcherName?: string;
  researcherRoleTitle?: string;
  researcherPhone?: string;
  casesCount: number;
  cases?: Case[];
  canAccessAdmin: boolean;
  onOpenCases: () => void;
  onSelectCase?: (id: string) => void;
  onStartVisit?: (id: string) => void;
  onNewCase: () => void;
  onLogout: () => void;
}

function formatArabicCasesCount(count: number): string {
  if (count === 0) return 'لا توجد حالات مسندة';
  if (count === 1) return 'حالة واحدة';
  if (count === 2) return 'حالتان';
  if (count >= 3 && count <= 10) return `${count} حالات`;
  return `${count} حالة`;
}

export function MoreView({
  researcherName = 'الباحث الميداني',
  researcherRoleTitle,
  researcherPhone,
  casesCount,
  cases = [],
  canAccessAdmin,
  onOpenCases,
  onSelectCase,
  onStartVisit,
  onNewCase,
  onLogout,
}: MoreViewProps) {
  const { isOnline } = useOnlineStatus();
  const { canPromptInstall, isIosInstallable, triggerInstall } = usePwaInstall();
  const [showVisits, setShowVisits] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showFaq, setShowFaq] = useState(false);
  const [showOnboardingReplay, setShowOnboardingReplay] = useState(false);
  const [showIosInstallHint, setShowIosInstallHint] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  useResearcherOverlayHistory('more-visits', showVisits, () => setShowVisits(false));
  useResearcherOverlayHistory('more-about', showAbout, () => setShowAbout(false));
  useResearcherOverlayHistory('more-faq', showFaq, () => setShowFaq(false));
  useResearcherOverlayHistory(
    'more-onboarding',
    showOnboardingReplay,
    () => setShowOnboardingReplay(false)
  );

  if (showVisits) {
    return (
      <ScheduleView
        cases={cases}
        onSelectCase={(id) => {
          setShowVisits(false);
          onSelectCase?.(id);
        }}
        onStartVisit={(id) => {
          setShowVisits(false);
          onStartVisit?.(id);
        }}
        onBack={() => setShowVisits(false)}
      />
    );
  }

  if (showAbout) {
    return <AboutAppView onBack={() => setShowAbout(false)} />;
  }

  if (showFaq) {
    return <FaqView onBack={() => setShowFaq(false)} />;
  }

  const cleanName = researcherName.replace(/^(أ\.|م\.|د\.)\s*/u, '').trim();
  const initial = cleanName.charAt(0) || researcherName.trim().charAt(0) || 'ب';
  const hasPhone = Boolean(researcherPhone && researcherPhone !== 'غير مسجل');

  return (
    <section
      dir="rtl"
      aria-label="المزيد"
      className="flex-1 bg-[#F8FAFC] px-4 pt-4 pb-6 space-y-4"
    >
      <h1 className="text-slate-900 font-bold text-xl tracking-tight">المزيد</h1>

      {/* Researcher Profile Card */}
      <div className="rounded-2xl bg-white border border-slate-200/70 p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="relative w-12 h-12 rounded-full bg-[#005756]/10 border border-[#005756]/20 flex items-center justify-center text-[#005756] font-bold text-base shrink-0">
            <span>{initial}</span>
            <span
              aria-hidden="true"
              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                isOnline ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-slate-900 truncate">{researcherName}</h2>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {researcherRoleTitle || 'باحث ميداني'}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              {isOnline ? 'متصل بالشبكة · جاهز للمزامنة' : 'وضع ميداني غير متصل'}
            </p>
          </div>
        </div>

        <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          {hasPhone && (
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Phone size={13} className="text-slate-400 shrink-0" aria-hidden="true" />
              <span dir="ltr">{researcherPhone}</span>
            </span>
          )}
          <span className="text-xs font-medium text-slate-600">
            {formatArabicCasesCount(casesCount)}
          </span>
        </div>
      </div>

      {/* Primary Actions List */}
      <div className="rounded-2xl bg-white border border-slate-200/70 divide-y divide-slate-100 overflow-hidden">
        <button
          type="button"
          onClick={onNewCase}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 active:bg-slate-100/70 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
            <Plus size={17} className="text-[#005756]" aria-hidden="true" />
            <span>تسجيل حالة جديدة</span>
          </span>
          <ChevronLeft size={16} className="text-slate-400" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onOpenCases}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 active:bg-slate-100/70 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
            <FolderHeart size={17} className="text-[#005756]" aria-hidden="true" />
            <span>حالاتي</span>
            <span className="text-xs font-medium text-slate-400 tabular-nums">
              ({casesCount})
            </span>
          </span>
          <ChevronLeft size={16} className="text-slate-400" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setShowVisits(true)}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 active:bg-slate-100/70 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
            <CalendarDays size={17} className="text-[#005756]" aria-hidden="true" />
            <span>الزيارات الميدانية</span>
          </span>
          <ChevronLeft size={16} className="text-slate-400" aria-hidden="true" />
        </button>

        {canAccessAdmin && (
          <Link
            href="/"
            prefetch={true}
            className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 active:bg-slate-100/70 transition-colors"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
              <LayoutDashboard size={17} className="text-slate-500" aria-hidden="true" />
              <span>الانتقال إلى لوحة الإدارة</span>
            </span>
            <ChevronLeft size={16} className="text-slate-400" aria-hidden="true" />
          </Link>
        )}

        <button
          type="button"
          onClick={() => setShowOnboardingReplay(true)}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 active:bg-slate-100/70 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
            <Compass size={17} className="text-[#005756]" aria-hidden="true" />
            <span>جولة تعريفية بالتطبيق</span>
          </span>
          <ChevronLeft size={16} className="text-slate-400" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setShowFaq(true)}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 active:bg-slate-100/70 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
            <HelpCircle size={17} className="text-[#005756]" aria-hidden="true" />
            <span>الأسئلة الشائعة</span>
          </span>
          <ChevronLeft size={16} className="text-slate-400" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setShowAbout(true)}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 active:bg-slate-100/70 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
            <Info size={17} className="text-slate-500" aria-hidden="true" />
            <span>عن التطبيق</span>
          </span>
          <ChevronLeft size={16} className="text-slate-400" aria-hidden="true" />
        </button>

        {(canPromptInstall || isIosInstallable) && (
          <div>
            <button
              type="button"
              onClick={() => {
                if (canPromptInstall) {
                  void triggerInstall();
                } else {
                  setShowIosInstallHint((prev) => !prev);
                }
              }}
              className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 active:bg-slate-100/70 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
                <Download size={17} className="text-[#005756]" aria-hidden="true" />
                <span>تثبيت التطبيق على الهاتف</span>
              </span>
              <ChevronLeft size={16} className="text-slate-400" aria-hidden="true" />
            </button>
            {showIosInstallHint && isIosInstallable && (
              <p className="px-4 pb-3.5 text-xs text-slate-500 leading-relaxed">
                للتثبيت على الآيفون: اضغط على زر المشاركة في أسفل المتصفح ثم اختر «إضافة إلى الشاشة الرئيسية».
              </p>
            )}
          </div>
        )}
      </div>

      {/* Sign Out Card (Smooth Inline Morph) */}
      <div
        className={`rounded-2xl border overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          confirmLogout
            ? 'bg-rose-50/35 border-rose-200/70'
            : 'bg-white border-slate-200/70'
        }`}
      >
        <div
          aria-hidden={confirmLogout}
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            confirmLogout
              ? 'grid-rows-[0fr] opacity-0 pointer-events-none'
              : 'grid-rows-[1fr] opacity-100'
          }`}
        >
          <div className="overflow-hidden">
            <button
              type="button"
              tabIndex={confirmLogout ? -1 : undefined}
              onClick={() => setConfirmLogout(true)}
              className={`w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-rose-50/35 active:bg-rose-50/50 active:scale-[0.98] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none cursor-pointer ${
                confirmLogout ? '-translate-y-1' : 'translate-y-0'
              }`}
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold text-rose-700/85">
                <DoorOpen size={17} className="text-rose-600/80" aria-hidden="true" />
                <span>تسجيل الخروج</span>
              </span>
              <ChevronLeft size={16} className="text-slate-400" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          aria-hidden={!confirmLogout}
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            confirmLogout
              ? 'grid-rows-[1fr] opacity-100'
              : 'grid-rows-[0fr] opacity-0 pointer-events-none'
          }`}
        >
          <div className="overflow-hidden">
            <div
              className={`p-4 space-y-3 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                confirmLogout ? 'translate-y-0 opacity-100' : 'translate-y-1.5 opacity-0'
              }`}
            >
              <p className="text-xs font-semibold text-slate-700 leading-relaxed">
                هل تريد تسجيل الخروج من حسابك الآن؟
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  tabIndex={confirmLogout ? undefined : -1}
                  onClick={onLogout}
                  className="flex-1 h-9 px-3 rounded-xl bg-rose-700 hover:bg-rose-800 active:scale-[0.98] text-white text-xs font-semibold transition-all duration-150 motion-reduce:transition-none cursor-pointer"
                >
                  تأكيد تسجيل الخروج
                </button>
                <button
                  type="button"
                  tabIndex={confirmLogout ? undefined : -1}
                  onClick={() => setConfirmLogout(false)}
                  className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:scale-[0.98] text-slate-600 text-xs font-semibold transition-all duration-150 motion-reduce:transition-none cursor-pointer"
                >
                  تراجع
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-slate-400 pt-1">
        منظومة إحسان · الإصدار v1.0.0
      </p>

      {showOnboardingReplay &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[70] bg-white overflow-y-auto animate-in fade-in duration-150">
            <ResearcherOnboarding
              mode="replay"
              onComplete={() => setShowOnboardingReplay(false)}
            />
          </div>,
          document.body
        )}
    </section>
  );
}
