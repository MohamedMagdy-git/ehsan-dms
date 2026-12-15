'use client';

import React, { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import PageLoading from '@/app/loading';
import { retryDynamicImport } from '@/lib/dynamic-with-retry';
import { ResearcherAuthEntry } from '@/components/auth/researcher-auth-entry';

const LoginView = dynamic(
  () => retryDynamicImport(() => import('@/components/auth/login-view').then((m) => m.LoginView)),
  { ssr: false, loading: () => <PageLoading /> }
);

export type AuthPortalTarget = 'admin' | 'researcher';

interface AuthGateProps {
  portal: AuthPortalTarget;
  children: React.ReactNode;
}

export function AuthGate({ portal, children }: AuthGateProps) {
  const { isAuthenticated, isAuthReady, role } = useAuth();
  const router = useRouter();

  const shouldRedirectToResearcher =
    isAuthReady && isAuthenticated && portal === 'admin' && role === 'researcher';

  useEffect(() => {
    if (shouldRedirectToResearcher) {
      router.replace('/researcher');
    }
  }, [router, shouldRedirectToResearcher]);

  if (!isAuthReady) {
    if (portal === 'researcher') {
      return <div className="min-h-dvh w-full bg-[#F8FAFC]" aria-busy="true" />;
    }
    return <PageLoading />;
  }

  if (!isAuthenticated) {
    return portal === 'researcher' ? <ResearcherAuthEntry /> : <LoginView />;
  }

  if (shouldRedirectToResearcher) {
    return <PageLoading />;
  }

  return <>{children}</>;
}
