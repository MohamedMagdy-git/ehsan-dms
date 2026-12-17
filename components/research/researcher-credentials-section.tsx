'use client';

import React, { useState } from 'react';
import { Check, Copy, Eye, EyeOff, KeyRound, RefreshCw } from 'lucide-react';
import {
  buildResearcherCredentialsCopyText,
  generateTemporaryPassword,
} from '@/lib/auth-credentials';

interface ResearcherCredentialsSectionProps {
  isEditMode: boolean;
  isDemoMode: boolean;
  researcherName: string;
  email: string;
  loginPassword: string;
  status: 'active' | 'inactive';
  passwordUpdatedAt?: string;
  onChangePassword: (nextPassword: string) => void;
  onChangeStatus: (nextStatus: 'active' | 'inactive') => void;
}

export function ResearcherCredentialsSection({
  isEditMode,
  isDemoMode,
  researcherName,
  email,
  loginPassword,
  status,
  passwordUpdatedAt,
  onChangePassword,
  onChangeStatus,
}: ResearcherCredentialsSectionProps) {
  const [showPassword, setShowPassword] = useState(true);
  const [copied, setCopied] = useState(false);

  const cleanEmail =
    email.trim() && email.trim() !== 'غير مسجل' ? email.trim() : '';
  const hasValidEmail = Boolean(cleanEmail);
  const isLiveEditMode = !isDemoMode && isEditMode;

  const handleGenerate = () => {
    onChangePassword(generateTemporaryPassword(8));
    setShowPassword(true);
    setCopied(false);
  };

  const handleCopyCredentials = async () => {
    if (!hasValidEmail) return;

    const text = buildResearcherCredentialsCopyText({
      name: researcherName,
      email: cleanEmail,
      password: loginPassword.trim() || undefined,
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
    <div className="pt-3 border-t border-slate-100 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <KeyRound size={14} className="text-[#005756] shrink-0" />
          <span className="text-xs font-bold text-slate-800">بيانات الدخول</span>
        </div>

        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${
            status === 'inactive'
              ? 'bg-slate-100 text-slate-600 border-slate-200/80'
              : 'bg-[#005756]/[0.06] text-[#005756] border-[#005756]/20'
          }`}
        >
          {status === 'inactive' ? 'حساب موقوف' : 'حساب نشط'}
        </span>
      </div>

      <div className="rounded-xl bg-slate-50/90 border border-slate-200/80 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
          <span>البريد الإلكتروني للدخول:</span>
          <span
            className={`font-semibold tabular-nums ${
              hasValidEmail ? 'text-slate-800' : 'text-slate-400 font-normal'
            }`}
            dir={hasValidEmail ? 'ltr' : 'rtl'}
          >
            {cleanEmail || 'يرجى إضافة البريد الإلكتروني للباحث أولاً'}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="researcher-login-password"
              className="block text-xs font-semibold text-slate-700"
            >
              {isLiveEditMode ? 'كلمة مرور جديدة (اختياري)' : 'كلمة المرور'}
            </label>
            {isDemoMode && passwordUpdatedAt && (
              <span className="text-[11px] text-slate-400 tabular-nums">
                آخر تحديث: {passwordUpdatedAt}
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1">
              <input
                id="researcher-login-password"
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                value={loginPassword}
                onChange={(e) => {
                  onChangePassword(e.target.value);
                  setCopied(false);
                }}
                placeholder={
                  isLiveEditMode
                    ? 'أدخل كلمة مرور جديدة (6 أحرف على الأقل)'
                    : 'أدخل أو ولّد كلمة المرور'
                }
                className="w-full h-10 pr-3 pl-10 bg-white border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-900 tracking-wide text-left placeholder:text-right placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#005756] focus-visible:border-[#005756]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                className="absolute left-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>

            <button
              type="button"
              onClick={handleGenerate}
              className="h-10 px-3 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <RefreshCw size={13} className="text-[#005756] shrink-0" />
              <span>{isEditMode ? 'إعادة تعيين كلمة المرور' : 'توليد تلقائي'}</span>
            </button>
          </div>

          {isLiveEditMode && (
            <p className="text-[11px] text-slate-500">
              اترك الحقل فارغاً للإبقاء على كلمة المرور الحالية
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopyCredentials}
            disabled={!hasValidEmail}
            title={!hasValidEmail ? 'يرجى إضافة البريد الإلكتروني للباحث أولاً' : undefined}
            className="h-9 px-3.5 rounded-xl bg-[#005756] hover:bg-[#004746] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check size={14} className="shrink-0" />
                <span>تم نسخ بيانات الدخول</span>
              </>
            ) : (
              <>
                <Copy size={14} className="shrink-0" />
                <span>نسخ بيانات الدخول</span>
              </>
            )}
          </button>

          {isEditMode && (
            <button
              type="button"
              onClick={() =>
                onChangeStatus(status === 'inactive' ? 'active' : 'inactive')
              }
              className="h-9 px-3 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
            >
              {status === 'inactive' ? 'تفعيل الحساب' : 'إيقاف الحساب'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
