'use client';

import React from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import {
  detectRealAppUpdate,
  isChunkLoadError,
} from '@/lib/dynamic-with-retry';

interface ChunkErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string;
}

interface ChunkErrorBoundaryState {
  hasError: boolean;
  isRealUpdate: boolean;
  waitingWorker: ServiceWorker | null;
  retryNonce: number;
  isApplyingUpdate: boolean;
}

export class ChunkErrorBoundary extends React.Component<
  ChunkErrorBoundaryProps,
  ChunkErrorBoundaryState
> {
  private isMountedFlag = false;
  private checkGeneration = 0;
  private reloadFallbackTimer: number | null = null;
  private controllerChangeHandler: (() => void) | null = null;

  constructor(props: ChunkErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      isRealUpdate: false,
      waitingWorker: null,
      retryNonce: 0,
      isApplyingUpdate: false,
    };
  }

  static getDerivedStateFromError(): Partial<ChunkErrorBoundaryState> {
    return {
      hasError: true,
      isRealUpdate: false,
      waitingWorker: null,
      isApplyingUpdate: false,
    };
  }

  componentDidMount(): void {
    this.isMountedFlag = true;
  }

  componentDidUpdate(prevProps: ChunkErrorBoundaryProps): void {
    if (
      prevProps.resetKey !== this.props.resetKey &&
      this.state.hasError
    ) {
      this.checkGeneration += 1;
      this.clearReloadHandlers();
      this.setState({
        hasError: false,
        isRealUpdate: false,
        waitingWorker: null,
        isApplyingUpdate: false,
      });
    }
  }

  componentWillUnmount(): void {
    this.isMountedFlag = false;
    this.checkGeneration += 1;
    this.clearReloadHandlers();
  }

  componentDidCatch(error: unknown): void {
    if (!isChunkLoadError(error)) {
      return;
    }

    const currentGeneration = ++this.checkGeneration;
    void detectRealAppUpdate(error).then(({ isRealUpdate, waitingWorker }) => {
      if (
        !this.isMountedFlag ||
        currentGeneration !== this.checkGeneration ||
        !this.state.hasError
      ) {
        return;
      }
      if (isRealUpdate) {
        this.setState({ isRealUpdate: true, waitingWorker });
      }
    });
  }

  private clearReloadHandlers(): void {
    if (this.reloadFallbackTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.reloadFallbackTimer);
      this.reloadFallbackTimer = null;
    }
    if (
      this.controllerChangeHandler &&
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator
    ) {
      navigator.serviceWorker.removeEventListener(
        'controllerchange',
        this.controllerChangeHandler
      );
      this.controllerChangeHandler = null;
    }
  }

  private handleApplyRealUpdate = (): void => {
    if (typeof window === 'undefined' || this.state.isApplyingUpdate) return;
    this.setState({ isApplyingUpdate: true });

    const { waitingWorker } = this.state;
    if (waitingWorker && 'serviceWorker' in navigator) {
      let reloaded = false;
      const runReload = () => {
        if (reloaded) return;
        reloaded = true;
        this.clearReloadHandlers();
        window.location.reload();
      };

      this.controllerChangeHandler = runReload;
      navigator.serviceWorker.addEventListener('controllerchange', runReload);
      try {
        waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      } catch {
        runReload();
        return;
      }

      this.reloadFallbackTimer = window.setTimeout(runReload, 600);
      return;
    }

    window.location.reload();
  };

  private handleRetryTab = (): void => {
    this.checkGeneration += 1;
    this.clearReloadHandlers();
    this.setState((prev) => ({
      hasError: false,
      isRealUpdate: false,
      waitingWorker: null,
      isApplyingUpdate: false,
      retryNonce: prev.retryNonce + 1,
    }));
  };

  render() {
    if (!this.state.hasError) {
      return (
        <React.Fragment key={this.state.retryNonce}>
          {this.props.children}
        </React.Fragment>
      );
    }

    const { isRealUpdate, isApplyingUpdate } = this.state;

    const title = isRealUpdate
      ? 'يتوفر تحديث جديد للتطبيق'
      : 'تعذّر تحميل هذه الشاشة';

    const description = isRealUpdate
      ? 'اضغط للتحديث والحصول على أحدث نسخة'
      : 'تحقق من اتصال الإنترنت ثم حاول مرة أخرى';

    const buttonLabel = isRealUpdate ? 'تحديث الآن' : 'إعادة المحاولة';

    return (
      <div
        dir="rtl"
        role="alert"
        className="min-h-[340px] w-full flex items-center justify-center p-5"
      >
        <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-sm p-6 text-center space-y-4">
          <div className="mx-auto w-11 h-11 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 flex items-center justify-center">
            {isRealUpdate ? (
              <RefreshCw
                size={20}
                strokeWidth={1.8}
                className={isApplyingUpdate ? 'animate-spin text-[#005756]' : ''}
                aria-hidden="true"
              />
            ) : (
              <WifiOff size={20} strokeWidth={1.8} aria-hidden="true" />
            )}
          </div>

          <div className="space-y-1.5">
            <h2 className="text-sm font-bold text-slate-800 leading-snug">
              {title}
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              {description}
            </p>
          </div>

          <button
            type="button"
            disabled={isApplyingUpdate}
            onClick={
              isRealUpdate ? this.handleApplyRealUpdate : this.handleRetryTab
            }
            className="w-full h-10 px-4 rounded-xl bg-[#005756] hover:bg-[#004746] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-default"
          >
            <RefreshCw
              size={14}
              className={isApplyingUpdate ? 'animate-spin' : ''}
              aria-hidden="true"
            />
            <span>{buttonLabel}</span>
          </button>
        </div>
      </div>
    );
  }
}
