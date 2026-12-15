'use client';

import React, { useEffect, useState } from 'react';
import { Banknote, Calendar, Check, RotateCcw, Smartphone, X } from 'lucide-react';
import { getTodayIsoDate } from '@/lib/delivery-proof-helpers';
import {
  formatCurrencyEgp,
  type ResearcherDeliveryEntry,
} from '@/lib/researcher/delivery-helpers';
import { MobileBottomSheet } from './mobile-bottom-sheet';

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
  const [confirmingRevert, setConfirmingRevert] = useState(false);

  const entryId = entry?.id ?? null;
  const entryDate = entry?.deliveredDate;

  useEffect(() => {
    if (!entryId) return;
    const resetId = window.setTimeout(() => {
      setSelectedDate(entryDate || getTodayIsoDate());
      setConfirmingRevert(false);
    }, 0);
    return () => window.clearTimeout(resetId);
  }, [entryId, entryDate]);

  const isEditing = Boolean(entry?.isDelivered);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!entry) return;
    const effectiveDate = selectedDate.trim() || getTodayIsoDate();
    onConfirm(entry, effectiveDate);
  };

  const handleConfirmRevert = () => {
    if (!entry) return;
    onRevert(entry);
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

          {/* Calm Inline Revert Action (Delivered Items Only) */}
          {isEditing && (
            <div className="pt-2 border-t border-slate-100">
              {!confirmingRevert ? (
                <button
                  type="button"
                  onClick={() => setConfirmingRevert(true)}
                  className="w-full h-10 px-3 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  <span>تراجع عن التأكيد</span>
                </button>
              ) : (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2.5">
                  <p className="text-xs font-medium text-slate-700 text-center">
                    هل تريد إعادة هذه الحالة إلى «بانتظار التسليم»؟
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleConfirmRevert}
                      className="flex-1 h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      تأكيد التراجع
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingRevert(false)}
                      className="h-9 px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </form>
      )}
    </MobileBottomSheet>
  );
}
