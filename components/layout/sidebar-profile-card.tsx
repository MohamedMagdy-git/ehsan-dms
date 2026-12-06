'use client';

import React from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '@/context/auth-context';

export interface SidebarMobileProfileCardProps {
  collapsed: boolean;
  isOnline: boolean;
}

export function SidebarMobileProfileCard({
  collapsed,
  isOnline,
}: SidebarMobileProfileCardProps) {
  const { logout } = useAuth();

  return (
    <div className="mt-auto lg:hidden border-t border-white/10 bg-white/[0.04] px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] shrink-0">
      <div
        className="flex items-center justify-between gap-2.5 py-1"
        aria-label="أحمد الجزار - مدير المنظومة"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="relative w-8 h-8 rounded-full bg-white/15 border border-white/15 text-white flex items-center justify-center font-bold text-xs shrink-0">
            <span>أ</span>
            <span
              title={isOnline ? 'متصل بالإنترنت' : 'غير متصل بالإنترنت'}
              aria-label={isOnline ? 'متصل بالإنترنت' : 'غير متصل بالإنترنت'}
              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-[#121E22] transition-colors duration-200 ${
                isOnline ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
              }`}
            />
          </div>

          {!collapsed && (
            <div className="flex flex-col justify-center text-right min-w-0 flex-1">
              <span className="text-xs font-semibold text-white leading-tight truncate">
                أحمد الجزار
              </span>
              <span className="text-[11px] text-white/65 font-normal leading-tight mt-0.5 truncate">
                مدير المنظومة
              </span>
            </div>
          )}
        </div>

        {!collapsed && (
          <button
            type="button"
            onClick={logout}
            title="تسجيل الخروج"
            aria-label="تسجيل الخروج"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white/65 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <LogOut size={15} />
          </button>
        )}
      </div>
    </div>
  );
}
