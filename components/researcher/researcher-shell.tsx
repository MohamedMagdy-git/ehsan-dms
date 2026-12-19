'use client';

import React, { useRef } from 'react';
import { BottomNav, RESEARCHER_TAB_VIEWS, ResearcherTabId, ResearcherViewMode } from './bottom-nav';

export type { ResearcherTabId, ResearcherViewMode } from './bottom-nav';

export const RESEARCHER_MAIN_TAB_ORDER: readonly ResearcherTabId[] = [
  'home',
  'cases',
  'delivery',
  'more',
];

const EDGE_GUARD_PX = 24;
const SWIPE_THRESHOLD_PX = 60;
const SWIPE_HORIZONTAL_RATIO = 1.6;
const VERTICAL_CANCEL_PX = 10;

function hasActiveResearcherOverlay(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  // Read-only check against researcher-history's overlayStack (covers sheets, modals & More sub-views)
  const rawState = window.history.state as {
    __ihsanResearcher?: { overlayStack?: unknown };
  } | null;
  const stack = rawState?.__ihsanResearcher?.overlayStack;
  if (Array.isArray(stack) && stack.length > 0) return true;
  // Safety guard for any modal/dialog portal
  return Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'));
}

export interface ResearcherShellProps {
  activeTab: ResearcherViewMode;
  casesCount: number;
  pendingDeliveriesCount?: number;
  onTabChange: (tabId: ResearcherTabId) => void;
  onNewCase: () => void;
  children: React.ReactNode;
}

export function ResearcherShell({
  activeTab,
  casesCount,
  pendingDeliveriesCount = 0,
  onTabChange,
  onNewCase,
  children,
}: ResearcherShellProps) {
  const hasDockedNav = RESEARCHER_TAB_VIEWS.has(activeTab);
  const touchStateRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    active: boolean;
    cancelled: boolean;
  }>({
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    active: false,
    cancelled: false,
  });

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!hasDockedNav || e.touches.length !== 1 || hasActiveResearcherOverlay()) {
      touchStateRef.current.active = false;
      return;
    }

    const touch = e.touches[0];
    const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
    // Protect native OS edge-back gestures (Android / iOS)
    if (touch.clientX <= EDGE_GUARD_PX || touch.clientX >= viewportWidth - EDGE_GUARD_PX) {
      touchStateRef.current.active = false;
      return;
    }

    const target = e.target as HTMLElement | null;
    if (target) {
      if (
        target.closest(
          'input, textarea, select, [contenteditable="true"], [data-no-swipe="true"]'
        )
      ) {
        touchStateRef.current.active = false;
        return;
      }

      // Avoid hijacking gestures inside horizontally scrollable containers
      let node: HTMLElement | null = target;
      const boundary = e.currentTarget;
      while (node && node !== boundary) {
        const style = window.getComputedStyle(node);
        const isHorizontallyScrollable =
          (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
          node.scrollWidth > node.clientWidth + 2;
        if (isHorizontallyScrollable) {
          touchStateRef.current.active = false;
          return;
        }
        node = node.parentElement;
      }
    }

    touchStateRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      lastX: touch.clientX,
      lastY: touch.clientY,
      active: true,
      cancelled: false,
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const state = touchStateRef.current;
    if (!state.active || state.cancelled) return;
    if (e.touches.length !== 1) {
      state.active = false;
      return;
    }
    const touch = e.touches[0];
    state.lastX = touch.clientX;
    state.lastY = touch.clientY;
    const dx = state.lastX - state.startX;
    const dy = state.lastY - state.startY;
    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > VERTICAL_CANCEL_PX) {
      state.cancelled = true;
    }
  };

  const handleTouchEnd = () => {
    const state = touchStateRef.current;
    if (!state.active) return;
    state.active = false;
    if (state.cancelled || !hasDockedNav || hasActiveResearcherOverlay()) return;

    const dx = state.lastX - state.startX;
    const dy = state.lastY - state.startY;
    if (Math.abs(dx) < SWIPE_THRESHOLD_PX || Math.abs(dx) <= Math.abs(dy) * SWIPE_HORIZONTAL_RATIO) {
      return;
    }

    const currentIdx = RESEARCHER_MAIN_TAB_ORDER.indexOf(activeTab as ResearcherTabId);
    if (currentIdx === -1) return;

    // RTL swipe direction (matching CaseDetail): dragging right (dx > 0) moves to the next tab on the left;
    // dragging left (dx < 0) returns to the previous tab on the right.
    const nextIdx = dx > 0 ? currentIdx + 1 : currentIdx - 1;
    if (nextIdx >= 0 && nextIdx < RESEARCHER_MAIN_TAB_ORDER.length) {
      onTabChange(RESEARCHER_MAIN_TAB_ORDER[nextIdx]);
    }
  };

  const handleTouchCancel = () => {
    touchStateRef.current.active = false;
  };

  return (
    <div dir="rtl" className="min-h-screen bg-slate-200/60 sm:py-6">
      <div className="w-full max-w-[430px] mx-auto min-h-screen sm:min-h-[844px] bg-[#F8FAFC] relative flex flex-col sm:shadow-sm border-0 sm:border-x sm:border-slate-200/80 overflow-x-clip">
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchCancel}
          className={`relative z-0 flex-1 min-w-0 flex flex-col touch-pan-y ${
            hasDockedNav ? 'pb-[calc(5.25rem+env(safe-area-inset-bottom))]' : ''
          }`}
        >
          {children}
        </div>
        <BottomNav
          activeTab={activeTab}
          casesCount={casesCount}
          pendingDeliveriesCount={pendingDeliveriesCount}
          onTabChange={onTabChange}
          onNewCase={onNewCase}
        />
      </div>
    </div>
  );
}
