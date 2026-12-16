'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Wifi, WifiOff } from 'lucide-react';

type PillState = 'offline' | 'online' | null;

const DEBOUNCE_MS = 600;
const OFFLINE_VISIBLE_MS = 3500;
const ONLINE_VISIBLE_MS = 2500;

export function NetworkStatusPill() {
  const prefersReducedMotion = useReducedMotion();
  const [pillState, setPillState] = useState<PillState>(null);
  const lastCommittedOnlineRef = useRef<boolean>(true);
  const debounceTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const clearDebounce = () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };

    const clearHide = () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };

    const showPill = (nextState: 'offline' | 'online') => {
      clearHide();
      setPillState(nextState);
      const duration =
        nextState === 'offline' ? OFFLINE_VISIBLE_MS : ONLINE_VISIBLE_MS;
      hideTimerRef.current = window.setTimeout(() => {
        setPillState(null);
        hideTimerRef.current = null;
      }, duration);
    };

    const initialOnline =
      typeof navigator === 'undefined' ? true : navigator.onLine;
    lastCommittedOnlineRef.current = initialOnline;

    if (!initialOnline) {
      showPill('offline');
    }

    const scheduleStatusChange = (targetOnline: boolean) => {
      clearDebounce();
      clearHide();

      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        if (targetOnline === lastCommittedOnlineRef.current) {
          return;
        }
        lastCommittedOnlineRef.current = targetOnline;
        showPill(targetOnline ? 'online' : 'offline');
      }, DEBOUNCE_MS);
    };

    const handleOnline = () => scheduleStatusChange(true);
    const handleOffline = () => scheduleStatusChange(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearDebounce();
      clearHide();
    };
  }, []);

  return (
    <div
      dir="rtl"
      role="status"
      aria-live="polite"
      className="fixed top-[max(0.75rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-50 pointer-events-none"
    >
      <AnimatePresence mode="wait">
        {pillState && (
          <motion.div
            key={pillState}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -16, scale: 0.96 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -12, scale: 0.96 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.1 }
                : { duration: 0.24, ease: 'easeOut' }
            }
            className="rounded-full bg-white/95 backdrop-blur-sm border border-slate-200 shadow-sm px-4 py-2 inline-flex items-center gap-2 whitespace-nowrap"
          >
            {pillState === 'offline' ? (
              <>
                <WifiOff
                  size={15}
                  strokeWidth={1.9}
                  className="text-slate-500 shrink-0"
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold text-slate-700 leading-none">
                  أنت حالياً غير متصل
                </span>
              </>
            ) : (
              <>
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[#005756] shrink-0"
                  aria-hidden="true"
                />
                <Wifi
                  size={15}
                  strokeWidth={1.9}
                  className="text-[#005756] shrink-0"
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold text-slate-800 leading-none">
                  أنت متصل الآن
                </span>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
