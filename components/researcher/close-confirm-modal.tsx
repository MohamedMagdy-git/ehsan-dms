'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Save } from 'lucide-react';
import { useResearcherOverlayHistory } from './researcher-history';

const DISCARD_HOLD_DURATION_MS = 950;

export interface CloseConfirmModalProps {
  isOpen: boolean;
  currentStep: number;
  totalSteps: number;
  onSaveAndExit: () => void;
  onContinue: () => void;
  onDiscardAndExit: () => void;
}

export function CloseConfirmModal({
  isOpen,
  currentStep,
  totalSteps,
  onSaveAndExit,
  onContinue,
  onDiscardAndExit,
}: CloseConfirmModalProps) {
  useResearcherOverlayHistory('intake-close-confirm', isOpen, onContinue);

  const [isHoldingDiscard, setIsHoldingDiscard] = useState(false);
  const holdTimerRef = useRef<number | null>(null);
  const discardCallbackRef = useRef(onDiscardAndExit);

  useEffect(() => {
    discardCallbackRef.current = onDiscardAndExit;
  }, [onDiscardAndExit]);

  const cancelDiscardHold = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setIsHoldingDiscard(false);
  }, []);

  const startDiscardHold = useCallback(() => {
    if (holdTimerRef.current !== null) return;
    setIsHoldingDiscard(true);
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      setIsHoldingDiscard(false);
      discardCallbackRef.current();
    }, DISCARD_HOLD_DURATION_MS);
  }, []);

  useEffect(() => {
    if (isOpen) return;
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    const resetId = window.setTimeout(() => setIsHoldingDiscard(false), 0);
    return () => window.clearTimeout(resetId);
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
    };
  }, []);

  const handleDiscardPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    startDiscardHold();
  };

  const handleDiscardKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.repeat) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      startDiscardHold();
    }
  };

  const handleDiscardKeyUp = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      cancelDiscardHold();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="researcher-close-confirm-title"
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
      onClick={onContinue}
    >
      <div
        className="bg-white rounded-3xl p-6 max-w-sm w-full border border-slate-200/80 relative overflow-hidden text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_top,rgba(0,87,86,0.14)_0%,rgba(0,87,86,0.04)_48%,transparent_75%)]"
        />

        <div className="relative z-10 mx-auto w-14 h-14 rounded-full bg-white shadow-[0_8px_24px_rgba(15,23,42,0.06)] border border-slate-100/80 flex items-center justify-center mb-4">
          <Save className="w-6 h-6 text-[#005756]" />
        </div>

        <h4
          id="researcher-close-confirm-title"
          className="relative z-10 font-bold text-slate-800 text-base mb-1.5"
        >
          هل تريد حفظ المسودة قبل الإغلاق؟
        </h4>
        <p className="relative z-10 text-xs text-slate-500 leading-relaxed px-2 mb-5 tabular-nums">
          وصلت إلى الخطوة {currentStep} من {totalSteps}. عند الإغلاق سيتم الاحتفاظ ببياناتك تلقائياً لاستكمالها لاحقاً.
        </p>

        <div className="relative z-10 space-y-2.5">
          <button
            type="button"
            onClick={onSaveAndExit}
            className="w-full h-12 rounded-2xl bg-[#005756] hover:bg-[#004746] text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save size={16} />
            <span>حفظ المسودة والخروج</span>
          </button>

          <button
            type="button"
            onClick={onContinue}
            className="w-full h-11 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium text-sm transition-colors cursor-pointer flex items-center justify-center"
          >
            <span>متابعة الاستمارة</span>
          </button>
        </div>

        <button
          type="button"
          aria-label="اضغط مطوّلاً لحذف المسودة والخروج"
          onPointerDown={handleDiscardPointerDown}
          onPointerUp={cancelDiscardHold}
          onPointerLeave={cancelDiscardHold}
          onPointerCancel={cancelDiscardHold}
          onKeyDown={handleDiscardKeyDown}
          onKeyUp={handleDiscardKeyUp}
          onBlur={cancelDiscardHold}
          onContextMenu={(e) => e.preventDefault()}
          className={`relative z-10 mt-3 w-full overflow-hidden rounded-xl border px-4 py-2 text-xs font-medium select-none touch-none transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/30 ${
            isHoldingDiscard
              ? 'border-rose-200 text-rose-700'
              : 'border-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-700'
          }`}
        >
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 origin-right bg-rose-500/15 transition-transform ${
              isHoldingDiscard
                ? 'scale-x-100 duration-[950ms] ease-linear'
                : 'scale-x-0 duration-150 ease-out'
            }`}
          />
          <span className="relative z-10 flex flex-col items-center justify-center gap-0.5 leading-tight">
            <span>
              {isHoldingDiscard ? 'استمر بالضغط لحذف المسودة...' : 'حذف المسودة والخروج'}
            </span>
            <span
              className={`text-[10px] font-normal transition-colors ${
                isHoldingDiscard ? 'text-rose-600/80' : 'text-slate-400'
              }`}
            >
              {isHoldingDiscard ? 'اترك الزر للإلغاء' : 'اضغط مطوّلاً لحذف المسودة'}
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}
