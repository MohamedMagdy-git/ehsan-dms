'use client';

import { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { useMotionValue, animate } from 'motion/react';
import type { UnifiedModalTab } from './details-types';

export function useCaseDetailsSheet(params: {
  selectedCaseId: string | null;
  hasCurrentCase: boolean;
  activeTab: UnifiedModalTab;
  onResetAndClose: () => void;
}) {
  const { selectedCaseId, hasCurrentCase, activeTab, onResetAndClose } = params;

  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false
  );
  const [viewportHeight, setViewportHeight] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight : 800
  );
  const [sheetSnap, setSheetSnap] = useState<'half' | 'full'>('half');
  const [isClosing, setIsClosing] = useState(false);
  const [dragState, setDragState] = useState<{ isDragging: boolean; deltaY: number }>({
    isDragging: false,
    deltaY: 0,
  });

  const dragStartRef = useRef<{
    pointerId: number;
    startY: number;
    lastY: number;
    lastTime: number;
    prevY: number;
    prevTime: number;
  } | null>(null);

  const tabListRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hasPlacedIndicatorRef = useRef(false);
  const activeTabRef = useRef(activeTab);

  const indicatorX = useMotionValue(0);
  const indicatorWidth = useMotionValue(0);
  const indicatorOpacity = useMotionValue(0);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const updateViewport = () => {
      setIsMobileViewport(mq.matches);
      setViewportHeight(window.innerHeight);
    };
    mq.addEventListener('change', updateViewport);
    window.addEventListener('resize', updateViewport);
    return () => {
      mq.removeEventListener('change', updateViewport);
      window.removeEventListener('resize', updateViewport);
    };
  }, []);

  const registerTabButton = useCallback(
    (tabId: UnifiedModalTab) => (el: HTMLButtonElement | null) => {
      tabButtonRefs.current[tabId] = el;
    },
    []
  );

  const finalizeClose = useCallback(() => {
    hasPlacedIndicatorRef.current = false;
    indicatorOpacity.jump(0);
    setDragState({ isDragging: false, deltaY: 0 });
    setSheetSnap('half');
    setIsClosing(false);
    onResetAndClose();
  }, [indicatorOpacity, onResetAndClose]);

  const requestClose = useCallback(() => {
    if (isMobileViewport) {
      setIsClosing(true);
    } else {
      finalizeClose();
    }
  }, [isMobileViewport, finalizeClose]);

  const handleSheetPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isMobileViewport || isClosing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const now = performance.now();
    dragStartRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      lastY: e.clientY,
      lastTime: now,
      prevY: e.clientY,
      prevTime: now,
    };
    setDragState({ isDragging: true, deltaY: 0 });
  };

  const handleSheetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStartRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const now = performance.now();
    if (now - drag.lastTime > 16) {
      drag.prevY = drag.lastY;
      drag.prevTime = drag.lastTime;
      drag.lastY = e.clientY;
      drag.lastTime = now;
    }
    setDragState({ isDragging: true, deltaY: e.clientY - drag.startY });
  };

  const handleSheetPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStartRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStartRef.current = null;

    const deltaY = e.clientY - drag.startY;
    const dt = Math.max(16, performance.now() - drag.prevTime);
    const velocityY = (e.clientY - drag.prevY) / dt;

    if (Math.abs(deltaY) < 6) {
      setDragState({ isDragging: false, deltaY: 0 });
      setSheetSnap((prev) => (prev === 'half' ? 'full' : 'half'));
      return;
    }

    if (sheetSnap === 'half') {
      if (deltaY < -50 || velocityY < -0.45) {
        setSheetSnap('full');
        setDragState({ isDragging: false, deltaY: 0 });
      } else if (deltaY > 110 || velocityY > 0.55) {
        setDragState({ isDragging: false, deltaY: 0 });
        setIsClosing(true);
      } else {
        setDragState({ isDragging: false, deltaY: 0 });
      }
    } else {
      const closeThreshold = Math.max(240, viewportHeight * 0.36);
      if (deltaY > closeThreshold || (deltaY > 120 && velocityY > 0.75)) {
        setDragState({ isDragging: false, deltaY: 0 });
        setIsClosing(true);
      } else if (deltaY > 55 || velocityY > 0.45) {
        setSheetSnap('half');
        setDragState({ isDragging: false, deltaY: 0 });
      } else {
        setDragState({ isDragging: false, deltaY: 0 });
      }
    }
  };

  useLayoutEffect(() => {
    activeTabRef.current = activeTab;

    if (!selectedCaseId || !hasCurrentCase) {
      hasPlacedIndicatorRef.current = false;
      indicatorOpacity.jump(0);
      return;
    }

    const activeBtn = tabButtonRefs.current[activeTab];
    if (!activeBtn) return;

    const targetX = activeBtn.offsetLeft;
    const targetWidth = activeBtn.offsetWidth;
    if (targetWidth === 0) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isInitialOrSamePosition =
      !hasPlacedIndicatorRef.current ||
      prefersReducedMotion ||
      indicatorWidth.get() === 0 ||
      (indicatorX.get() === targetX && indicatorWidth.get() === targetWidth);

    if (isInitialOrSamePosition) {
      indicatorX.jump(targetX);
      indicatorWidth.jump(targetWidth);
      indicatorOpacity.jump(1);
      hasPlacedIndicatorRef.current = true;
      return;
    }

    const springTransition = {
      type: 'spring' as const,
      stiffness: 460,
      damping: 36,
      mass: 0.65,
    };

    const xAnim = animate(indicatorX, targetX, springTransition);
    const widthAnim = animate(indicatorWidth, targetWidth, springTransition);
    indicatorOpacity.jump(1);

    activeBtn.scrollIntoView({
      behavior: 'smooth',
      inline: 'nearest',
      block: 'nearest',
    });

    return () => {
      xAnim.stop();
      widthAnim.stop();
    };
  }, [selectedCaseId, hasCurrentCase, activeTab, indicatorX, indicatorWidth, indicatorOpacity]);

  useEffect(() => {
    if (!selectedCaseId || !hasCurrentCase) return;
    const tabList = tabListRef.current;
    if (!tabList) return;

    let lastObservedWidth = tabList.getBoundingClientRect().width;

    const resizeObserver = new ResizeObserver((entries) => {
      const entryWidth = entries[0]?.contentRect.width ?? tabList.getBoundingClientRect().width;
      if (Math.abs(entryWidth - lastObservedWidth) < 0.5) return;
      lastObservedWidth = entryWidth;

      const activeBtn = tabButtonRefs.current[activeTabRef.current];
      if (!activeBtn || activeBtn.offsetWidth === 0) return;

      indicatorX.jump(activeBtn.offsetLeft);
      indicatorWidth.jump(activeBtn.offsetWidth);
      indicatorOpacity.jump(1);
    });

    resizeObserver.observe(tabList);
    return () => resizeObserver.disconnect();
  }, [selectedCaseId, hasCurrentCase, indicatorX, indicatorWidth, indicatorOpacity]);

  const halfHeight = Math.round(viewportHeight * 0.82);
  const fullHeight = viewportHeight;
  const maxShrinkDelta = Math.max(0, fullHeight - halfHeight);

  let mobileHeight = sheetSnap === 'full' ? fullHeight : halfHeight;
  let mobileTranslateY = 0;

  if (dragState.isDragging) {
    if (sheetSnap === 'half') {
      if (dragState.deltaY < 0) {
        mobileHeight = Math.min(fullHeight, halfHeight - dragState.deltaY);
      } else {
        mobileTranslateY = dragState.deltaY;
      }
    } else if (dragState.deltaY > 0) {
      if (dragState.deltaY <= maxShrinkDelta) {
        mobileHeight = fullHeight - dragState.deltaY;
      } else {
        mobileHeight = halfHeight;
        mobileTranslateY = dragState.deltaY - maxShrinkDelta;
      }
    }
  }

  return {
    isMobileViewport,
    sheetSnap,
    setSheetSnap,
    isClosing,
    setIsClosing,
    isDragging: dragState.isDragging,
    mobileHeight,
    mobileTranslateY,
    fullHeight,
    tabListRef,
    registerTabButton,
    indicatorX,
    indicatorWidth,
    indicatorOpacity,
    handleSheetPointerDown,
    handleSheetPointerMove,
    handleSheetPointerEnd,
    finalizeClose,
    requestClose,
  };
}
