'use client';

import React, { useState, useSyncExternalStore } from 'react';
import { Download, X, Share2, PlusSquare } from 'lucide-react';
import { usePWAInstall } from '@/hooks/use-pwa-install';
import { IhsanLogo } from '@/components/ui/ihsan-logo';
import { ModalPortal } from '@/components/ui/modal-portal';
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
  const { isInstallable, isInstalled, isIOS, install, mounted } = usePWAInstall();
  const [showIOSModal, setShowIOSModal] = useState(false);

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
    if (isIOS) {
      setShowIOSModal(true);
      return;
    }

    if (isInstallable) {
      try {
        const success = await install();
        if (success) {
          localStorage.setItem(STORAGE_KEY, 'true');
          window.dispatchEvent(new Event('ehsan_pwa_dismissed'));
        }
      } catch (err) {
        console.warn('PWA install prompt error:', err);
      }
    } else {
      setShowIOSModal(true);
    }
  };

  // Suppress widget if not yet mounted, already installed, or user dismissed
  if (!mounted || isInstalled || isDismissed) {
    return null;
  }

  // Render compact view for collapsed sidebar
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

        {/* iOS Instruction Modal */}
        {showIOSModal && (
          <ModalPortal>
            <div
              className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm font-sans text-right"
              dir="rtl"
              onClick={() => setShowIOSModal(false)}
            >
              <div
                className="bg-white text-slate-900 rounded-2xl max-w-sm w-full overflow-hidden shadow-xl border border-slate-200 animate-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-lg text-slate-800">تثبيت تطبيق إحسان</h3>
                    <p className="text-xs text-slate-500 mt-1">للتشغيل السريع على جهازك دون اتصال</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowIOSModal(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
                    aria-label="إغلاق"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="p-6 space-y-2.5 text-xs">
                  <div className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-400 flex items-center justify-center shrink-0">
                      <Share2 size={15} />
                    </div>
                    <span className="text-slate-700">1. اضغط على زر المشاركة (Share) في المتصفح</span>
                  </div>
                  <div className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-400 flex items-center justify-center shrink-0">
                      <PlusSquare size={15} />
                    </div>
                    <span className="text-slate-700">2. اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen)</span>
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setShowIOSModal(false)}
                    className="w-full py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white font-bold rounded-xl text-xs cursor-pointer transition-colors"
                  >
                    فهمت ذلك
                  </button>
                </div>
              </div>
            </div>
          </ModalPortal>
        )}
      </div>
    );
  }

  // Compact Horizontal Sidebar Install Card
  return (
    <>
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

      {/* Guided Instruction Modal (for iOS Safari or manual installation) */}
      {showIOSModal && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm font-sans text-right"
            dir="rtl"
            onClick={() => setShowIOSModal(false)}
          >
            <div
              className="bg-white text-slate-900 rounded-2xl max-w-sm w-full overflow-hidden shadow-xl border border-slate-200 animate-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-lg text-slate-800">تثبيت تطبيق إحسان</h3>
                  <p className="text-xs text-slate-500 mt-1">للتشغيل السريع على جهازك دون اتصال</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSModal(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
                  aria-label="إغلاق"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 space-y-2.5 text-xs">
                <div className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-400 flex items-center justify-center shrink-0">
                    <Share2 size={15} />
                  </div>
                  <span className="text-slate-700">1. اضغط على زر المشاركة (Share) في المتصفح</span>
                </div>
                <div className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-400 flex items-center justify-center shrink-0">
                    <PlusSquare size={15} />
                  </div>
                  <span className="text-slate-700">2. اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen)</span>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowIOSModal(false)}
                  className="w-full py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white font-bold rounded-xl text-xs cursor-pointer transition-colors"
                >
                  فهمت ذلك
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
}
