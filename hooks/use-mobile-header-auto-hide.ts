'use client';

import { useEffect, useRef, useState } from 'react';

const MOBILE_MAX_WIDTH_PX = 767;
const TOP_REVEAL_THRESHOLD_PX = 16;
const SCROLL_DELTA_THRESHOLD_PX = 8;
const SCROLLED_THRESHOLD_PX = 10;

function getDocumentScrollTop(): number {
  if (typeof window === 'undefined') return 0;
  const scrollingEl = document.scrollingElement;
  return Math.max(
    window.scrollY || 0,
    document.documentElement?.scrollTop || 0,
    document.body?.scrollTop || 0,
    scrollingEl?.scrollTop || 0
  );
}

function getMaxDocumentScrollTop(): number {
  if (typeof window === 'undefined') return 0;
  const scrollingEl = document.scrollingElement;
  const scrollHeight = Math.max(
    scrollingEl?.scrollHeight || 0,
    document.documentElement?.scrollHeight || 0,
    document.body?.scrollHeight || 0
  );
  return Math.max(0, scrollHeight - window.innerHeight);
}

interface UseMobileHeaderAutoHideOptions {
  /** Keep header locked visible (e.g. while mobile sidebar drawer is open). */
  lockedVisible?: boolean;
  /** Reset visibility when active section/route changes. */
  resetKey?: string;
}

interface UseMobileHeaderAutoHideResult {
  isHidden: boolean;
  isScrolled: boolean;
}

export function useMobileHeaderAutoHide({
  lockedVisible = false,
  resetKey,
}: UseMobileHeaderAutoHideOptions = {}): UseMobileHeaderAutoHideResult {
  const [hiddenByScroll, setHiddenByScroll] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [prevResetKey, setPrevResetKey] = useState(resetKey);

  const lastScrollYRef = useRef(0);
  const rafIdRef = useRef<number | null>(null);
  const lockedRef = useRef(lockedVisible);

  if (prevResetKey !== resetKey) {
    setPrevResetKey(resetKey);
    setHiddenByScroll(false);
  }

  useEffect(() => {
    lockedRef.current = lockedVisible;
    if (lockedVisible) {
      lastScrollYRef.current = Math.max(0, getDocumentScrollTop());
    }
  }, [lockedVisible]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const rafId = window.requestAnimationFrame(() => {
      const currentY = Math.max(0, getDocumentScrollTop());
      lastScrollYRef.current = currentY;
      setIsScrolled(currentY > SCROLLED_THRESHOLD_PX);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [resetKey]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    lastScrollYRef.current = Math.max(0, getDocumentScrollTop());

    const evaluateScroll = () => {
      rafIdRef.current = null;

      const rawY = getDocumentScrollTop();
      const currentY = Math.max(0, rawY);

      setIsScrolled(currentY > SCROLLED_THRESHOLD_PX);

      if (window.innerWidth > MOBILE_MAX_WIDTH_PX) {
        setHiddenByScroll(false);
        lastScrollYRef.current = currentY;
        return;
      }

      if (lockedRef.current) {
        lastScrollYRef.current = currentY;
        return;
      }

      // Always keep header visible at or near the very top (including iOS top rubber-band bounce)
      if (rawY <= TOP_REVEAL_THRESHOLD_PX) {
        setHiddenByScroll(false);
        lastScrollYRef.current = currentY;
        return;
      }

      const delta = currentY - lastScrollYRef.current;

      // Ignore micro-jitter from casual finger touches
      if (Math.abs(delta) < SCROLL_DELTA_THRESHOLD_PX) {
        return;
      }

      if (delta > 0) {
        // Scrolling down past top threshold -> smoothly hide mobile header
        setHiddenByScroll(true);
        lastScrollYRef.current = currentY;
      } else {
        // Ignore iOS bottom rubber-band bounce back when still beyond max scroll height
        const maxScrollY = getMaxDocumentScrollTop();
        if (maxScrollY > 0 && currentY >= maxScrollY) {
          lastScrollYRef.current = currentY;
          return;
        }
        // Scrolling up -> immediately reveal mobile header
        setHiddenByScroll(false);
        lastScrollYRef.current = currentY;
      }
    };

    const handleScroll = () => {
      if (rafIdRef.current !== null) return;
      rafIdRef.current = window.requestAnimationFrame(evaluateScroll);
    };

    const handleResize = () => {
      const currentY = Math.max(0, getDocumentScrollTop());
      setIsScrolled(currentY > SCROLLED_THRESHOLD_PX);
      if (window.innerWidth > MOBILE_MAX_WIDTH_PX) {
        setHiddenByScroll(false);
      }
      lastScrollYRef.current = currentY;
    };

    rafIdRef.current = window.requestAnimationFrame(evaluateScroll);

    window.addEventListener('scroll', handleScroll, { passive: true });
    document.body.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.body.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, []);

  return {
    isHidden: !lockedVisible && hiddenByScroll,
    isScrolled,
  };
}
