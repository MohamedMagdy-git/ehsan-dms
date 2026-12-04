'use client';

import React, { useState } from 'react';
import { FileSpreadsheet, Download, Receipt, FileCheck2 } from 'lucide-react';
import type { BeneficiaryCase } from '@/types';
import { getEffectivePayoutMethod } from '@/lib/payout-helpers';
import type { DeliveryProofPreviewTarget } from '@/components/custody/delivery-proof-modal';
import { exportLedgerToCsv } from './details-ledger-helper';
import type { LedgerEntry } from './details-types';

interface DetailsLedgerSectionProps {
  currentCase: BeneficiaryCase;
  beneficiaryLedger: LedgerEntry[];
  fastTrackCount: number;
  onPreviewDeliveryProof: (target: DeliveryProofPreviewTarget) => void;
}

export function DetailsLedgerSection({
  currentCase,
  beneficiaryLedger,
  fastTrackCount,
  onPreviewDeliveryProof,
}: DetailsLedgerSectionProps) {
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'periodic' | 'fast_track'>('all');
  const [downloadNotice, setDownloadNotice] = useState(false);

  const filteredLedger =
    ledgerFilter === 'periodic'
      ? beneficiaryLedger.filter((e) => !e.isFastTrack)
      : ledgerFilter === 'fast_track'
        ? beneficiaryLedger.filter((e) => e.isFastTrack)
        : beneficiaryLedger;

  const totalDelivered = beneficiaryLedger
    .filter((e) => e.status === 'delivered')
    .reduce((sum, e) => sum + e.approvedAmount, 0);

  return (
    <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <FileSpreadsheet size={16} className="text-slate-400 shrink-0" />
          <h4 className="font-bold text-slate-800 text-xs sm:text-sm">
            سجل المساعدات المصروفة (كشف الحساب)
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-[11px] font-semibold tabular-nums">
            {[
              { key: 'all' as const, label: `الكل (${beneficiaryLedger.length})` },
              {
                key: 'periodic' as const,
                label: `شهرية (${beneficiaryLedger.filter((e) => !e.isFastTrack).length})`,
              },
              { key: 'fast_track' as const, label: `فورية (${fastTrackCount})` },
            ].map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setLedgerFilter(opt.key)}
                className={`px-2 py-1 rounded-md transition cursor-pointer ${
                  ledgerFilter === opt.key
                    ? 'bg-white text-slate-800'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              if (exportLedgerToCsv(currentCase, beneficiaryLedger)) {
                setDownloadNotice(true);
                setTimeout(() => setDownloadNotice(false), 3000);
              }
            }}
            disabled={beneficiaryLedger.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-semibold transition cursor-pointer disabled:opacity-50"
          >
            <Download size={12} className="text-slate-400" />
            <span>تصدير CSV</span>
          </button>
        </div>
      </div>

      {downloadNotice && (
        <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-[var(--brand-primary)] font-semibold">
          تم تحميل كشف حساب المساعدات بنجاح
        </div>
      )}

      {filteredLedger.length === 0 ? (
        <div className="py-6 text-center text-slate-500 text-xs border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
          <Receipt size={20} className="mx-auto text-slate-400 mb-1" />
          <p className="font-semibold text-slate-700">لم يتم صرف أي مساعدات لهذه الحالة حتى الآن</p>
        </div>
      ) : (
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto max-h-56">
            <table className="w-full text-right text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 text-[11px] font-semibold sticky top-0 z-10 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">الدفعة / المساعدة</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">التاريخ</th>
                  <th className="py-2.5 px-3">المصرف</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">المبلغ المنصرف</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">الحالة والإثبات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {filteredLedger.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-semibold text-slate-800">{row.batchTitle}</td>
                    <td className="py-2.5 px-3 tabular-nums text-slate-500 whitespace-nowrap">
                      {row.date}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{row.category}</td>
                    <td className="py-2.5 px-3 tabular-nums font-bold text-slate-800 whitespace-nowrap">
                      {row.approvedAmount.toLocaleString('en-US')} ج.م
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-slate-600">
                          {row.statusLabel}
                        </span>
                        {row.deliveryProof && (
                          <button
                            type="button"
                            onClick={() =>
                              onPreviewDeliveryProof({
                                caseName: currentCase.primaryName || currentCase.fullName,
                                caseCode: currentCase.code,
                                amount: row.approvedAmount,
                                batchTitle: row.batchTitle,
                                researcherName: currentCase.assignedResearcher,
                                payoutMethod: getEffectivePayoutMethod(currentCase.payoutMethod),
                                walletNumber: currentCase.walletNumber,
                                proof: row.deliveryProof!,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-50 hover:bg-slate-100 text-[var(--brand-primary)] border border-slate-200 text-[10px] font-semibold cursor-pointer"
                          >
                            <FileCheck2 size={10} />
                            <span>الإثبات</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-slate-50 px-4 py-2.5 border-t border-slate-200 flex items-center justify-between text-xs tabular-nums">
            <span className="text-slate-600">
              العمليات: <strong className="text-slate-800">{beneficiaryLedger.length}</strong>
            </span>
            <span className="font-bold text-slate-800">
              إجمالي المنصرف:{' '}
              <span className="text-[var(--brand-primary)]">
                {totalDelivered.toLocaleString('en-US')} ج.م
              </span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
