'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { CustodyDeliveryItem } from '@/types';
import { getTodayIsoDate } from '@/lib/delivery-proof-helpers';
import { CheckCircle2, X } from 'lucide-react';

export interface DeliveryConfirmTarget {
  custodyItem: CustodyDeliveryItem;
  isDelivered: boolean;
  deliveredDate?: string;
}

interface DeliveryConfirmModalProps {
  target: DeliveryConfirmTarget | null;
  onClose: () => void;
  onConfirm: (item: CustodyDeliveryItem, deliveredDate: string) => void;
  onRevert?: (item: CustodyDeliveryItem) => void;
}

function DeliveryConfirmDialogBody({
  target,
  onClose,
  onConfirm,
  onRevert,
}: {
  target: DeliveryConfirmTarget;
  onClose: () => void;
  onConfirm: (item: CustodyDeliveryItem, deliveredDate: string) => void;
  onRevert?: (item: CustodyDeliveryItem) => void;
}) {
  const { custodyItem, isDelivered, deliveredDate: initialDate } = target;
  const [deliveryDate, setDeliveryDate] = useState<string>(
    () => (isDelivered && initialDate ? initialDate : getTodayIsoDate())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedDate = deliveryDate.trim() || getTodayIsoDate();
    onConfirm(custodyItem, resolvedDate);
    onClose();
  };

  const handleRevert = () => {
    if (!onRevert) return;
    onRevert(custodyItem);
    onClose();
  };

  return (
    <div
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delivery-confirm-title"
        className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border-t sm:border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <h3
            id="delivery-confirm-title"
            className="text-sm sm:text-base font-bold text-slate-900 truncate"
          >
            تأكيد التسليم
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 text-xs">
          {/* Case & Amount Summary */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-bold text-sm text-slate-900 truncate">
                {custodyItem.caseName}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums truncate">
                {custodyItem.caseCode}
              </div>
            </div>
            <span className="text-sm sm:text-base font-bold text-[var(--brand-primary)] tabular-nums whitespace-nowrap shrink-0">
              {custodyItem.amount.toLocaleString('en-US')} ج.م
            </span>
          </div>

          {/* Delivery Date Input */}
          <div className="space-y-1.5">
            <label
              htmlFor="delivery-date-input"
              className="font-bold text-slate-800 block"
            >
              تاريخ التسليم
            </label>
            <input
              id="delivery-date-input"
              type="date"
              required
              dir="ltr"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="w-full h-10 px-3 py-2 bg-white border border-slate-200 focus:border-[var(--brand-primary)] rounded-xl text-xs text-slate-900 tabular-nums focus:outline-hidden focus:ring-1 focus:ring-[var(--brand-primary)]"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
            <div>
              {isDelivered && onRevert && (
                <button
                  type="button"
                  onClick={handleRevert}
                  className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:text-rose-700 hover:bg-rose-50 hover:border-rose-200 font-semibold transition-colors cursor-pointer"
                >
                  تراجع عن التسليم
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 mr-auto">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold transition-colors cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <CheckCircle2 size={15} className="shrink-0" />
                <span>تأكيد التسليم</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DeliveryConfirmModal({
  target,
  onClose,
  onConfirm,
  onRevert,
}: DeliveryConfirmModalProps) {
  if (!target || typeof document === 'undefined') return null;

  return createPortal(
    <DeliveryConfirmDialogBody
      key={`${target.custodyItem.id}-${target.isDelivered ? '1' : '0'}-${target.deliveredDate || ''}`}
      target={target}
      onClose={onClose}
      onConfirm={onConfirm}
      onRevert={onRevert}
    />,
    document.body
  );
}
