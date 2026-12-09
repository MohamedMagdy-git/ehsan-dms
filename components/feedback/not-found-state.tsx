'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, FileQuestion, Home } from 'lucide-react';
import { IhsanLogo } from '@/components/ui/ihsan-logo';

export function NotFoundState() {
  const router = useRouter();

  const handleGoBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
      return;
    }
    router.push('/');
  };

  return (
    <main
      dir="rtl"
      aria-labelledby="not-found-title"
      className="relative min-h-screen overflow-hidden bg-[var(--app-canvas)] text-slate-900 flex flex-col items-center justify-center px-4 py-12 select-none"
    >
      {/* Subtle radial brand aura & hairline architectural grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(0,87,86,0.09),transparent_58%),radial-gradient(circle_at_20%_82%,rgba(20,184,166,0.06),transparent_48%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.035)_1px,transparent_1px)] bg-[size:48px_48px]"
      />

      {/* Quiet Institutional Brand Header */}
      <div className="relative z-10 mb-8 flex items-center gap-2.5 text-slate-700">
        <div className="w-9 h-9 rounded-xl bg-[var(--brand-primary)] text-white flex items-center justify-center shadow-xs">
          <IhsanLogo variant="white" className="w-5 h-5" />
        </div>
        <div className="text-right leading-tight">
          <span className="block text-sm font-bold text-slate-900">منظومة إحسان</span>
          <span className="block text-[11px] text-slate-500">إدارة الحالات والتدقيق الميداني</span>
        </div>
      </div>

      {/* Central Composition: Oversized Watermark 404 + Floating Dashed Record Card */}
      <div className="relative z-10 w-full max-w-lg flex flex-col items-center text-center">
        <div className="relative w-full flex flex-col items-center justify-center pt-4 pb-2">
          {/* Bold muted 404 backdrop */}
          <span
            aria-hidden="true"
            className="tabular-nums text-[7.5rem] sm:text-[9.5rem] font-extrabold leading-none tracking-tight text-[#005756]/[0.07] select-none"
          >
            404
          </span>

          {/* Institutional Badge + Floating Dashed Field-Record Card */}
          <div className="relative -mt-16 sm:-mt-20 flex flex-col items-center gap-3.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[var(--brand-tint)] border border-[var(--brand-tint-border)] text-[var(--brand-primary)] text-xs font-semibold tracking-wide">
              <span className="w-1.5 h-1.5 rounded-xs bg-[var(--brand-primary)]" aria-hidden="true" />
              سجل غير مدرج • رمز 404
            </span>

            {/* Floating Glass Record Artifact */}
            <div className="w-64 sm:w-72 rounded-2xl bg-white/80 backdrop-blur-md border border-dashed border-[#005756]/25 shadow-[0_12px_32px_-12px_rgba(0,87,86,0.14)] p-4">
              <div className="flex items-center gap-3.5 text-right">
                <div className="w-12 h-12 rounded-xl bg-[var(--brand-tint)] border border-[var(--brand-tint-border)] flex items-center justify-center shrink-0 text-[var(--brand-primary)]">
                  <FileQuestion size={24} strokeWidth={1.8} />
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-600">استمارة مسار</span>
                    <span className="tabular-nums text-[10px] font-medium text-slate-400">REF-404</span>
                  </div>
                  <div className="space-y-1.5" aria-hidden="true">
                    <div className="h-1.5 w-full rounded-xs bg-slate-200/80" />
                    <div className="h-1.5 w-3/5 rounded-xs bg-[#005756]/15" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Calm Administrative Copy */}
        <div className="mt-6 space-y-2.5 max-w-md">
          <h1
            id="not-found-title"
            className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight"
          >
            تعذر العثور على السجل أو المسار المطلوب
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            الرابط الذي تحاول الوصول إليه غير مدرج في قاعدة البيانات الحالية، أو قد يكون تم نقله إلى الأرشيف الإداري.
          </p>
        </div>

        {/* Responsive RTL Action Buttons */}
        <div className="mt-7 w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium transition-colors"
          >
            <Home size={16} />
            <span>العودة للرئيسية</span>
          </Link>
          <button
            type="button"
            onClick={handleGoBack}
            className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-sm font-medium transition-colors cursor-pointer"
          >
            <ArrowRight size={16} />
            <span>الصفحة السابقة</span>
          </button>
        </div>
      </div>

      {/* Subtle Institutional Footer Note */}
      <p className="relative z-10 mt-10 text-xs text-slate-400">
        منظومة إحسان • نظام إدارة الحالات والتدقيق الميداني
      </p>
    </main>
  );
}
