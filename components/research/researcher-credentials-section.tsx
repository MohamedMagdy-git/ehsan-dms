'use client';

import React, { useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
import {
  buildResearcherCredentialsCopyText,
  generateTemporaryPassword,
} from '@/lib/auth-credentials';

interface ResearcherCredentialsSectionProps {
  isEditMode: boolean;
  researcherName: string;
  phone: string;
  email: string;
  loginPassword: string;
  status: 'active' | 'inactive';
  passwordUpdatedAt?: string;
  onChangePassword: (nextPassword: string) => void;
  onChangeStatus: (nextStatus: 'active' | 'inactive') => void;
}

export function ResearcherCredentialsSection({
  isEditMode,
  researcherName,
  phone,
  email,
  loginPassword,
  status,
  passwordUpdatedAt,
  onChangePassword,
  onChangeStatus,
}: ResearcherCredentialsSectionProps) {
  const [showPassword, setShowPassword] = useState(true);
  const [copied, setCopied] = useState(false);

  const loginIdentifierPreview =
    phone.trim() || email.trim() || 'سيُستخدم رقم الموبايل أو البريد الإلكتروني';

  const handleGenerate = () => {
    onChangePassword(generateTemporaryPassword(8));
    setShowPassword(true);
    setCopied(false);
  };

  const handleCopyCredentials = async () => {
    const text = buildResearcherCredentialsCopyText({
      name: researcherName,
      phone,
      email,
      password: loginPassword,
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
              ? 'bg-rose-50 text-rose-700 border-rose-200/80'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
          }`}
        >
          {status === 'inactive' ? 'الحساب موقوف مؤقتاً' : 'باحث نشط'}
        </span>
      </div>

      <div className="rounded-xl bg-slate-50/90 border border-slate-200/80 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
          <span>معرّف الدخول:</span>
          <span className="font-semibold text-slate-800 tabular-nums" dir="auto">
            {loginIdentifierPreview}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="researcher-temp-password"
              className="block text-xs font-semibold text-slate-700"
            >
              كلمة المرور المؤقتة
            </label>
            {passwordUpdatedAt && (
              <span className="text-[11px] text-slate-400 tabular-nums">
                آخر تحديث: {passwordUpdatedAt}
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1">
              <input
                id="researcher-temp-password"
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                value={loginPassword}
                onChange={(e) => {
                  onChangePassword(e.target.value);
                  setCopied(false);
                }}
                placeholder="أدخل أو ولّد كلمة مرور مؤقتة"
                className="w-full h-10 pr-3 pl-10 bg-white border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-900 tracking-wide text-left placeholder:text-right placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:border-[var(--brand-primary)]"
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
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopyCredentials}
            disabled={!loginPassword.trim()}
            className="h-9 px-3.5 rounded-xl bg-[#005756] hover:bg-[#004746] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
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
              {status === 'inactive' ? 'إعادة تفعيل الحساب' : 'إيقاف الحساب مؤقتاً'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
