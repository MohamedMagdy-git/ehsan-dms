'use client';

import React, { useState } from 'react';
import { User, Copy, Check } from 'lucide-react';
import type { BeneficiaryCase } from '@/types';
import {
  copyTextToClipboard,
  getEffectivePayoutMethod,
  getPayoutMethodLabel,
} from '@/lib/payout-helpers';
import { useToast } from '@/context/toast-context';

interface OverviewFollowUpCardProps {
  currentCase: BeneficiaryCase;
  canViewPII: boolean;
  isResearcherPOV: boolean;
  onOpenReassignDialog: () => void;
}

export function OverviewFollowUpCard({
  currentCase,
  canViewPII,
  isResearcherPOV,
  onOpenReassignDialog,
}: OverviewFollowUpCardProps) {
  const { toast } = useToast();
  const [copiedWallet, setCopiedWallet] = useState(false);

  const followUpRows = [
    {
      label: 'الباحث المسؤول',
      value: currentCase.assignedResearcher || 'غير معين',
      action: !isResearcherPOV ? (
        <button
          type="button"
          onClick={onOpenReassignDialog}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#005756] bg-[#005756]/[0.06] hover:bg-[#005756]/[0.12] rounded-lg transition-colors cursor-pointer shrink-0"
        >
          تغيير
        </button>
      ) : null,
    },
    {
      label: 'طريقة وصول الحالة',
      value:
        currentCase.referralSource ||
        currentCase.surveyAnswers?.mobileSurvey?.section1?.referralMethod ||
        'غير محدد',
    },
    {
      label: 'رقم المحمول',
      value: canViewPII ? currentCase.phone : '010********',
      tabular: true,
    },
    {
      label: 'طريقة الصرف',
      value: getPayoutMethodLabel(currentCase.payoutMethod),
      extra:
        getEffectivePayoutMethod(currentCase.payoutMethod) === 'e_wallet' &&
        currentCase.walletNumber ? (
          <span className="inline-flex items-center gap-1.5 mr-1.5">
            <span dir="ltr" className="tabular-nums text-[var(--brand-primary)] font-semibold">
              {canViewPII ? currentCase.walletNumber : '010********'}
            </span>
            {canViewPII && (
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyTextToClipboard(currentCase.walletNumber || '');
                  if (ok) {
                    setCopiedWallet(true);
                    toast.success('تم نسخ رقم المحفظة الإلكترونية');
                    setTimeout(() => setCopiedWallet(false), 2000);
                  }
                }}
                className="inline-flex items-center p-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 cursor-pointer"
                aria-label="نسخ رقم المحفظة"
              >
                {copiedWallet ? <Check size={11} /> : <Copy size={11} />}
              </button>
            )}
          </span>
        ) : null,
    },
    { label: 'تاريخ التسجيل', value: currentCase.registrationDate, tabular: true },
    { label: 'آخر زيارة ميدانية', value: currentCase.lastVisitDate || 'لم تتم بعد', tabular: true },
    { label: 'الزيارة الدورية القادمة', value: currentCase.nextVisitDueDate || 'غير محدد', tabular: true },
  ];

  return (
    <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
      <div className="flex items-center border-b border-slate-100 pb-2">
        <h4 className="font-bold text-slate-800 flex items-center gap-1.5 text-xs sm:text-sm">
          <User size={15} className="text-slate-400" />
          <span>بيانات المتابعة والبحث</span>
        </h4>
      </div>

      <dl className="divide-y divide-slate-100 text-xs">
        {followUpRows.map((row) => (
          <div key={row.label} className="py-2 flex items-center justify-between gap-3">
            <dt className="text-slate-500 shrink-0">{row.label}</dt>
            <dd
              className={`font-semibold text-slate-800 flex items-center justify-end flex-wrap gap-2.5 ${
                row.tabular ? 'tabular-nums' : ''
              }`}
            >
              <span>{row.value}</span>
              {row.extra}
              {row.action}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
