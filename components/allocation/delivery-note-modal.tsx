'use client';

import React, { useEffect, useState } from 'react';
import { MessageSquarePlus, X } from 'lucide-react';
import type { AllocationItem } from '@/types';
import { ModalPortal } from '@/components/ui/modal-portal';

interface DeliveryNoteModalProps {
  item: AllocationItem;
  onClose: () => void;
  onSave: (itemId: string, note: string | undefined) => void;
}

export function DeliveryNoteModal({ item, onClose, onSave }: DeliveryNoteModalProps) {
  const [noteInput, setNoteInput] = useState<string>(() => item.deliveryNote?.trim() || '');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteInput.trim();
    onSave(item.id, trimmed ? trimmed : undefined);
  };

  return (
    <ModalPortal>
      <div
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delivery-note-modal-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
      >
        <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-xl overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[#005756]/10 text-[#005756] flex items-center justify-center shrink-0">
                <MessageSquarePlus size={16} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3
                  id="delivery-note-modal-title"
                  className="font-bold text-slate-900 text-sm truncate"
                >
                  {item.caseName}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  {item.caseCode} · ملاحظة التسليم الميداني
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer shrink-0"
              aria-label="إغلاق"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div className="space-y-1.5">
              <textarea
                rows={3}
                autoFocus
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="اكتب توجيه التسليم للباحث (اختياري)..."
                className="w-full p-3 text-xs bg-white border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-[#005756] focus:ring-2 focus:ring-[#005756]/20 transition-colors resize-none leading-relaxed"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
              <div>
                {noteInput.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => setNoteInput('')}
                    className="px-2.5 py-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50/70 rounded-lg font-medium transition-colors cursor-pointer"
                  >
                    مسح النص
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 h-9 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl font-semibold transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 h-9 bg-[#005756] hover:bg-[#004746] text-white font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  حفظ
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}
