'use client';

import React from 'react';
import { useApp } from '@/context/app-context';
import { Menu, Plus } from 'lucide-react';
import { NetworkStatusBadge } from '@/components/common/network-status-badge';
import { IhsanLogo } from '@/components/ui/ihsan-logo';
import { getSectionMeta } from '@/lib/navigation-config';

interface HeaderProps {
  onOpenMobile: () => void;
  onOpenNewCase: () => void;
  onOpenNewDonation: () => void;
  title?: string;
  subtitle?: string;
}

export function Header({
  onOpenMobile,
  onOpenNewCase,
  onOpenNewDonation,
  title,
  subtitle,
}: HeaderProps) {
  const {
    activeSection,
    setActiveSection,
    currentSessionProfile,
    triggerSync,
    isSyncing,
  } = useApp();

  const sectionMeta = getSectionMeta(activeSection, 'admin');
  const desktopTitle = title || sectionMeta.headerTitle;
  const desktopSubtitle = subtitle || sectionMeta.headerDescription;
  const mobileTitle = sectionMeta.mobileTitle || desktopTitle;

  return (
    <header className="h-[calc(3.75rem+env(safe-area-inset-top,0px))] md:h-16 pt-[env(safe-area-inset-top,0px)] md:pt-0 md:py-0 backdrop-blur-md bg-white/90 border-b border-slate-200/70 px-3.5 sm:px-5 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-30 shadow-xs shadow-slate-900/[0.03] transition-colors w-full">
      {/* Zone 1: Mobile toggle & Page Header */}
      <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden w-9 h-9 flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100/80 active:scale-95 transition-all cursor-pointer shrink-0"
          aria-label="فتح القائمة"
        >
          <Menu size={21} />
        </button>

        {/* Mobile Header Title */}
        <div className="block md:hidden min-w-0 flex-1">
          <h2 className="text-[15px] font-bold text-slate-900 tracking-tight leading-tight truncate">
            {mobileTitle}
          </h2>
        </div>

        {/* Desktop Header Title & Subtitle */}
        <div className="hidden md:flex md:flex-col md:justify-center min-w-0">
          <h2 className="text-base lg:text-lg font-bold text-slate-800 tracking-tight leading-tight truncate">
            {desktopTitle}
          </h2>
          {desktopSubtitle && (
            <p className="text-xs text-slate-500 truncate max-w-2xl leading-tight mt-0.5">
              {desktopSubtitle}
            </p>
          )}
        </div>
      </div>

      {/* Zone 2 & 3: Status, Desktop Quick Actions & Mobile Brand Home Button */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Live Network & Offline Sync Status */}
        <NetworkStatusBadge onTriggerSync={triggerSync} isSyncing={isSyncing} />

        {/* Mobile Compact Brand Logo (Icon-only, far left in RTL) */}
        <button
          type="button"
          onClick={() =>
            setActiveSection(currentSessionProfile?.defaultTab || 'dashboard')
          }
          aria-label="الصفحة الرئيسية"
          className="md:hidden w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-100/80 active:scale-95 transition-transform cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
        >
          <IhsanLogo variant="colored" className="w-7 h-7" />
        </button>

        {/* Quick Contextual Actions (Desktop / Tablet >= md; mobile uses BottomNav + button) */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenNewDonation}
            className="inline-flex items-center gap-2 h-9 px-4 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl shadow-none transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus size={15} className="text-slate-400 shrink-0" />
            <span>تسجيل تبرع</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewCase}
            className="inline-flex items-center gap-2 h-9 px-4 text-xs font-medium text-white bg-[#005756] hover:bg-[#004746] rounded-xl shadow-none transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus size={15} className="shrink-0" />
            <span>تسجيل حالة جديدة</span>
          </button>
        </div>
      </div>
    </header>
  );
}
