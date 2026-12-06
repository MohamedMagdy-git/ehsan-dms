'use client';

import { useState, useRef, useCallback } from 'react';
import type React from 'react';

export function useReviewSheet(onClose: () => void) {
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startYRef = useRef<number | null>(null);
  const latestDragYRef = useRef(0);

  const handleClose = useCallback(() => {
    startYRef.current = null;
    latestDragYRef.current = 0;
    setDragY(0);
    setIsDragging(false);
    onClose();
  }, [onClose]);

  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (typeof window !== 'undefined' && window.innerWidth >= 640) return;
    if ((e.target as HTMLElement).closest('button')) return;
    const touch = e.touches[0];
    if (!touch) return;
    startYRef.current = touch.clientY;
    latestDragYRef.current = 0;
    setIsDragging(true);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (startYRef.current === null) return;
    const touch = e.touches[0];
    if (!touch) return;
    const deltaY = touch.clientY - startYRef.current;
    const nextY = deltaY > 0 ? deltaY : 0;
    latestDragYRef.current = nextY;
    setDragY(nextY);
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (startYRef.current === null) return;
    const finalDragY = latestDragYRef.current;
    startYRef.current = null;
    latestDragYRef.current = 0;
    setIsDragging(false);
    setDragY(0);

    if (finalDragY > 100) {
      onClose();
    }
  }, [onClose]);

  return {
    dragY,
    isDragging,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleClose,
  };
}
