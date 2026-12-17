'use client';

import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, User } from 'lucide-react';
import type { ResearcherProfile } from '@/types';
import { buildResearcherCredentialsCopyText } from '@/lib/auth-credentials';

interface ResearcherCreatedConfirmProps {
  researcher: ResearcherProfile;
  email: string;
  password: string;
  onViewProfile: () => void;
  onClose: () => void;
}

export function ResearcherCreatedConfirm({
  researcher,
  email,
  password,
  onViewProfile,
  onClose,
}: ResearcherCreatedConfirmProps) {
  const [copied, setCopied] = useState(false);

  const cleanEmail = email.trim() && email.trim() !== 'غير مسجل' ? email.trim() : 'غير مسجل';
  const districtsText =
    researcher.assignedDistricts?.length > 0
      ? researcher.assignedDistricts.join(' · ')
      : 'نطاق عام';

  const handleCopyCredentials = async () => {
    const portalUrl =
      typeof window !== 'undefined' ? `${window.location.origin}/researcher` : '/researcher';
    const text = buildResearcherCredentialsCopyText({
      name: researcher.name,
      email: cleanEmail,
      password,
      portalUrl,
    });

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else if (typeof document !== 'undefined') {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.setAttribute('readonly', 'true');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        document.execCommand('copy');
        document.body.removeChild(helper);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="bg-white rounded-3xl p-6 max-w-md w-full border border-slate-200/80 relative overflow-hidden text-center my-auto animate-in fade-in duration-150"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_top,rgba(0,87,86,0.14)_0%,rgba(0,87,86,0.04)_48%,transparent_75%)]"
      />

      <div className="relative z-10 mx-auto w-14 h-14 rounded-2xl bg-[#005756]/10 text-[#005756] flex items-center justify-center mb-4">
        <CheckCircle2 size={28} />
      </div>

      <h3
        id="researcher-form-modal-title"
        className="relative z-10 text-base font-bold text-slate-900 mb-3"
      >
        تم إنشاء حساب الباحث بنجاح
      </h3>

      <div className="relative z-10 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-right space-y-2.5 text-xs mb-3.5">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
          <span className="text-slate-500 shrink-0">اسم الباحث</span>
          <span className="font-semibold text-slate-900 truncate">{researcher.name}</span>
        </div>

        <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-200/80">
          <span className="text-slate-500 shrink-0">مناطق التغطية الميدانية</span>
          <span className="font-medium text-slate-700 text-left leading-relaxed">
            {districtsText}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
          <span className="text-slate-500 shrink-0">البريد الإلكتروني (اسم الدخول)</span>
          <span className="font-semibold text-slate-900 truncate tabular-nums" dir="ltr">
            {cleanEmail}
          </span>
        </div>

        {password && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500 shrink-0">كلمة المرور</span>
            <span
              className="font-mono font-bold text-[#005756] tracking-wide select-all"
              dir="ltr"
            >
              {password}
            </span>
          </div>
        )}
      </div>

      <p className="relative z-10 text-xs text-slate-600 leading-relaxed mb-5 px-1">
        احتفظ ببيانات الدخول أو انسخها الآن لمشاركتها مع الباحث؛ لن تظهر كلمة المرور مرة أخرى بعد إغلاق هذه النافذة.
      </p>

      <div className="relative z-10 space-y-2.5">
        <button
          type="button"
          onClick={handleCopyCredentials}
          className="w-full h-11 rounded-2xl bg-[#005756] hover:bg-[#004746] text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          {copied ? (
            <>
              <Check size={15} className="shrink-0" />
              <span>تم النسخ بنجاح</span>
            </>
          ) : (
            <>
              <Copy size={15} className="shrink-0" />
              <span>نسخ بيانات الدخول</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onViewProfile}
          className="w-full h-11 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <User size={14} className="text-slate-400 shrink-0" />
          <span>عرض ملف الباحث</span>
        </button>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="relative z-10 text-xs text-slate-500 hover:text-slate-700 transition-colors py-1.5 cursor-pointer font-medium mt-3 inline-block"
      >
        إغلاق
      </button>
    </div>
  );
}
