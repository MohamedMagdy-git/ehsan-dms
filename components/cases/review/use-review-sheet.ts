'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import type React from 'react';

export function useReviewSheet(params: { isOpen: boolean; onClose: () => void }) {
  const { isOpen, onClose } = params;

  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false
  );
  const [isClosing, setIsClosing] = useState(false);
  const [dragState, setDragState] = useState<{ isDragging: boolean; offsetY: number }>({
    isDragging: false,
    offsetY: 0,
  });

  const dragStartRef = useRef<{
    pointerId: number;
    startY: number;
    prevY: number;
    prevTime: number;
    lastY: number;
    lastTime: number;
  } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const updateViewport = () => setIsMobileViewport(mq.matches);
    mq.addEventListener('change', updateViewport);
    return () => mq.removeEventListener('change', updateViewport);
  }, []);

  const finalizeClose = useCallback(() => {
    setDragState({ isDragging: false, offsetY: 0 });
    setIsClosing(false);
    onClose();
  }, [onClose]);

  const requestClose = useCallback(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isMobileViewport && !prefersReduced && isOpen) {
      setIsClosing(true);
    } else {
      finalizeClose();
    }
  }, [isMobileViewport, isOpen, finalizeClose]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isMobileViewport || isClosing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const now = performance.now();
    dragStartRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      prevY: e.clientY,
      prevTime: now,
      lastY: e.clientY,
      lastTime: now,
    };
    setDragState({ isDragging: true, offsetY: 0 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStartRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const now = performance.now();
    if (now - drag.lastTime > 16) {
      drag.prevY = drag.lastY;
      drag.prevTime = drag.lastTime;
      drag.lastY = e.clientY;
      drag.lastTime = now;
    }
    const deltaY = Math.max(0, e.clientY - drag.startY);
    setDragState({ isDragging: true, offsetY: deltaY });
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStartRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStartRef.current = null;

    const deltaY = e.clientY - drag.startY;
    const dt = Math.max(16, performance.now() - drag.prevTime);
    const velocityY = (e.clientY - drag.prevY) / dt;

    if (deltaY > 110 || velocityY > 0.55) {
      setDragState({ isDragging: false, offsetY: 0 });
      setIsClosing(true);
      return;
    }

    setDragState({ isDragging: false, offsetY: 0 });
  };

  return {
    isMobileViewport,
    isClosing,
    isDragging: dragState.isDragging,
    offsetY: dragState.offsetY,
    handlePointerDown,
    handlePointerMove,
    handlePointerEnd,
    finalizeClose,
    requestClose,
  };
}
