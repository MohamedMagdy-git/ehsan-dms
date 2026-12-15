'use client';

import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowDownToLine, Check, RefreshCw, X } from 'lucide-react';

interface PwaUpdateBannerProps {
  visible: boolean;
  isUpdating: boolean;
  isCompleted: boolean;
  onUpdate: () => void;
  onDismiss: () => void;
}

const IDLE_GLOW_GRADIENT =
  'conic-gradient(from 0deg, transparent 0deg, transparent 215deg, rgba(94, 234, 212, 0.72) 285deg, rgba(255, 255, 255, 0.78) 315deg, #005756 345deg, transparent 360deg)';

export function PwaUpdateBanner({
  visible,
  isUpdating,
  isCompleted,
  onUpdate,
  onDismiss,
}: PwaUpdateBannerProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          dir="rtl"
          role="status"
          aria-live="polite"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
          transition={
            prefersReducedMotion ? { duration: 0.08 } : { duration: 0.22, ease: 'easeOut' }
          }
          className="fixed inset-x-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] sm:bottom-5 sm:left-5 sm:right-auto z-[75] flex justify-center sm:justify-start pointer-events-none"
        >
          <div className="pointer-events-auto w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-sm px-3.5 py-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-600 flex items-center justify-center shrink-0">
              {isCompleted ? (
                <Check size={16} strokeWidth={2.2} className="text-[#005756]" aria-hidden="true" />
              ) : (
                <RefreshCw
                  size={16}
                  strokeWidth={1.8}
                  className={isUpdating && !prefersReducedMotion ? 'animate-spin' : ''}
                  aria-hidden="true"
                />
              )}
            </div>

            <p className="flex-1 min-w-0 text-xs font-semibold text-slate-800 leading-snug">
              يتوفر تحديث جديد للتطبيق
            </p>

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="relative inline-flex p-[1.5px] rounded-xl overflow-hidden bg-[#005756]/20 shrink-0">
                {!prefersReducedMotion && !isUpdating && (
                  <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[230%] aspect-square"
                    style={{ background: IDLE_GLOW_GRADIENT }}
                    animate={{ rotate: 360 }}
                    transition={{ duration: 3.5, ease: 'linear', repeat: Infinity }}
                  />
                )}

                <button
                  type="button"
                  onClick={onUpdate}
                  disabled={isUpdating}
                  className="relative z-10 inline-flex items-center justify-center min-w-[116px] h-8 px-3 rounded-[10.5px] bg-[#005756] hover:bg-[#004746] text-white text-xs font-semibold overflow-hidden transition-colors cursor-pointer disabled:cursor-default whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/40"
                >
                  {isUpdating && (
                    <motion.div
                      aria-hidden="true"
                      initial={{ y: prefersReducedMotion ? '-25%' : '105%' }}
                      animate={{ y: isCompleted ? '-25%' : '-8%' }}
                      transition={{
                        duration: prefersReducedMotion ? 0.08 : isCompleted ? 0.22 : 0.55,
                        ease: 'easeOut',
                      }}
                      className="pointer-events-none absolute -inset-x-3 -bottom-2 h-[140%] rounded-t-[100%] bg-[#007a78]"
                    >
                      {!isCompleted && (
                        <div className="absolute inset-x-0 top-0 h-3 rounded-t-[100%] bg-white/20" />
                      )}
                    </motion.div>
                  )}

                  <AnimatePresence mode="wait" initial={false}>
                    {!isUpdating ? (
                      <motion.span
                        key="idle"
                        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={{ duration: 0.14, ease: 'easeOut' }}
                        className="relative z-10"
                      >
                        تحديث الآن
                      </motion.span>
                    ) : !isCompleted ? (
                      <motion.span
                        key="updating"
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { opacity: 0, scale: 0.9, y: 4 }
                        }
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={{ duration: 0.16, ease: 'easeOut' }}
                        className="relative z-10 inline-flex items-center justify-center gap-1.5"
                      >
                        <ArrowDownToLine size={13} strokeWidth={2.2} aria-hidden="true" />
                        <span>جاري التحديث...</span>
                      </motion.span>
                    ) : (
                      <motion.span
                        key="completed"
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { opacity: 0, scale: 0.6 }
                        }
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{
                          duration: prefersReducedMotion ? 0.08 : 0.22,
                          ease: 'easeOut',
                        }}
                        className="relative z-10 inline-flex items-center justify-center gap-1.5"
                      >
                        <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                        <span>تم التحديث</span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              </div>

              <button
                type="button"
                onClick={onDismiss}
                disabled={isUpdating}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
