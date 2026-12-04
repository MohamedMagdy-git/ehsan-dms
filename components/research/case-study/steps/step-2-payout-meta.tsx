'use client';

import React from 'react';
import { Banknote, Smartphone } from 'lucide-react';
import type { PayoutMethod } from '@/types';
import { normalizeWalletDigits } from '@/lib/payout-helpers';
import type { EditCaseMetaFields } from '../types';

interface Step2PayoutMetaProps {
  phone: string;
  editMeta: EditCaseMetaFields;
  onUpdateEditMeta: (updates: Partial<EditCaseMetaFields>) => void;
}

const SOFT_SELECTED =
  'bg-[var(--brand-tint)] border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold';
const SOFT_UNSELECTED =
  'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium';

export function Step2PayoutMeta({
  phone,
  editMeta,
  onUpdateEditMeta,
}: Step2PayoutMetaProps) {
  return (
    <div className="pt-3 border-t border-slate-100 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700">
            اسم الشهرة (اللقب المتداول)
          </label>
          <input
            type="text"
            value={editMeta.secondaryName}
            onChange={(e) => onUpdateEditMeta({ secondaryName: e.target.value })}
            placeholder="مثال: أم محمد / أبو أحمد"
            className="w-full h-10 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700">
            طريقة استلام المساعدة
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'cash_researcher' as PayoutMethod, label: 'نقدي عبر الباحث', icon: Banknote },
                { id: 'e_wallet' as PayoutMethod, label: 'محفظة إلكترونية', icon: Smartphone },
              ] as const
            ).map((pm) => {
              const Icon = pm.icon;
              const active = editMeta.payoutMethod === pm.id;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => onUpdateEditMeta({ payoutMethod: pm.id })}
                  className={`h-10 px-3 rounded-xl border text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    active ? SOFT_SELECTED : SOFT_UNSELECTED
                  }`}
                >
                  <Icon size={14} className="shrink-0" />
                  <span className="truncate">{pm.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {editMeta.payoutMethod === 'e_wallet' && (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs font-bold text-slate-700">
              رقم المحفظة الإلكترونية (01xxxxxxxxx)
            </label>
            {phone.length === 11 && editMeta.walletNumber !== phone && (
              <button
                type="button"
                onClick={() => onUpdateEditMeta({ walletNumber: phone })}
                className="text-[11px] font-semibold text-[var(--brand-primary)] hover:underline cursor-pointer"
              >
                استخدام نفس رقم الموبايل
              </button>
            )}
          </div>
          <input
            type="tel"
            dir="ltr"
            maxLength={11}
            value={editMeta.walletNumber}
            onChange={(e) =>
              onUpdateEditMeta({ walletNumber: normalizeWalletDigits(e.target.value) })
            }
            placeholder="01012345678"
            className="w-full h-10 px-3 text-xs font-bold tabular-nums text-right bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
          />
        </div>
      )}
    </div>
  );
}
