'use client';

import React, { useSyncExternalStore } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '@/hooks/use-pwa-install';
import { IhsanLogo } from '@/components/ui/ihsan-logo';
import { CollapsedSidebarTooltip } from './collapsed-sidebar-tooltip';

const STORAGE_KEY = 'ehsan_pwa_install_dismissed';

function subscribeDismissed(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback);
  window.addEventListener('ehsan_pwa_dismissed', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('ehsan_pwa_dismissed', callback);
  };
}

function getDismissedSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function getServerSnapshot(): boolean {
  return false;
}

interface PWAInstallWidgetProps {
  collapsed?: boolean;
}

export function PWAInstallWidget({ collapsed = false }: PWAInstallWidgetProps) {
  const { isInstallable, isInstalled, install, mounted } = usePWAInstall();

  const isDismissed = useSyncExternalStore(
    subscribeDismissed,
    getDismissedSnapshot,
    getServerSnapshot
  );

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      localStorage.setItem(STORAGE_KEY, 'true');
      window.dispatchEvent(new Event('ehsan_pwa_dismissed'));
    } catch {
      // LocalStorage access fail-safe
    }
  };

  const handleInstallClick = async () => {
    if (!isInstallable) return;
    try {
      await install();
    } catch (err) {
      console.warn('PWA install prompt error:', err);
    }
  };

  // Show only when native beforeinstallprompt is available and app is not already installed or dismissed
  if (!mounted || !isInstallable || isInstalled || isDismissed) {
    return null;
  }

  // Render compact icon button for collapsed sidebar
  if (collapsed) {
    return (
      <div className="mx-auto my-2 shrink-0 flex justify-center">
        <CollapsedSidebarTooltip enabled={collapsed} label="تثبيت تطبيق إحسان">
          <button
            type="button"
            onClick={handleInstallClick}
            className="w-11 h-11 rounded-xl bg-white/10 border border-white/15 text-white hover:bg-white/15 active:scale-95 transition-all flex items-center justify-center cursor-pointer group"
            aria-label="تثبيت تطبيق إحسان"
          >
            <IhsanLogo variant="white" className="w-5 h-5" />
          </button>
        </CollapsedSidebarTooltip>
      </div>
    );
  }

  // Compact Horizontal Sidebar Install Card
  return (
    <div className="mx-3 my-2 bg-white/10 border border-white/10 rounded-xl px-3 py-2.5 text-white shrink-0 select-none animate-in fade-in duration-200 space-y-2">
      {/* Top Row: Small Install Icon + Title (Right) & Quiet Dismiss Button (Left) */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Download className="w-4 h-4 text-white/90 shrink-0" aria-hidden="true" />
          <h4 className="text-xs font-semibold text-white leading-snug truncate">
            تثبيت تطبيق إحسان
          </h4>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          className="p-0.5 rounded-md text-white/60 hover:text-white transition-colors shrink-0 cursor-pointer"
          title="إخفاء"
          aria-label="إخفاء"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Bottom Row: Concise Subtext (Right) & Compact Install CTA (Left) */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] text-white/75 leading-snug truncate">
          وصول أسرع من جهازك
        </p>

        <button
          type="button"
          onClick={handleInstallClick}
          className="bg-white/15 hover:bg-white/25 text-white text-[11px] font-medium px-2.5 py-1 rounded-lg shrink-0 transition-colors cursor-pointer"
        >
          تثبيت
        </button>
      </div>
    </div>
  );
}
