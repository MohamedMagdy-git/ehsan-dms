'use client';

import React from 'react';
import { DoorOpen } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { CollapsedSidebarTooltip } from './collapsed-sidebar-tooltip';

export interface SidebarProfileCardProps {
  collapsed: boolean;
  isOnline: boolean;
}

export function SidebarProfileCard({
  collapsed,
  isOnline,
}: SidebarProfileCardProps) {
  const { user, logout } = useAuth();
  const displayName = user.name || 'المستخدم';
  const displayTitle = user.title || user.badgeLabel || 'مدير المنظومة';
  const avatarInitial =
    user.avatarInitial || displayName.replace(/^(أ\.|م\.|د\.)\s*/u, '').charAt(0) || 'م';

  return (
    <div
      className={`mt-auto shrink-0 pt-2 ${
        collapsed
          ? 'px-2 pb-3'
          : 'px-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]'
      }`}
    >
      {collapsed ? (
        <div
          className="w-11 mx-auto py-1.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)] flex flex-col items-center gap-2"
          aria-label={`${displayName} - ${displayTitle}`}
        >
          <CollapsedSidebarTooltip
            enabled={collapsed}
            label={displayName}
            badge={displayTitle}
          >
            <div className="relative w-8 h-8 rounded-full bg-white/15 border border-white/15 text-white flex items-center justify-center font-bold text-xs shrink-0">
              <span>{avatarInitial}</span>
              <span
                aria-label={isOnline ? 'متصل بالإنترنت' : 'غير متصل بالإنترنت'}
                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full transition-colors duration-200 ${
                  isOnline ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                }`}
              />
            </div>
          </CollapsedSidebarTooltip>

          <CollapsedSidebarTooltip enabled={collapsed} label="تسجيل الخروج">
            <button
              type="button"
              onClick={logout}
              aria-label="تسجيل الخروج"
              className="w-9 h-9 rounded-full bg-transparent border border-transparent text-white/80 hover:bg-white/15 hover:backdrop-blur-md hover:border-white/20 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 transition-all duration-200 flex items-center justify-center cursor-pointer shrink-0"
            >
              <DoorOpen className="w-[18px] h-[18px]" />
            </button>
          </CollapsedSidebarTooltip>
        </div>
      ) : (
        <div
          className="flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]"
          aria-label={`${displayName} - ${displayTitle}`}
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="relative w-8 h-8 rounded-full bg-white/15 border border-white/15 text-white flex items-center justify-center font-bold text-xs shrink-0">
              <span>{avatarInitial}</span>
              <span
                title={isOnline ? 'متصل بالإنترنت' : 'غير متصل بالإنترنت'}
                aria-label={isOnline ? 'متصل بالإنترنت' : 'غير متصل بالإنترنت'}
                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full transition-colors duration-200 ${
                  isOnline ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                }`}
              />
            </div>

            <div className="flex flex-col justify-center text-right min-w-0 flex-1">
              <span className="text-xs font-semibold text-white leading-tight truncate">
                {displayName}
              </span>
              <span className="text-[11px] text-white/65 font-normal leading-tight mt-0.5 truncate">
                {displayTitle}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            title="تسجيل الخروج"
            aria-label="تسجيل الخروج"
            className="w-9 h-9 rounded-full bg-transparent border border-transparent text-white/80 hover:bg-white/15 hover:backdrop-blur-md hover:border-white/20 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 transition-all duration-200 flex items-center justify-center cursor-pointer shrink-0"
          >
            <DoorOpen className="w-[18px] h-[18px]" />
          </button>
        </div>
      )}
    </div>
  );
}

export { SidebarProfileCard as SidebarMobileProfileCard };
export type { SidebarProfileCardProps as SidebarMobileProfileCardProps };
