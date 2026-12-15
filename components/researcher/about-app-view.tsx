'use client';

import React from 'react';
import { ArrowRight, Building2, ShieldCheck, Smartphone, WifiOff } from 'lucide-react';
import { IhsanLogo } from '@/components/ui/ihsan-logo';

interface AboutAppViewProps {
  onBack: () => void;
}

export function AboutAppView({ onBack }: AboutAppViewProps) {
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
      <div className="rounded-2xl bg-white border border-slate-200/80 p-5 text-center space-y-3">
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

      {/* Developer Attribution Card */}
      <div className="rounded-2xl bg-white border border-slate-200/80 p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <Building2 size={15} className="text-[#005756] shrink-0" aria-hidden="true" />
          <span>التصميم والتطوير</span>
        </div>
        <p className="text-sm font-bold text-slate-900 leading-relaxed">
          شركة GenSystem للأنظمة الذكية والحلول السحابية
        </p>
        <p className="text-xs text-slate-500 leading-relaxed">
          جميع الحقوق محفوظة لإدارة منظومة إحسان والجهة المطوّرة.
        </p>
      </div>

      {/* Core Operational Highlights */}
      <div className="rounded-2xl bg-white border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
        <div className="px-4 py-3.5 flex items-start gap-3">
          <WifiOff size={16} className="text-[#005756] mt-0.5 shrink-0" aria-hidden="true" />
          <div className="space-y-0.5">
            <h3 className="text-xs font-bold text-slate-800">العمل الميداني وحفظ المسودات</h3>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              تُحفظ استمارة البحث تلقائياً على جهازك وتُرسل فور توفر الاتصال بالإنترنت.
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
          <Smartphone size={16} className="text-[#005756] mt-0.5 shrink-0" aria-hidden="true" />
          <div className="space-y-0.5">
            <h3 className="text-xs font-bold text-slate-800">نسخة الإصدار الأول</h3>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              للدعم الفني أو إعادة تعيين كلمة المرور، يرجى التواصل مع إدارة الجمعية.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
