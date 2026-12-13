'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import type { ToastAction, ToastItem, ToastVariant } from '@/components/common/toast-viewport';

const ToastViewport = dynamic(
  () => import('@/components/common/toast-viewport').then((m) => m.ToastViewport),
  { ssr: false }
);

export interface ToastOptions {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
  action?: ToastAction;
}

export type ToastInput = string | ToastOptions;

interface ToastContextValue {
  showToast: (input: ToastInput) => string;
  dismissToast: (id: string) => void;
  toast: {
    show: (input: ToastInput) => string;
    success: (title: string, options?: Omit<ToastOptions, 'title' | 'variant'>) => string;
    info: (title: string, options?: Omit<ToastOptions, 'title' | 'variant'>) => string;
    warning: (title: string, options?: Omit<ToastOptions, 'title' | 'variant'>) => string;
    error: (title: string, options?: Omit<ToastOptions, 'title' | 'variant'>) => string;
  };
}

const DEFAULT_DURATION_MS = 3800;
const ACTION_TOAST_DURATION_MS = 5500;
const MAX_VISIBLE_TOASTS = 3;

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback((input: ToastInput): string => {
    const normalized: ToastOptions =
      typeof input === 'string' ? { title: input } : input;

    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const nextItem: ToastItem = {
      id,
      title: normalized.title,
      description: normalized.description,
      variant: normalized.variant ?? 'success',
      duration:
        normalized.duration ??
        (normalized.action ? ACTION_TOAST_DURATION_MS : DEFAULT_DURATION_MS),
      action: normalized.action,
    };

    setToasts((prev) => {
      // Avoid stacking identical messages back-to-back
      const filtered = prev.filter((item) => item.title !== nextItem.title);
      return [...filtered, nextItem].slice(-MAX_VISIBLE_TOASTS);
    });

    return id;
  }, []);

  const toastHelpers = useMemo(
    () => ({
      show: showToast,
      success: (title: string, options?: Omit<ToastOptions, 'title' | 'variant'>) =>
        showToast({ ...options, title, variant: 'success' }),
      info: (title: string, options?: Omit<ToastOptions, 'title' | 'variant'>) =>
        showToast({ ...options, title, variant: 'info' }),
      warning: (title: string, options?: Omit<ToastOptions, 'title' | 'variant'>) =>
        showToast({ ...options, title, variant: 'warning' }),
      error: (title: string, options?: Omit<ToastOptions, 'title' | 'variant'>) =>
        showToast({ ...options, title, variant: 'error' }),
    }),
    [showToast]
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      showToast,
      dismissToast,
      toast: toastHelpers,
    }),
    [showToast, dismissToast, toastHelpers]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toasts.length > 0 && <ToastViewport toasts={toasts} onDismiss={dismissToast} />}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
