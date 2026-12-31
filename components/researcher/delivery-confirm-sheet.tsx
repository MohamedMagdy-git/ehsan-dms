'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Banknote, Calendar, Check, RotateCcw, Smartphone, X } from 'lucide-react';
import { getTodayIsoDate } from '@/lib/delivery-proof-helpers';
import {
  formatCurrencyEgp,
  type ResearcherDeliveryEntry,
} from '@/lib/researcher/delivery-helpers';
import { MobileBottomSheet } from './mobile-bottom-sheet';

const REVERT_HOLD_DURATION_MS = 1000;

export interface DeliveryConfirmSheetProps {
  entry: ResearcherDeliveryEntry | null;
  onClose: () => void;
  onConfirm: (entry: ResearcherDeliveryEntry, deliveredDate: string) => void;
  onRevert: (entry: ResearcherDeliveryEntry) => void;
}

export function DeliveryConfirmSheet({
  entry,
  onClose,
  onConfirm,
  onRevert,
}: DeliveryConfirmSheetProps) {
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIsoDate());
  const [holdingEntryId, setHoldingEntryId] = useState<string | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const entryRef = useRef(entry);
  const onRevertRef = useRef(onRevert);

  const entryId = entry?.id ?? null;
  const entryDate = entry?.deliveredDate;
  const isHoldingRevert = Boolean(entryId && holdingEntryId === entryId);

  useEffect(() => {
    entryRef.current = entry;
  }, [entry]);

  useEffect(() => {
    onRevertRef.current = onRevert;
  }, [onRevert]);

  const cancelRevertHold = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldingEntryId(null);
  }, []);

  const startRevertHold = useCallback(() => {
    const currentEntry = entryRef.current;
    if (!currentEntry || holdTimerRef.current !== null) return;
    setHoldingEntryId(currentEntry.id);
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      setHoldingEntryId(null);
      if (entryRef.current) {
        onRevertRef.current(entryRef.current);
      }
    }, REVERT_HOLD_DURATION_MS);
  }, []);

  useEffect(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (!entryId) return;
    const resetId = window.setTimeout(() => {
      setSelectedDate(entryDate || getTodayIsoDate());
    }, 0);
    return () => window.clearTimeout(resetId);
  }, [entryId, entryDate]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
    };
  }, []);

  const isEditing = Boolean(entry?.isDelivered);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!entry) return;
    const effectiveDate = selectedDate.trim() || getTodayIsoDate();
    onConfirm(entry, effectiveDate);
  };

  const handleRevertPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    startRevertHold();
  };

  const handleRevertKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.repeat) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      startRevertHold();
    }
  };

  const handleRevertKeyUp = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      cancelRevertHold();
    }
  };

  const headerContent = (
    <div className="px-4 pt-1.5 pb-3 border-b border-slate-100 flex items-center justify-between gap-2">
      <div className="min-w-0">
        <h2 className="text-base font-bold text-slate-900">
          {isEditing ? 'تعديل التسليم' : 'تأكيد التسليم'}
        </h2>
        {entry && (
          <p className="text-xs text-slate-500 truncate mt-0.5">{entry.cycleLabel}</p>
        )}
      </div>

      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onClose}
        aria-label="إغلاق"
        className="w-8 h-8 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors cursor-pointer shrink-0"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <MobileBottomSheet
      isOpen={Boolean(entry)}
      onClose={onClose}
      ariaLabel={isEditing ? 'تعديل التسليم' : 'تأكيد التسليم'}
      header={headerContent}
      bodyClassName="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4"
    >
      {entry && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Family & Amount Summary */}
          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-bold text-slate-900 truncate">
                  {entry.familyName}
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-white border border-slate-200/80 text-[11px] font-medium text-slate-600 tabular-nums">
                    {entry.caseCode}
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white border border-slate-200/80 text-[11px] font-medium text-slate-600">
                    {entry.payoutMethod === 'e_wallet' ? (
                      <>
                        <Smartphone size={11} className="text-slate-400" aria-hidden="true" />
                        <span>محفظة إلكترونية</span>
                      </>
                    ) : (
                      <>
                        <Banknote size={11} className="text-slate-400" aria-hidden="true" />
                        <span>تسليم نقدي</span>
                      </>
                    )}
                  </span>
                </div>
              </div>

              <span className="text-base font-bold text-[#005756] tabular-nums whitespace-nowrap shrink-0">
                {formatCurrencyEgp(entry.amount)}
              </span>
            </div>

            {entry.payoutMethod === 'e_wallet' && entry.walletNumber && (
              <p className="text-xs text-slate-500 pt-1 border-t border-slate-200/60 tabular-nums">
                رقم المحفظة: <span dir="ltr" className="font-semibold text-slate-700">{entry.walletNumber}</span>
              </p>
            )}
          </div>

          {/* Delivery Date Input */}
          <div className="space-y-1.5">
            <label
              htmlFor="researcher-delivery-date"
              className="block text-xs font-semibold text-slate-700"
            >
              تاريخ التسليم
            </label>
            <div className="relative">
              <Calendar
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                id="researcher-delivery-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                required
                className="w-full h-11 pr-9 pl-3 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-800 tabular-nums focus:outline-none focus:border-[#005756] focus:ring-2 focus:ring-[#005756]/15 transition-all"
              />
            </div>
          </div>

          {/* Primary Confirm / Save Button */}
          <button
            type="submit"
            className="w-full h-11 px-4 rounded-xl bg-[#005756] hover:bg-[#004746] active:scale-[0.99] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Check size={16} strokeWidth={2.4} aria-hidden="true" />
            <span>{isEditing ? 'حفظ التاريخ' : 'تأكيد التسليم'}</span>
          </button>

          {/* Calm Hold-to-Confirm Revert Action (Delivered Items Only) */}
          {isEditing && (
            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                aria-label="اضغط مطوّلاً للتراجع عن تأكيد التسليم"
                onPointerDown={handleRevertPointerDown}
                onPointerUp={cancelRevertHold}
                onPointerLeave={cancelRevertHold}
                onPointerCancel={cancelRevertHold}
                onKeyDown={handleRevertKeyDown}
                onKeyUp={handleRevertKeyUp}
                onBlur={cancelRevertHold}
                onContextMenu={(e) => e.preventDefault()}
                className={`relative w-full min-h-[42px] overflow-hidden rounded-xl border px-3 py-1.5 text-xs font-semibold inline-flex items-center justify-center select-none touch-none transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/30 ${
                  isHoldingRevert
                    ? 'border-rose-200 text-rose-700'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 origin-right bg-rose-500/15 transition-transform ${
                    isHoldingRevert
                      ? 'scale-x-100 duration-[1000ms] ease-linear'
                      : 'scale-x-0 duration-150 ease-out'
                  }`}
                />
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <RotateCcw size={13} aria-hidden="true" />
                  <span>
                    {isHoldingRevert
                      ? 'استمر بالضغط للتراجع...'
                      : 'تراجع عن التأكيد'}
                  </span>
                  {!isHoldingRevert && (
                    <span className="text-[10px] font-normal text-slate-400">
                      (اضغط مطوّلاً)
                    </span>
                  )}
                </span>
              </button>
            </div>
          )}
        </form>
      )}
    </MobileBottomSheet>
  );
}
