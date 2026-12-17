'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Banknote,
  Check,
  CheckCircle2,
  ChevronDown,
  HandCoins,
  MapPin,
  MessageSquareText,
  Pencil,
  Smartphone,
} from 'lucide-react';
import {
  formatCurrencyEgp,
  formatDeliveryDateLabel,
  formatFamiliesCountArabic,
  type ResearcherDeliveryCycleGroup,
  type ResearcherDeliveryEntry,
} from '@/lib/researcher/delivery-helpers';
import { DeliveryConfirmSheet } from './delivery-confirm-sheet';
import { DeliveryCyclePickerSheet } from './delivery-cycle-picker-sheet';

type DeliveryFilterTab = 'pending' | 'delivered';

export interface DeliveryViewProps {
  cycles: ResearcherDeliveryCycleGroup[];
  onConfirmDelivery: (entry: ResearcherDeliveryEntry, deliveredDate: string) => void;
  onRevertDelivery: (entry: ResearcherDeliveryEntry) => void;
  onSelectCase: (caseId: string) => void;
}

export function DeliveryView({
  cycles,
  onConfirmDelivery,
  onRevertDelivery,
  onSelectCase,
}: DeliveryViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedPeriod, setSelectedPeriod] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<DeliveryFilterTab>('pending');
  const [cyclePickerOpen, setCyclePickerOpen] = useState(false);
  const [sheetEntry, setSheetEntry] = useState<ResearcherDeliveryEntry | null>(null);
  const [justDeliveredIds, setJustDeliveredIds] = useState<Set<string>>(() => new Set());
  const timersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const timersMap = timersRef.current;
    return () => {
      timersMap.forEach((timerId) => window.clearTimeout(timerId));
      timersMap.clear();
    };
  }, []);

  const activeCycle = useMemo(() => {
    if (cycles.length === 0) return null;
    return cycles.find((c) => c.period === selectedPeriod) ?? cycles[0];
  }, [cycles, selectedPeriod]);

  const visibleItems = useMemo(() => {
    if (!activeCycle) return [];
    if (activeFilter === 'pending') {
      return activeCycle.items.filter(
        (item) => !item.isDelivered || justDeliveredIds.has(item.id)
      );
    }
    return activeCycle.items.filter((item) => item.isDelivered);
  }, [activeCycle, activeFilter, justDeliveredIds]);

  const handleConfirmFromSheet = (
    entry: ResearcherDeliveryEntry,
    deliveredDate: string
  ) => {
    const wasPending = !entry.isDelivered;
    setSheetEntry(null);
    onConfirmDelivery(entry, deliveredDate);

    if (wasPending && activeFilter === 'pending') {
      setJustDeliveredIds((prev) => new Set(prev).add(entry.id));
      const existing = timersRef.current.get(entry.id);
      if (existing) window.clearTimeout(existing);

      const delayMs = prefersReducedMotion ? 120 : 480;
      const timerId = window.setTimeout(() => {
        setJustDeliveredIds((prev) => {
          if (!prev.has(entry.id)) return prev;
          const next = new Set(prev);
          next.delete(entry.id);
          return next;
        });
        timersRef.current.delete(entry.id);
      }, delayMs);
      timersRef.current.set(entry.id, timerId);
    }
  };

  const handleRevertFromSheet = (entry: ResearcherDeliveryEntry) => {
    setSheetEntry(null);
    onRevertDelivery(entry);
  };

  if (!activeCycle) {
    return (
      <section
        dir="rtl"
        aria-label="التسليم"
        className="flex-1 bg-[#F8FAFC] px-4 pt-4 pb-6 space-y-4"
      >
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">التسليم</h1>

        <div className="rounded-2xl bg-white border border-slate-200/70 px-5 py-12 text-center flex flex-col items-center gap-3">
          <span className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
            <HandCoins size={22} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <div className="space-y-1 max-w-xs">
            <h2 className="text-sm font-bold text-slate-800">
              لا توجد مبالغ معتمدة للتسليم حالياً
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              ستظهر هنا الأسر المسندة إليك فور اعتماد دورة صرف شهرية من الإدارة.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const filterTabs: ReadonlyArray<{
    id: DeliveryFilterTab;
    label: string;
    count: number;
  }> = [
    { id: 'pending', label: 'بانتظار التسليم', count: activeCycle.pendingCount },
    { id: 'delivered', label: 'تم التسليم', count: activeCycle.deliveredCount },
  ];

  return (
    <section
      dir="rtl"
      aria-label="التسليم"
      className="flex-1 bg-[#F8FAFC] px-4 pt-4 pb-6 space-y-4"
    >
      {/* Header + Quiet Cycle Selector */}
      <div className="flex items-center justify-between gap-2.5">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight shrink-0">
          التسليم
        </h1>

        {cycles.length > 1 ? (
          <button
            type="button"
            onClick={() => setCyclePickerOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={cyclePickerOpen}
            className="max-w-[230px] bg-white border border-slate-200 hover:border-slate-300 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="truncate">{activeCycle.label}</span>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className="text-slate-400 shrink-0"
            />
          </button>
        ) : (
          <span className="max-w-[230px] truncate rounded-xl bg-white border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600">
            {activeCycle.label}
          </span>
        )}
      </div>

      {/* Calm Top Summary Card */}
      <div className="rounded-2xl bg-white border border-slate-200/70 p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-slate-500">إجمالي الدورة</p>
            <p className="text-2xl font-bold text-[#005756] tabular-nums tracking-tight">
              {formatCurrencyEgp(activeCycle.totalAmount)}
            </p>
          </div>

          <div className="text-left space-y-0.5 text-[11px] tabular-nums">
            <p className="text-slate-600 font-semibold">
              المُسلَّم: {formatCurrencyEgp(activeCycle.deliveredAmount)}
            </p>
            <p className="text-slate-400">
              المتبقي: {formatCurrencyEgp(activeCycle.remainingAmount)}
            </p>
          </div>
        </div>

        {/* Clean Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="font-medium text-slate-600">
              تم تسليم {activeCycle.deliveredCount} من{' '}
              {formatFamiliesCountArabic(activeCycle.totalCount)}
            </span>
            <span className="font-bold text-[#005756]">
              {activeCycle.progressPercent}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={activeCycle.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="نسبة إنجاز التسليم"
            className="h-2 w-full rounded-full bg-slate-100 overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-[#005756] transition-[width] duration-300 ease-out motion-reduce:transition-none"
              style={{ width: `${activeCycle.progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Segmented Filter with Sliding Pill */}
      <div
        role="tablist"
        aria-label="حالة التسليم"
        className="flex items-center gap-1 rounded-xl bg-slate-100/90 p-1"
      >
        {filterTabs.map((tab) => {
          const isActive = tab.id === activeFilter;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveFilter(tab.id)}
              className={`relative flex-1 min-w-0 px-3 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                isActive ? 'text-[#005756]' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="researcher-delivery-filter-pill"
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 460, damping: 36 }
                  }
                  aria-hidden="true"
                  className="absolute inset-0 rounded-lg bg-white shadow-2xs"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
              <span
                className={`relative z-10 text-[10px] font-semibold tabular-nums px-1.5 py-0.2 rounded-md transition-colors ${
                  isActive
                    ? 'bg-slate-100 text-[#005756]'
                    : 'bg-slate-200/70 text-slate-500'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Families List */}
      <motion.div
        key={`${activeCycle.period}-${activeFilter}`}
        initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: 'easeOut' }}
      >
        {visibleItems.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200/70 px-5 py-10 text-center flex flex-col items-center gap-2.5">
            <span className="w-11 h-11 rounded-2xl bg-slate-100 text-[#005756] flex items-center justify-center">
              <CheckCircle2 size={21} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <p className="text-sm font-bold text-slate-800">
              {activeFilter === 'pending'
                ? 'تم تسليم جميع الأسر في هذه الدورة'
                : 'لم يتم تسليم أي أسرة بعد'}
            </p>
            <p className="text-xs text-slate-500 leading-relaxed max-w-xs">
              {activeFilter === 'pending'
                ? 'يمكنك مراجعة السجل أو تعديل التواريخ من تبويب «تم التسليم».'
                : 'ابدأ بتأكيد تسليم الأسر من تبويب «بانتظار التسليم».'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {visibleItems.map((entry) => {
                const isCelebrating = justDeliveredIds.has(entry.id);
                const isWallet = entry.payoutMethod === 'e_wallet';

                return (
                  <motion.article
                    key={entry.id}
                    layout={!prefersReducedMotion}
                    initial={false}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            scale: 0.98,
                            height: 0,
                            marginBottom: 0,
                            transition: { duration: 0.22, ease: 'easeInOut' },
                          }
                    }
                    className={`rounded-2xl border overflow-hidden transition-colors duration-200 motion-reduce:transition-none ${
                      isCelebrating
                        ? 'bg-[#005756]/[0.04] border-[#005756]/30'
                        : 'bg-white border-slate-200/70'
                    }`}
                  >
                    <div className="p-4">
                      {/* Row 1: Family Name + Case Code + Amount */}
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onSelectCase(entry.caseId)}
                          className="min-w-0 flex-1 text-right cursor-pointer group"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <h2 className="text-sm font-bold text-slate-900 group-hover:text-[#005756] truncate transition-colors">
                              {entry.familyName}
                            </h2>
                            <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold tabular-nums">
                              {entry.caseCode}
                            </span>
                          </div>
                        </button>

                        <span className="text-base font-bold text-[#005756] tabular-nums whitespace-nowrap shrink-0">
                          {formatCurrencyEgp(entry.amount)}
                        </span>
                      </div>

                      {/* Row 2: Area + Payout Method Badge */}
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 truncate max-w-[170px]">
                          <MapPin size={12} className="text-slate-400 shrink-0" aria-hidden="true" />
                          <span className="truncate">{entry.area}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100/90 text-slate-600 text-[11px] font-medium">
                          {isWallet ? (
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

                      {entry.deliveryNote && (
                        <div className="mt-2.5 bg-slate-50 border-r-2 border-[#005756] rounded-lg px-3 py-2 text-xs text-slate-700 flex items-start gap-2">
                          <MessageSquareText
                            size={13}
                            className="text-[#005756] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <p className="leading-relaxed break-words min-w-0">
                            {entry.deliveryNote}
                          </p>
                        </div>
                      )}

                      {/* Row 3: Action Footer */}
                      <div className="mt-3.5 pt-3 border-t border-slate-100">
                        {isCelebrating ? (
                          <motion.div
                            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: 'easeOut' }}
                            className="h-10 rounded-xl bg-[#005756]/10 text-[#005756] text-xs font-bold flex items-center justify-center gap-1.5"
                          >
                            <CheckCircle2 size={16} strokeWidth={2.3} aria-hidden="true" />
                            <span>تم التسليم</span>
                          </motion.div>
                        ) : !entry.isDelivered ? (
                          <button
                            type="button"
                            onClick={() => setSheetEntry(entry)}
                            className="w-full h-10 px-4 rounded-xl bg-[#005756] hover:bg-[#004746] active:scale-[0.99] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                          >
                            <Check size={15} strokeWidth={2.4} aria-hidden="true" />
                            <span>تأكيد التسليم</span>
                          </button>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#005756] tabular-nums">
                              <CheckCircle2 size={14} strokeWidth={2.2} aria-hidden="true" />
                              <span>
                                {entry.deliveredDate
                                  ? `تم التسليم · ${formatDeliveryDateLabel(entry.deliveredDate)}`
                                  : 'تم التسليم'}
                              </span>
                            </span>

                            <button
                              type="button"
                              onClick={() => setSheetEntry(entry)}
                              className="h-8 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Pencil size={12} aria-hidden="true" />
                              <span>تعديل</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </motion.div>

      <DeliveryCyclePickerSheet
        isOpen={cyclePickerOpen}
        cycles={cycles}
        selectedPeriod={activeCycle.period}
        onSelect={(period) => {
          setSelectedPeriod(period);
          setJustDeliveredIds(new Set());
        }}
        onClose={() => setCyclePickerOpen(false)}
      />

      <DeliveryConfirmSheet
        entry={sheetEntry}
        onClose={() => setSheetEntry(null)}
        onConfirm={handleConfirmFromSheet}
        onRevert={handleRevertFromSheet}
      />
    </section>
  );
}
