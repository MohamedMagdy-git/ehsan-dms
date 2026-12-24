'use client';

import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '@/context/app-context';
import { Menu, Plus } from 'lucide-react';
import { NetworkStatusBadge } from '@/components/common/network-status-badge';
import { IhsanLogo } from '@/components/ui/ihsan-logo';
import { getSectionMeta } from '@/lib/navigation-config';
import { useMobileHeaderAutoHide } from '@/hooks/use-mobile-header-auto-hide';
import { AdminNotificationsBell } from './admin-notifications-bell';

interface HeaderProps {
  onOpenMobile: () => void;
  onOpenNewCase: () => void;
  onOpenNewDonation: () => void;
  isMobileSidebarOpen?: boolean;
  title?: string;
  subtitle?: string;
}

export function Header({
  onOpenMobile,
  onOpenNewCase,
  onOpenNewDonation,
  isMobileSidebarOpen = false,
  title,
}: HeaderProps) {
  const {
    activeSection,
    setActiveSection,
    currentSessionProfile,
    triggerSync,
    isSyncing,
  } = useApp();

  const { isHidden: isMobileHeaderHidden, isScrolled } =
    useMobileHeaderAutoHide({
      lockedVisible: isMobileSidebarOpen,
      resetKey: activeSection,
    });

  const prefersReducedMotion = useReducedMotion();
  const sectionMeta = getSectionMeta(activeSection, 'admin');
  const desktopTitle = title || sectionMeta.headerTitle;
  const mobileTitle = sectionMeta.mobileTitle || desktopTitle;

  return (
    <header
      className={`h-[calc(3.75rem+env(safe-area-inset-top,0px))] md:h-16 md:mt-2.5 pt-[env(safe-area-inset-top,0px)] md:pt-0 md:py-0 border-b sticky top-0 z-30 transition-[background-color,border-color,box-shadow,transform] duration-200 ease-out motion-reduce:transition-none will-change-transform w-full ${
        isScrolled
          ? 'bg-white/90 backdrop-blur-md border-slate-200/70'
          : 'bg-transparent border-transparent'
      } ${
        isMobileHeaderHidden
          ? isScrolled
            ? '-translate-y-full shadow-none md:translate-y-0 md:shadow-xs md:shadow-slate-900/[0.03]'
            : '-translate-y-full shadow-none md:translate-y-0 md:shadow-none'
          : isScrolled
            ? 'translate-y-0 shadow-xs shadow-slate-900/[0.03]'
            : 'translate-y-0 shadow-none'
      }`}
    >
      <div className="max-w-7xl w-full mx-auto h-full px-3.5 sm:px-4 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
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

        {/* Desktop Header Title */}
        <div className="hidden md:flex md:items-center min-w-0">
          <h2 className="text-xl lg:text-[22px] font-semibold text-slate-900 tracking-tight leading-snug max-w-full min-w-0 pb-1">
            <span className="relative inline-block max-w-full">
              <span className="block truncate">{desktopTitle}</span>
              <svg
                key={activeSection}
                aria-hidden="true"
                viewBox="0 0 180 12"
                preserveAspectRatio="none"
                fill="none"
                className="pointer-events-none absolute -bottom-1 right-0 left-0 w-full h-2 text-[#005756]/30"
              >
                <motion.path
                  d="M178 6.4C164 4.2 148 3.3 128 5.2C84 9.5 38 2.5 2 7.5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  initial={
                    prefersReducedMotion
                      ? false
                      : { pathLength: 0, opacity: 0.4 }
                  }
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : {
                          duration: 0.55,
                          ease: [0.22, 1, 0.36, 1],
                          delay: 0.08,
                        }
                  }
                />
              </svg>
            </span>
          </h2>
        </div>
      </div>

      {/* Zone 2 & 3: Status, Desktop Quick Actions & Mobile Brand Home Button */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Live Network & Offline Sync Status */}
        <NetworkStatusBadge onTriggerSync={triggerSync} isSyncing={isSyncing} />

        {/* Calm Admin Notifications Bell */}
        <AdminNotificationsBell />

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
      </div>
    </header>
  );
}
