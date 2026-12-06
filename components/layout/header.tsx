'use client';

import React from 'react';
import { useApp } from '@/context/app-context';
import { useAuth } from '@/context/auth-context';
import { LogOut, Menu, Plus } from 'lucide-react';
import { AppUserRole } from '@/types';
import { NetworkStatusBadge } from '@/components/common/network-status-badge';
import { getSectionMeta } from '@/lib/navigation-config';
import { useOnlineStatus } from '@/hooks/use-online-status';

export interface ActiveUserProfile {
  name: string;
  role: string;
  roleKey: AppUserRole;
  avatarInitial: string;
}

const DEFAULT_EXECUTIVE_USER: ActiveUserProfile = {
  name: 'أحمد الجزار',
  role: 'مدير المنظومة',
  roleKey: 'admin',
  avatarInitial: 'أ',
};

export function getActiveUserProfile(
  _role?: AppUserRole,
  _sessionProfile?: { name: string; badgeLabel: string; avatarInitial?: string }
): ActiveUserProfile {
  return DEFAULT_EXECUTIVE_USER;
}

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
  const { activeSection, triggerSync, isSyncing } = useApp();
  const { logout } = useAuth();
  const { isOnline } = useOnlineStatus();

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

      {/* Zone 2 & 3: Status, Static Admin Profile Badge & Quick Actions */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Live Network & Offline Sync Status */}
        <NetworkStatusBadge onTriggerSync={triggerSync} isSyncing={isSyncing} />

        {/* Desktop Static Admin Profile Badge (Hidden on mobile/tablet) */}
        <div
          aria-label={`${DEFAULT_EXECUTIVE_USER.name} - ${DEFAULT_EXECUTIVE_USER.role}`}
          className="hidden lg:flex items-center gap-2.5 bg-slate-50 border border-slate-200 rounded-full pl-3.5 pr-2 py-1.5 shrink-0"
        >
          {/* Avatar Circle with Live Network Status Dot */}
          <div className="relative w-9 h-9 rounded-full bg-[var(--brand-primary)] text-white flex items-center justify-center font-bold text-sm shrink-0">
            <span>{DEFAULT_EXECUTIVE_USER.avatarInitial}</span>
            <span
              title={isOnline ? 'متصل بالإنترنت' : 'غير متصل بالإنترنت'}
              aria-label={isOnline ? 'متصل بالإنترنت' : 'غير متصل بالإنترنت'}
              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white transition-colors duration-200 ${
                isOnline ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
              }`}
            />
          </div>

          {/* Name & Role (Calm Vertical Stack) */}
          <div className="flex flex-col justify-center text-right min-w-0">
            <span className="text-sm font-semibold text-slate-800 leading-tight whitespace-nowrap">
              {DEFAULT_EXECUTIVE_USER.name}
            </span>
            <span className="text-xs text-slate-500 font-normal leading-tight mt-0.5 whitespace-nowrap">
              {DEFAULT_EXECUTIVE_USER.role}
            </span>
          </div>

          <button
            type="button"
            onClick={logout}
            title="تسجيل الخروج"
            aria-label="تسجيل الخروج"
            className="mr-1 p-1.5 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50/80 transition-colors cursor-pointer shrink-0"
          >
            <LogOut size={15} />
          </button>
        </div>

        {/* Subtle Vertical Divider before Operational Actions (Desktop) */}
        <div
          className="hidden lg:block h-7 w-px bg-slate-200/80 shrink-0"
          aria-hidden="true"
        />

        {/* Quick Contextual Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenNewDonation}
            className="hidden sm:inline-flex items-center gap-2 h-9 px-4 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl shadow-none transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus size={15} className="text-slate-400 shrink-0" />
            <span>تسجيل تبرع</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewCase}
            aria-label="تسجيل حالة جديدة"
            title="تسجيل حالة جديدة"
            className="flex sm:inline-flex items-center justify-center w-9 h-9 p-0 sm:w-auto sm:px-4 sm:gap-2 text-xs font-medium text-white bg-[#005756] hover:bg-[#004746] rounded-xl shadow-none transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus size={17} className="sm:w-[15px] sm:h-[15px] shrink-0" />
            <span className="hidden sm:inline">تسجيل حالة جديدة</span>
          </button>
        </div>
      </div>
    </header>
  );
}
