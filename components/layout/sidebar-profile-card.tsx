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
    <div className="mt-auto lg:hidden px-2.5 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] border-t border-white/10 shrink-0">
      <div
        className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-2.5 mx-1 transition-all"
        aria-label="أحمد الجزار - مدير المنظومة"
      >
        <div className="flex items-center gap-3">
          <div className="relative w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center font-bold text-sm shrink-0">
            <span>أ</span>
            <span
              title={isOnline ? 'متصل بالإنترنت' : 'غير متصل بالإنترنت'}
              aria-label={isOnline ? 'متصل بالإنترنت' : 'غير متصل بالإنترنت'}
              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-[#121E22] transition-colors duration-200 ${
                isOnline ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
              }`}
            />
          </div>

          {!collapsed && (
            <>
              <div className="flex flex-col justify-center text-right min-w-0 flex-1">
                <span className="text-white font-semibold text-sm leading-tight truncate">
                  أحمد الجزار
                </span>
                <span className="text-white/70 text-xs font-normal leading-tight mt-0.5 truncate">
                  مدير المنظومة
                </span>
              </div>
              <button
                type="button"
                onClick={logout}
                title="تسجيل الخروج"
                aria-label="تسجيل الخروج"
                className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <LogOut size={16} />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
