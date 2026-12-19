'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useResearcherOverlayHistory } from './researcher-history';

export interface MobileBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  ariaLabel: string;
  header: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  surfaceClassName?: string;
  bodyClassName?: string;
  zIndexClassName?: string;
}

const DEFAULT_VH = 80;

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'button, a, input, select, textarea, [role="button"], [role="tab"], [data-no-sheet-drag="true"]'
    )
  );
}

export function MobileBottomSheet({
  isOpen,
  onClose,
  ariaLabel,
  header,
  footer,
  children,
  surfaceClassName = 'bg-white',
  bodyClassName = 'flex-1 min-h-0 overflow-y-auto overscroll-contain',
  zIndexClassName = 'z-[70]',
}: MobileBottomSheetProps) {
  const prefersReducedMotion = useReducedMotion();
  const sheetHistoryId = `sheet-${useId()}`;
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragDeltaY, setDragDeltaY] = useState(0);

  const dragStartYRef = useRef<number | null>(null);
  const dragStartTimeRef = useRef<number>(0);
  const pointerIdRef = useRef<number | null>(null);

  useResearcherOverlayHistory(sheetHistoryId, isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleClose = () => {
    setIsDragging(false);
    setDragDeltaY(0);
    setIsExpanded(false);
    onClose();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (isInteractiveTarget(e.target)) return;

    dragStartYRef.current = e.clientY;
    dragStartTimeRef.current = performance.now();
    pointerIdRef.current = e.pointerId;
    setIsDragging(true);
    setDragDeltaY(0);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture restrictions on synthetic events
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || dragStartYRef.current === null) return;
    if (pointerIdRef.current !== null && e.pointerId !== pointerIdRef.current) return;
    setDragDeltaY(e.clientY - dragStartYRef.current);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || dragStartYRef.current === null) return;

    const deltaY = e.clientY - dragStartYRef.current;
    const elapsed = Math.max(performance.now() - dragStartTimeRef.current, 1);
    const velocity = deltaY / elapsed; // px per ms

    if (pointerIdRef.current !== null) {
      try {
        e.currentTarget.releasePointerCapture(pointerIdRef.current);
      } catch {
        // Ignore release errors
      }
    }

    dragStartYRef.current = null;
    pointerIdRef.current = null;
    setIsDragging(false);
    setDragDeltaY(0);

    if (!isExpanded) {
      if (deltaY < -52 || velocity < -0.42) {
        setIsExpanded(true);
      } else if (deltaY > 90 || velocity > 0.55) {
        handleClose();
      }
    } else {
      if (deltaY > 210 || velocity > 0.85) {
        handleClose();
      } else if (deltaY > 60 || velocity > 0.35) {
        setIsExpanded(false);
      }
    }
  };

  if (typeof document === 'undefined') return null;

  const viewportH = typeof window !== 'undefined' ? window.innerHeight || 800 : 800;
  const maxGrowPx = Math.round(viewportH * ((100 - DEFAULT_VH) / 100));

  const pullingUpPx = isDragging && !isExpanded && dragDeltaY < 0
    ? Math.min(Math.abs(dragDeltaY), maxGrowPx)
    : 0;
  const pullingDownPx = isDragging && dragDeltaY > 0 ? dragDeltaY : 0;

  const targetHeight = isExpanded
    ? '100dvh'
    : pullingUpPx > 0
      ? `calc(${DEFAULT_VH}dvh + ${pullingUpPx}px)`
      : `${DEFAULT_VH}dvh`;

  const isVisuallyFull = isExpanded || pullingUpPx >= maxGrowPx - 4;

  return createPortal(
    <AnimatePresence
      onExitComplete={() => {
        setIsExpanded(false);
        setIsDragging(false);
        setDragDeltaY(0);
      }}
    >
      {isOpen && (
        <motion.div
          key="mobile-bottom-sheet-backdrop"
          dir="rtl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: 'easeOut' }}
          className={`fixed inset-0 ${zIndexClassName} flex items-end justify-center bg-slate-900/30 backdrop-blur-[1px]`}
          onClick={handleClose}
        >
          <motion.div
            key="mobile-bottom-sheet-panel"
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            onClick={(e) => e.stopPropagation()}
            initial={prefersReducedMotion ? { y: 0 } : { y: '100%' }}
            animate={{ y: pullingDownPx, height: targetHeight }}
            exit={prefersReducedMotion ? { opacity: 0 } : { y: '100%' }}
            transition={
              isDragging || prefersReducedMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 360, damping: 36, mass: 0.9 }
            }
            className={`w-full max-w-[430px] flex flex-col border-x border-slate-200 shadow-sm pb-[env(safe-area-inset-bottom)] overflow-hidden transition-[border-radius] duration-200 motion-reduce:transition-none ${surfaceClassName} ${
              isVisuallyFull ? 'rounded-t-none border-t-0' : 'rounded-t-3xl border-t'
            }`}
          >
            {/* Draggable Handle + Header Zone */}
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishDrag}
              onPointerCancel={finishDrag}
              className="shrink-0 touch-none select-none cursor-grab active:cursor-grabbing"
            >
              <div className="pt-2.5 pb-1 flex justify-center">
                <span
                  aria-hidden="true"
                  className="w-10 h-1 rounded-full bg-slate-200"
                />
              </div>
              {header}
            </div>

            {/* Scrollable Body */}
            <div className={bodyClassName}>{children}</div>

            {/* Optional Sticky Footer */}
            {footer && <div className="shrink-0">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
