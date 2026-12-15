'use client';

import React from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import {
  isChunkLoadError,
  triggerGuardedPageReload,
} from '@/lib/dynamic-with-retry';

interface ChunkErrorBoundaryProps {
  children: React.ReactNode;
}

interface ChunkErrorBoundaryState {
  hasError: boolean;
  isChunkError: boolean;
  isOnline: boolean;
}

export class ChunkErrorBoundary extends React.Component<
  ChunkErrorBoundaryProps,
  ChunkErrorBoundaryState
> {
  constructor(props: ChunkErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      isChunkError: false,
      isOnline: typeof navigator === 'undefined' ? true : navigator.onLine,
    };
  }

  static getDerivedStateFromError(error: unknown): Partial<ChunkErrorBoundaryState> {
    return {
      hasError: true,
      isChunkError: isChunkLoadError(error),
      isOnline: typeof navigator === 'undefined' ? true : navigator.onLine,
    };
  }

  componentDidMount(): void {
    if (typeof window === 'undefined') return;
    window.addEventListener('online', this.handleOnline);
    window.addEventListener('offline', this.handleOffline);
  }

  componentWillUnmount(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('online', this.handleOnline);
    window.removeEventListener('offline', this.handleOffline);
  }

  componentDidCatch(error: unknown): void {
    const online = typeof navigator === 'undefined' ? true : navigator.onLine;
    if (online && isChunkLoadError(error)) {
      triggerGuardedPageReload();
    }
  }

  private handleOnline = () => {
    this.setState({ isOnline: true });
  };

  private handleOffline = () => {
    this.setState({ isOnline: false });
  };

  private handleAction = () => {
    if (typeof window === 'undefined') return;

    const currentlyOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
    if (!currentlyOnline) {
      this.setState({ isOnline: false });
      return;
    }

    if (this.state.isChunkError) {
      window.location.reload();
      return;
    }

    this.setState({ hasError: false, isChunkError: false, isOnline: true });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isOfflineState = !this.state.isOnline;
    const isAppUpdateState = this.state.isOnline && this.state.isChunkError;

    const title = isOfflineState
      ? 'لا يوجد اتصال بالإنترنت حالياً'
      : isAppUpdateState
        ? 'يتوفر تحديث جديد للتطبيق'
        : 'تعذر عرض الشاشة حالياً';

    const description = isOfflineState
      ? 'تأكد من اتصالك بالشبكة ثم أعد المحاولة.'
      : isAppUpdateState
        ? 'اضغط للتحديث والحصول على أحدث نسخة من التطبيق.'
        : 'يمكنك إعادة المحاولة دون فقدان بياناتك المحفوظة.';

    const buttonLabel = isAppUpdateState ? 'تحديث الآن' : 'إعادة المحاولة';

    return (
      <div
        dir="rtl"
        role="alert"
        className="min-h-[340px] w-full bg-[#F8FAFC] flex items-center justify-center p-5"
      >
        <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-sm p-6 text-center space-y-4">
          <div className="mx-auto w-11 h-11 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-600 flex items-center justify-center">
            {isOfflineState ? (
              <WifiOff size={20} strokeWidth={1.8} aria-hidden="true" />
            ) : (
              <RefreshCw size={20} strokeWidth={1.8} aria-hidden="true" />
            )}
          </div>

          <div className="space-y-1.5">
            <h2 className="text-sm font-bold text-slate-900 leading-snug">
              {title}
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              {description}
            </p>
          </div>

          <button
            type="button"
            onClick={this.handleAction}
            className="w-full h-10 px-4 rounded-xl bg-[#005756] hover:bg-[#004746] active:bg-[#003D3C] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>{buttonLabel}</span>
          </button>
        </div>
      </div>
    );
  }
}
