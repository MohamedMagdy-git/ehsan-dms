'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Eye, EyeOff, Info, Loader2, Lock, User, X } from 'lucide-react';
import { IhsanCheckbox } from '@/components/ui/ihsan-checkbox';
import { IhsanLogo } from '@/components/ui/ihsan-logo';
import { useAuth } from '@/context/auth-context';
import { DEMO_ADMIN_CREDENTIALS } from '@/lib/auth-credentials';
import { LoginBrandPanel } from './login-brand-panel';
import {
  QuranicVerseBanner,
  ResearcherCalmBackdrop,
} from './researcher-calm-backdrop';

export function LoginView() {
  const { loginWithCredentials, rememberedIdentifier, isDemoMode } = useAuth();
  const router = useRouter();

  const [identifier, setIdentifier] = useState(() => rememberedIdentifier || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showForgotNotice, setShowForgotNotice] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setMounted(true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleFillAdminDemo = () => {
    setIdentifier(DEMO_ADMIN_CREDENTIALS.identifier);
    setPassword(DEMO_ADMIN_CREDENTIALS.password);
    setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const result = await loginWithCredentials({ identifier, password, rememberMe });
      if (!result.success) {
        setErrorMessage(result.error || 'تعذر تسجيل الدخول، يرجى المحاولة مرة أخرى.');
        return;
      }

      if (result.role === 'researcher') {
        router.replace('/researcher');
      } else {
        router.replace('/');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-dvh lg:min-h-screen w-full bg-slate-50/70 lg:bg-slate-50/60 grid grid-cols-1 lg:grid-cols-2">
      {/* Right Side in RTL: Unified Login Form Area */}
      <main className="relative overflow-hidden flex flex-col justify-between px-5 py-7 lg:px-16 lg:py-10 bg-slate-50/70 lg:bg-slate-50/60">
        <div className="lg:hidden">
          <ResearcherCalmBackdrop glowPosition="top" />
        </div>

        {/* Mobile & Tablet Calm Brand Lockup + Verse */}
        <header className="relative z-10 lg:hidden pt-3 pb-5 text-center space-y-3">
          <div
            className={`w-13 h-13 mx-auto rounded-2xl bg-[#005756] text-white flex items-center justify-center shadow-xs transition-opacity duration-500 ease-out motion-reduce:transition-none motion-reduce:opacity-100 ${
              mounted ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <IhsanLogo variant="white" className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <p
              className={`text-xl font-bold text-slate-900 tracking-tight transition-opacity duration-500 ease-out motion-reduce:transition-none motion-reduce:opacity-100 ${
                mounted ? 'opacity-100' : 'opacity-0'
              }`}
            >
              منظومة إحسان
            </p>
            <div className="overflow-hidden py-0.5">
              <div
                className={`transition-all duration-700 delay-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none motion-reduce:translate-y-0 motion-reduce:opacity-100 ${
                  mounted ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
                }`}
              >
                <QuranicVerseBanner variant="login" />
              </div>
            </div>
          </div>
        </header>

        <div className="hidden lg:block h-4" aria-hidden="true" />

        {/* Centered Form Card */}
        <div className="relative z-10 w-full max-w-md lg:max-w-[400px] mx-auto my-auto lg:py-8">
          <div className="bg-white border border-slate-200/85 rounded-2xl p-5 sm:p-6 lg:p-8 shadow-[0_8px_28px_-18px_rgba(15,23,42,0.08)] lg:shadow-[0_8px_30px_-16px_rgba(15,23,42,0.08)]">
            <header className="mb-5 lg:mb-6 text-right">
              <h1 className="text-lg lg:text-2xl font-bold text-slate-900 lg:tracking-tight leading-tight">
                تسجيل الدخول
              </h1>
              <p className="text-xs lg:text-sm text-slate-500 mt-1 lg:mt-1.5 lg:leading-relaxed">
                أدخل بياناتك للمتابعة إلى منظومة إحسان
              </p>
            </header>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200/90 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-700 leading-relaxed"
                >
                  <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-600" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {showForgotNotice && (
                <div
                  role="status"
                  className="flex items-start justify-between gap-2.5 rounded-xl border border-slate-200 bg-slate-50/90 px-3.5 py-3 text-xs text-slate-700 leading-relaxed"
                >
                  <div className="flex items-start gap-2">
                    <Info size={15} className="shrink-0 mt-0.5 text-[#005756]" />
                    <span>
                      لإعادة تعيين كلمة المرور، تواصل مع الدعم الفني أو مسؤول النظام.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowForgotNotice(false)}
                    className="p-1 text-slate-400 hover:text-slate-700 rounded-md transition-colors cursor-pointer shrink-0"
                    aria-label="إغلاق التنبيه"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* Identifier Field */}
              <div className="space-y-1.5">
                <label
                  htmlFor="unified-login-identifier"
                  className="block text-xs font-semibold text-slate-700"
                >
                  {isDemoMode ? 'البريد الإلكتروني أو رقم الهاتف' : 'البريد الإلكتروني'}
                </label>
                <div className="relative">
                  <User
                    size={17}
                    aria-hidden="true"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    id="unified-login-identifier"
                    name="identifier"
                    type={isDemoMode ? 'text' : 'email'}
                    inputMode={isDemoMode ? undefined : 'email'}
                    autoComplete="username"
                    dir={identifier ? 'auto' : 'rtl'}
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder={
                      isDemoMode ? 'أدخل البريد الإلكتروني أو رقم الهاتف' : 'name@ehsan.eg'
                    }
                    className="w-full h-11 pr-10 pl-3.5 bg-white border border-slate-200 rounded-xl text-sm text-right text-slate-900 placeholder:text-slate-400 placeholder:text-right focus:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/20 focus-visible:border-[#005756] transition-colors"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="space-y-1.5">
                <label
                  htmlFor="unified-login-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  كلمة المرور
                </label>
                <div className="relative">
                  <Lock
                    size={17}
                    aria-hidden="true"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    id="unified-login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder="أدخل كلمة المرور"
                    className="w-full h-11 pr-10 pl-11 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/20 focus-visible:border-[#005756] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    className="absolute left-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100/80 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {/* Remember Me & Forgot Password Row */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <IhsanCheckbox
                  size="sm"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  label="تذكر بياناتي"
                  containerClassName="min-h-[36px]"
                  labelClassName="text-xs font-medium text-slate-600"
                />

                <button
                  type="button"
                  onClick={() => setShowForgotNotice(true)}
                  className="text-xs font-medium text-slate-500 hover:text-[#005756] transition-colors cursor-pointer py-1"
                >
                  نسيت كلمة المرور؟
                </button>
              </div>

              {/* Submit Action */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11.5 lg:h-11 mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#005756] hover:bg-[#004746] active:scale-[0.99] disabled:opacity-75 disabled:cursor-not-allowed text-white text-sm font-semibold lg:shadow-xs lg:shadow-teal-950/15 transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    <span>جاري تسجيل الدخول...</span>
                  </>
                ) : (
                  <span>تسجيل الدخول</span>
                )}
              </button>

              {/* Quiet Demo Quick-Fill Link (Demo Mode Only) */}
              {isDemoMode && (
                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={handleFillAdminDemo}
                    className="text-xs font-medium text-slate-500 hover:text-[#005756] transition-colors cursor-pointer py-1"
                  >
                    تعبئة بيانات الحساب التجريبي
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>

        {/* Quiet Unified Footer */}
        <footer className="relative z-10 pt-6 lg:pt-0 pb-1 text-center space-y-1">
          <p className="text-[11px] lg:text-xs font-medium lg:font-normal text-slate-400">منظومة إحسان · الإصدار v1.0.0</p>
          <p className="text-[11px] text-slate-400">
            شركة GenSystem للأنظمة الذكية والحلول السحابية
          </p>
        </footer>
      </main>

      {/* Left Side in RTL: Institutional Brand Showcase */}
      <LoginBrandPanel />
    </div>
  );
}
