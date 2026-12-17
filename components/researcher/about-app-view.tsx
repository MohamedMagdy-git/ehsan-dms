'use client';

import React, { useSyncExternalStore } from 'react';
import { ArrowRight, Building2, Headphones, ShieldCheck, WifiOff } from 'lucide-react';
import { IhsanLogo } from '@/components/ui/ihsan-logo';
import { useOnlineStatus } from '@/hooks/use-online-status';
import {
  readResearcherOfflineQueue,
  RESEARCHER_OFFLINE_QUEUE_EVENT,
} from '@/lib/researcher/offline-queue';

interface AboutAppViewProps {
  onBack: () => void;
}

function subscribeOfflineQueue(callback: () => void): () => void {
  window.addEventListener(RESEARCHER_OFFLINE_QUEUE_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(RESEARCHER_OFFLINE_QUEUE_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

function getOfflineQueueSnapshot(): number {
  return readResearcherOfflineQueue().length;
}

function getOfflineQueueServerSnapshot(): number {
  return 0;
}

function formatPendingSyncLabel(count: number): string {
  if (count <= 0) return 'جميع الملفات مرسلة';
  if (count === 1) return 'دراسة واحدة بانتظار المزامنة';
  if (count === 2) return 'دراستان بانتظار المزامنة';
  if (count >= 3 && count <= 10) return `${count} دراسات بانتظار المزامنة`;
  return `${count} دراسة بانتظار المزامنة`;
}

export function AboutAppView({ onBack }: AboutAppViewProps) {
  const { isOnline } = useOnlineStatus();
  const pendingSyncCount = useSyncExternalStore(
    subscribeOfflineQueue,
    getOfflineQueueSnapshot,
    getOfflineQueueServerSnapshot
  );

  return (
    <section
      dir="rtl"
      aria-label="عن التطبيق"
      className="flex-1 bg-[#F8FAFC] px-4 pt-4 pb-6 space-y-4"
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onBack}
          aria-label="الرجوع إلى المزيد"
          className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
        >
          <ArrowRight size={17} />
        </button>
        <h1 className="text-slate-900 font-bold text-xl tracking-tight">عن التطبيق</h1>
      </div>

      {/* App Identity Card */}
      <div className="rounded-2xl bg-white border border-slate-200/70 p-5 text-center space-y-3">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#005756] text-white flex items-center justify-center">
          <IhsanLogo variant="white" className="w-8 h-8" />
        </div>

        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900">
            منظومة إحسان للبحث الميداني
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
            تطبيق مخصص للباحثين الميدانيين لتوثيق الزيارات واستيفاء ملفات الأسر ومتابعة الاستحقاق بكرامة ودقة.
          </p>
        </div>

        <div className="pt-1 flex items-center justify-center">
          <span className="inline-flex items-center px-3 py-1 rounded-lg bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-700 tabular-nums">
            الإصدار v1.0.0
          </span>
        </div>
      </div>

      {/* Calm Device App Status Card */}
      <div className="rounded-2xl bg-white border border-slate-200/70 divide-y divide-slate-200/70 overflow-hidden">
        <div className="px-4 py-3">
          <h3 className="text-xs font-bold text-slate-800">
            حالة التطبيق على هذا الجهاز
          </h3>
        </div>

        <div className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
          <span className="text-slate-500">حالة الاتصال</span>
          <span className="font-semibold text-slate-700">
            {isOnline ? 'متصل بالشبكة' : 'غير متصل'}
          </span>
        </div>

        <div className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
          <span className="text-slate-500">حالة المزامنة</span>
          <span className="font-semibold text-slate-700 tabular-nums">
            {formatPendingSyncLabel(pendingSyncCount)}
          </span>
        </div>
      </div>

      {/* Developer Attribution Card */}
      <div className="rounded-2xl bg-white border border-slate-200/70 p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <Building2 size={15} className="text-[#005756] shrink-0" aria-hidden="true" />
          <span>التصميم والتطوير</span>
        </div>
        <p className="text-sm font-bold text-slate-900 leading-relaxed">
          شركة GenSystem للأنظمة الذكية والحلول السحابية
        </p>
        <p className="text-xs text-slate-500 leading-relaxed">
          جميع الحقوق محفوظة لإدارة منظومة إحسان والجهة المطوّرة © 2026
        </p>
      </div>

      {/* Core Operational Highlights */}
      <div className="rounded-2xl bg-white border border-slate-200/70 divide-y divide-slate-200/70 overflow-hidden">
        <div className="px-4 py-3.5 flex items-start gap-3">
          <WifiOff size={16} className="text-[#005756] mt-0.5 shrink-0" aria-hidden="true" />
          <div className="space-y-0.5">
            <h3 className="text-xs font-bold text-slate-800">العمل الميداني وحفظ المسودات</h3>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              تُحفظ المسودات والمرفقات محلياً على جهازك أثناء الزيارة، وتُرسل الدراسات وتأكيدات التسليم المعلّقة تلقائياً فور عودة الاتصال.
            </p>
          </div>
        </div>

        <div className="px-4 py-3.5 flex items-start gap-3">
          <ShieldCheck size={16} className="text-[#005756] mt-0.5 shrink-0" aria-hidden="true" />
          <div className="space-y-0.5">
            <h3 className="text-xs font-bold text-slate-800">حماية خصوصية الأسر</h3>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              تظهر لكل باحث ملفات الأسر المسندة إليه فقط لحفظ سرية البيانات وكرامة المستفيدين.
            </p>
          </div>
        </div>

        <div className="px-4 py-3.5 flex items-start gap-3">
          <Headphones size={16} className="text-[#005756] mt-0.5 shrink-0" aria-hidden="true" />
          <div className="space-y-0.5">
            <h3 className="text-xs font-bold text-slate-800">الدعم الفني وإدارة الحساب</h3>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              لطلب المساعدة الفنية أو تغيير كلمة المرور، تواصل مع إدارة الجمعية.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
