'use client';

import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);

    const ua = window.navigator.userAgent;
    const iosDevice = /iPad|iPhone|iPod/i.test(ua);
    const safariBrowser = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setIsIOS(false);
    };

    const syncId = window.setTimeout(() => {
      setIsInstalled(standalone);
      setIsIOS(!standalone && iosDevice && safariBrowser);
      setMounted(true);
    }, 0);

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.clearTimeout(syncId);
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const install = useCallback(async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'accepted') {
      setIsInstalled(true);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  const isInstallable = Boolean(deferredPrompt) && !isInstalled;

  return {
    mounted,
    isInstallable,
    isInstalled,
    isIOS: isIOS && !isInstalled,
    install,
    // Researcher MoreView aliases
    canPromptInstall: isInstallable,
    isIosInstallable: isIOS && !isInstalled,
    triggerInstall: install,
  };
}

export const usePwaInstall = usePWAInstall;
