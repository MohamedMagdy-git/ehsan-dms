'use client';

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';

const emptySubscribe = () => () => {};

export interface CollapsedSidebarTooltipProps {
  enabled: boolean;
  label: string;
  badge?: string | number | null;
  children: React.ReactNode;
  className?: string;
}

interface TooltipCoords {
  top: number;
  right: number;
}

export function CollapsedSidebarTooltip({
  enabled,
  label,
  badge,
  children,
  className,
}: CollapsedSidebarTooltipProps) {
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const updatePosition = useCallback(() => {
    const el = anchorRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setCoords({
      top: rect.top + rect.height / 2,
      right: window.innerWidth - rect.left + 12,
    });
  }, []);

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
                initial={{ opacity: 0, x: 6, scale: 0.94 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 4, scale: 0.96 }}
                transition={{
                  type: 'spring',
                  stiffness: 460,
                  damping: 32,
                  mass: 0.65,
                }}
                style={{
                  position: 'fixed',
                  top: coords.top,
                  right: coords.right,
                }}
                className="z-[45] -translate-y-1/2 pointer-events-none select-none hidden lg:block"
              >
                <div className="relative flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-md shadow-slate-900/15 border border-slate-800">
                  {/* Right-pointing caret arrow toward the sidebar icon */}
                  <span
                    aria-hidden="true"
                    className="absolute top-1/2 -translate-y-1/2 -right-1 w-2 h-2 rotate-45 bg-slate-900 border-r border-t border-slate-800 rounded-[1px]"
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
