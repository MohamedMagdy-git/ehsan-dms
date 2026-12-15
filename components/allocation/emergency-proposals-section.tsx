'use client';

import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { PendingOneTimeProposal } from '@/lib/allocation-waterfall';

interface EmergencyProposalsSectionProps {
  proposals: PendingOneTimeProposal[];
  proposalAmounts: Record<string, number>;
  canEdit: boolean;
  onChangeAmount: (caseId: string, amount: number) => void;
  onApproveProposal: (proposal: PendingOneTimeProposal) => void;
  onOpenCaseDetails: (caseId: string) => void;
}

export function EmergencyProposalsSection({
  proposals,
  proposalAmounts,
  canEdit,
  onChangeAmount,
  onApproveProposal,
  onOpenCaseDetails,
}: EmergencyProposalsSectionProps) {
  if (proposals.length === 0) {
    return null;
  }

  return (
    <section
      dir="rtl"
      aria-label="حالات طارئة بانتظار الاعتماد"
      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 sm:p-4 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs sm:text-sm font-bold text-slate-900 tabular-nums">
          حالات طارئة بانتظار الاعتماد ({proposals.length})
        </h3>
      </div>

      <div className="w-full flex flex-col gap-2.5">
        {proposals.map((proposal) => {
          const currentAmount =
            proposalAmounts[proposal.caseItem.id] !== undefined
              ? proposalAmounts[proposal.caseItem.id]
              : proposal.suggestedAmount;

          return (
            <div
              key={proposal.caseItem.id}
              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
            >
              {/* Right Side: Case Identity & Full Readable Need Reason */}
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => onOpenCaseDetails(proposal.caseItem.id)}
                    className="text-sm font-bold text-slate-900 hover:text-[#005756] hover:underline cursor-pointer text-right"
                  >
                    {proposal.caseItem.fullName}
                  </button>
                  <span className="text-xs text-slate-400 tabular-nums shrink-0">
                    {proposal.caseItem.code}
                  </span>
                  <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-[#005756]/10 text-[#005756] whitespace-nowrap shrink-0">
                    صرف لمرة واحدة
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {proposal.justification}
                </p>
              </div>

              {/* Left Side: Approved Amount & Primary Approve Button */}
              <div className="flex items-center gap-2 shrink-0 self-end lg:self-center">
                <input
                  type="number"
                  lang="en"
                  dir="ltr"
                  min={50}
                  step={50}
                  aria-label={`المبلغ المعتمد للحالة ${proposal.caseItem.fullName}`}
                  disabled={!canEdit}
                  value={currentAmount || ''}
                  onChange={(e) =>
                    onChangeAmount(
                      proposal.caseItem.id,
                      Math.max(0, Number(e.target.value) || 0)
                    )
                  }
                  className="w-24 h-9 px-2.5 bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#005756] rounded-xl text-xs tabular-nums font-semibold text-slate-900 text-right focus:outline-hidden"
                />
                <span className="text-xs text-slate-500 shrink-0">ج.م</span>

                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onApproveProposal(proposal)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 h-9 bg-[#005756] hover:bg-[#004746] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <CheckCircle2 size={14} aria-hidden="true" />
                    <span>اعتماد الصرف</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
