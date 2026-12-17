'use client';

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

const emptySubscribe = () => () => {};

export type TooltipSide = 'top' | 'bottom' | 'left';

export interface TooltipProps {
  enabled?: boolean;
  label: string;
  badge?: string | number | null;
  side?: TooltipSide;
  offset?: number;
  hideOnMobile?: boolean;
  zIndexClass?: string;
  className?: string;
  children: React.ReactNode;
}

interface TooltipCoords {
  top: number;
  left?: number;
  right?: number;
  resolvedSide: TooltipSide;
}

export function Tooltip({
  enabled = true,
  label,
  badge,
  side = 'top',
  offset = 10,
  hideOnMobile = false,
  zIndexClass = 'z-[70]',
  className = 'inline-flex',
  children,
}: TooltipProps) {
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const arrowRef = useRef<HTMLSpanElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const updatePosition = useCallback(() => {
    const el = anchorRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();

    if (side === 'left') {
      setCoords({
        top: rect.top + rect.height / 2,
        right: window.innerWidth - rect.left + offset,
        resolvedSide: 'left',
      });
      return;
    }

    const shouldFlipToBottom = side === 'top' && rect.top < 48;
    const shouldFlipToTop = side === 'bottom' && window.innerHeight - rect.bottom < 48;
    const resolvedSide: TooltipSide = shouldFlipToBottom
      ? 'bottom'
      : shouldFlipToTop
      ? 'top'
      : side;

    setCoords({
      top: resolvedSide === 'top' ? rect.top - offset : rect.bottom + offset,
      left: rect.left + rect.width / 2,
      resolvedSide,
    });
  }, [offset, side]);

  const clampHorizontalToViewport = useCallback((node: HTMLDivElement | null) => {
    if (!node || typeof window === 'undefined' || coords?.resolvedSide === 'left') return;
    node.style.transform = '';
    if (arrowRef.current) {
      arrowRef.current.style.marginLeft = '';
    }
    const rect = node.getBoundingClientRect();
    const padding = 12;
    let dx = 0;
    if (rect.left < padding) {
      dx = padding - rect.left;
    } else if (rect.right > window.innerWidth - padding) {
      dx = window.innerWidth - padding - rect.right;
    }
    if (dx !== 0) {
      node.style.transform = `translateX(${dx}px)`;
      if (arrowRef.current) {
        arrowRef.current.style.marginLeft = `${-dx}px`;
      }
    }
  }, [coords?.resolvedSide]);

  const handleShow = useCallback(() => {
    if (!enabled) return;
    updatePosition();
    setIsOpen(true);
  }, [enabled, updatePosition]);

  const handleHide = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEffect(() => {
    if (!isOpen || !enabled) return;
    const handleReposition = () => updatePosition();
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);
    return () => {
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [isOpen, enabled, updatePosition]);

  const shouldShow = enabled && isOpen && coords !== null && isClient;

  const initialMotion =
    prefersReducedMotion
      ? { opacity: 0 }
      : coords?.resolvedSide === 'left'
      ? { opacity: 0, x: 6, scale: 0.94 }
      : coords?.resolvedSide === 'bottom'
      ? { opacity: 0, y: -6, scale: 0.94 }
      : { opacity: 0, y: 6, scale: 0.94 };

  const animateMotion = prefersReducedMotion
    ? { opacity: 1 }
    : { opacity: 1, x: 0, y: 0, scale: 1 };

  const exitMotion =
    prefersReducedMotion
      ? { opacity: 0 }
      : coords?.resolvedSide === 'left'
      ? { opacity: 0, x: 4, scale: 0.96 }
      : coords?.resolvedSide === 'bottom'
      ? { opacity: 0, y: -4, scale: 0.96 }
      : { opacity: 0, y: 4, scale: 0.96 };

  const positionTransformClass =
    coords?.resolvedSide === 'left'
      ? '-translate-y-1/2'
      : coords?.resolvedSide === 'bottom'
      ? '-translate-x-1/2'
      : '-translate-x-1/2 -translate-y-full';

  const caretClass =
    coords?.resolvedSide === 'left'
      ? 'top-1/2 -translate-y-1/2 -right-1 border-r border-t'
      : coords?.resolvedSide === 'bottom'
      ? '-top-1 left-1/2 -translate-x-1/2 border-l border-t'
      : '-bottom-1 left-1/2 -translate-x-1/2 border-r border-b';

  return (
    <div
      ref={anchorRef}
      onMouseEnter={handleShow}
      onMouseLeave={handleHide}
      onMouseDown={handleHide}
      onFocus={handleShow}
      onBlur={handleHide}
      className={className}
    >
      {children}

      {isClient &&
        createPortal(
          <AnimatePresence>
            {shouldShow && coords && (
              <motion.div
                role="tooltip"
                dir="rtl"
                initial={initialMotion}
                animate={animateMotion}
                exit={exitMotion}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        type: 'spring',
                        stiffness: 460,
                        damping: 32,
                        mass: 0.65,
                      }
                }
                style={{
                  position: 'fixed',
                  top: coords.top,
                  ...(coords.left !== undefined ? { left: coords.left } : {}),
                  ...(coords.right !== undefined ? { right: coords.right } : {}),
                }}
                className={`${zIndexClass} ${positionTransformClass} pointer-events-none select-none ${
                  hideOnMobile ? 'hidden lg:block' : ''
                }`}
              >
                <div
                  ref={clampHorizontalToViewport}
                  className="relative flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-md shadow-slate-900/15 border border-slate-800"
                >
                  <span
                    ref={arrowRef}
                    aria-hidden="true"
                    className={`absolute w-2 h-2 rotate-45 bg-slate-900 border-slate-800 rounded-[1px] ${caretClass}`}
                  />
                  <span className="relative z-10 tracking-tight">{label}</span>
                  {badge !== undefined && badge !== null && badge !== '' && (
                    <span className="relative z-10 px-1.5 py-0.5 rounded-md bg-white/15 text-white/95 text-[10px] font-semibold tabular-nums leading-none">
                      {badge}
                    </span>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
