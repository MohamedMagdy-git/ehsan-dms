'use client';

import React from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import type { AllocationItem, BeneficiaryCase, MonthlyAllocation } from '@/types';
import type { DeliveryConfirmTarget } from '@/components/custody/delivery-proof-modal';
import { buildCycleCustodyDeliveryItem } from '@/lib/delivery-proof-helpers';
import { getDefaultDeliveryNote, resolveEffectiveDeliveryNote } from '@/lib/payout-helpers';

interface ReportsQuickItemsTableProps {
  currentAllocation: MonthlyAllocation | undefined;
  activeQuickItems: AllocationItem[];
  caseMap: Map<string, BeneficiaryCase>;
  deliveredCustodyIds: string[];
  getDeliveredDate: (caseId: string, period?: string, custodyItemId?: string) => string | undefined;
  onNoteChange: (itemId: string, nextNote: string | undefined) => void;
  onSelectDeliveryTarget: (target: DeliveryConfirmTarget) => void;
}

function formatBeneficiaryDisplayName(caseObj?: BeneficiaryCase, fallbackName?: string): string {
  if (!caseObj) return fallbackName || 'غير محدد';
  const primary = caseObj.primaryName || caseObj.fullName;
  if (caseObj.secondaryName && caseObj.secondaryName.trim()) {
    return `${primary} (${caseObj.secondaryName.trim()})`;
  }
  return primary;
}

export function ReportsQuickItemsTable({
  currentAllocation,
  activeQuickItems,
  caseMap,
  deliveredCustodyIds,
  getDeliveredDate,
  onNoteChange,
  onSelectDeliveryTarget,
}: ReportsQuickItemsTableProps) {
  const handleInputChange = (item: AllocationItem, caseObj: BeneficiaryCase | undefined, rawVal: string) => {
    const hasDefaultNote = Boolean(getDefaultDeliveryNote(caseObj));
    if (rawVal === '' && !hasDefaultNote) {
      onNoteChange(item.id, undefined);
      return;
    }
    onNoteChange(item.id, rawVal);
  };

  return (
    <div className="space-y-2 pt-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
          <span>كشف الحالات الميدانية وملاحظات التسليم:</span>
          <span className="text-slate-400 font-normal">
            (يمكنك إضافة أو تعديل ملاحظات التوجيه الميداني لكل حالة قبل الطباعة)
          </span>
        </span>
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <table className="w-full text-right border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <th className="py-3 px-3 text-center w-12">م</th>
              <th className="py-3 px-4 w-72 whitespace-nowrap">اسم الحالة وشهرتها</th>
              <th className="py-3 px-4 w-36 whitespace-nowrap">المبلغ المقرر صرفه</th>
              <th className="py-3 px-3 w-36 whitespace-nowrap text-center">حالة التسليم</th>
              <th className="py-3 px-4">ملاحظات الإدارة والتسليم الميداني</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {activeQuickItems.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-400 font-medium">
                  لا توجد حالات مستحقة للصرف مطابقة للمحددات المختارة
                </td>
              </tr>
            ) : (
              activeQuickItems.map((item, idx) => {
                const caseObj = caseMap.get(item.caseId);
                const displayName = formatBeneficiaryDisplayName(caseObj, item.caseName);
                const currentNote = resolveEffectiveDeliveryNote(item, caseObj);
                const custodyItemId = currentAllocation
                  ? `cycle-${currentAllocation.id}-${item.id}`
                  : undefined;
                const deliveredDate =
                  getDeliveredDate(item.caseId, currentAllocation?.period, custodyItemId) ||
                  item.deliveredDate;
                const isDelivered =
                  (custodyItemId && deliveredCustodyIds.includes(custodyItemId)) ||
                  Boolean(deliveredDate);

                return (
                  <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-3 text-center text-slate-400 tabular-nums font-bold">
                      {idx + 1}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{displayName}</div>
                      <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <span className="tabular-nums font-semibold text-slate-700">{item.caseCode}</span>
                        <span>·</span>
                        <span>الباحث: {caseObj?.assignedResearcher || 'غير محدد'}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="text-sm font-bold text-slate-800 tabular-nums">
                        {item.approvedAmount.toLocaleString('en-US')} ج.م
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap text-center">
                      {currentAllocation && (
                        isDelivered ? (
                          <button
                            type="button"
                            onClick={() =>
                              onSelectDeliveryTarget({
                                custodyItem: buildCycleCustodyDeliveryItem({
                                  allocation: currentAllocation,
                                  item,
                                  caseObj,
                                  isDelivered: true,
                                  deliveredDate,
                                }),
                                isDelivered: true,
                                deliveredDate,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap bg-[var(--brand-tint)] hover:bg-teal-100/70 text-[var(--brand-primary)] transition-colors cursor-pointer tabular-nums"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0" />
                            <span>
                              {deliveredDate ? `تم التسليم · ${deliveredDate}` : 'تم التسليم'}
                            </span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onSelectDeliveryTarget({
                                custodyItem: buildCycleCustodyDeliveryItem({
                                  allocation: currentAllocation,
                                  item,
                                  caseObj,
                                  isDelivered: false,
                                }),
                                isDelivered: false,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap bg-slate-100 hover:bg-slate-200/80 text-slate-600 hover:text-slate-800 transition-colors cursor-pointer"
                          >
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>بانتظار التسليم</span>
                          </button>
                        )
                      )}
                    </td>

                    <td className="py-2 px-4">
                      <input
                        type="text"
                        value={currentNote}
                        onChange={(e) => handleInputChange(item, caseObj, e.target.value)}
                        placeholder="ملاحظة تسليم اختيارية للباحث..."
                        className="h-8 px-2.5 py-1 w-full rounded-lg bg-slate-50/60 hover:bg-slate-50 focus:bg-white border border-slate-200/90 focus:border-[#005756] text-xs font-medium text-slate-700 placeholder:text-xs placeholder:text-slate-400 transition-colors outline-none"
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Card Stack */}
      <div className="md:hidden space-y-3">
        {activeQuickItems.length === 0 ? (
          <div className="p-6 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs">
            لا توجد حالات مستحقة للصرف مطابقة للمحددات
          </div>
        ) : (
          activeQuickItems.map((item, idx) => {
            const caseObj = caseMap.get(item.caseId);
            const displayName = formatBeneficiaryDisplayName(caseObj, item.caseName);
            const currentNote = resolveEffectiveDeliveryNote(item, caseObj);
            const custodyItemId = currentAllocation
              ? `cycle-${currentAllocation.id}-${item.id}`
              : undefined;
            const deliveredDate =
              getDeliveredDate(item.caseId, currentAllocation?.period, custodyItemId) ||
              item.deliveredDate;
            const isDelivered =
              (custodyItemId && deliveredCustodyIds.includes(custodyItemId)) ||
              Boolean(deliveredDate);

            return (
              <div key={item.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900">{displayName}</div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span className="tabular-nums text-slate-400 font-semibold">#{idx + 1}</span>
                      <span>·</span>
                      <span className="tabular-nums font-semibold text-teal-800">{item.caseCode}</span>
                      <span>·</span>
                      <span>الباحث: {caseObj?.assignedResearcher || 'غير محدد'}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <div className="font-bold text-sm text-slate-800 tabular-nums">
                      <span>{item.approvedAmount.toLocaleString('en-US')}</span>
                      <span className="text-xs mr-0.5"> ج.م</span>
                    </div>
                    {currentAllocation && (
                      isDelivered ? (
                        <button
                          type="button"
                          onClick={() =>
                            onSelectDeliveryTarget({
                              custodyItem: buildCycleCustodyDeliveryItem({
                                allocation: currentAllocation,
                                item,
                                caseObj,
                                isDelivered: true,
                                deliveredDate,
                              }),
                              isDelivered: true,
                              deliveredDate,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap bg-[var(--brand-tint)] hover:bg-teal-100/70 text-[var(--brand-primary)] transition-colors cursor-pointer tabular-nums"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0" />
                          <span>
                            {deliveredDate ? `تم التسليم · ${deliveredDate}` : 'تم التسليم'}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onSelectDeliveryTarget({
                              custodyItem: buildCycleCustodyDeliveryItem({
                                allocation: currentAllocation,
                                item,
                                caseObj,
                                isDelivered: false,
                              }),
                              isDelivered: false,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap bg-slate-100 hover:bg-slate-200/80 text-slate-600 hover:text-slate-800 transition-colors cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>بانتظار التسليم</span>
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">
                    ملاحظة التسليم للباحث:
                  </label>
                  <input
                    type="text"
                    value={currentNote}
                    onChange={(e) => handleInputChange(item, caseObj, e.target.value)}
                    placeholder="ملاحظة تسليم اختيارية للباحث..."
                    className="h-8 px-2.5 py-1 w-full rounded-lg bg-slate-50/60 hover:bg-slate-50 focus:bg-white border border-slate-200/90 focus:border-[#005756] text-xs font-medium text-slate-700 placeholder:text-xs placeholder:text-slate-400 transition-colors outline-none"
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
