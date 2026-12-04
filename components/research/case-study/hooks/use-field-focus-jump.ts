'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { SurveyStepNumber } from '../types';

export interface UseFieldFocusJumpOptions {
  isOpen: boolean;
  currentStep: number;
  goToStep: (step: number) => void;
  scrollContainerRef: RefObject<HTMLDivElement | null>;
}

const HIGHLIGHT_CLASS = 'survey-field-focus-highlight';

function focusTargetElement(el: HTMLElement) {
  const tag = el.tagName;
  const isNativeFocusable =
    (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') &&
    !(el as HTMLButtonElement | HTMLInputElement).disabled;

  if (isNativeFocusable) {
    el.focus({ preventScroll: true });
    return;
  }

  const descendant = el.querySelector<HTMLElement>(
    'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled])'
  );
  if (descendant) {
    descendant.focus({ preventScroll: true });
    return;
  }

  if (!el.hasAttribute('tabindex')) {
    el.setAttribute('tabindex', '-1');
  }
  el.focus({ preventScroll: true });
}

export interface FieldJumpTarget {
  fieldId: string;
  tick: number;
}

export function useFieldFocusJump({
  isOpen,
  currentStep,
  goToStep,
  scrollContainerRef,
}: UseFieldFocusJumpOptions) {
  const pendingFieldIdRef = useRef<string | null>(null);
  const highlightedElRef = useRef<HTMLElement | null>(null);
  const clearHighlightTimerRef = useRef<number | null>(null);
  const [lastJumpTarget, setLastJumpTarget] = useState<FieldJumpTarget | null>(null);

  const clearHighlight = useCallback(() => {
    if (clearHighlightTimerRef.current !== null) {
      window.clearTimeout(clearHighlightTimerRef.current);
      clearHighlightTimerRef.current = null;
    }
    if (highlightedElRef.current) {
      highlightedElRef.current.classList.remove(HIGHLIGHT_CLASS);
      highlightedElRef.current = null;
    }
  }, []);

  const handleStepOrFieldJump = useCallback(
    (step: SurveyStepNumber | number, fieldId?: string) => {
      clearHighlight();
      if (fieldId) {
        pendingFieldIdRef.current = fieldId;
        setLastJumpTarget((prev) => ({
          fieldId,
          tick: (prev?.tick ?? 0) + 1,
        }));
        goToStep(step);
      } else {
        pendingFieldIdRef.current = null;
        setLastJumpTarget(null);
        goToStep(step);
        scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [clearHighlight, goToStep, scrollContainerRef]
  );

  useEffect(() => {
    if (!isOpen) {
      pendingFieldIdRef.current = null;
      clearHighlight();
      return;
    }

    const targetId = pendingFieldIdRef.current;
    if (!targetId) return;
    pendingFieldIdRef.current = null;

    let rafId = 0;
    let attempts = 0;
    const maxAttempts = 4;

    const tryFocus = () => {
      const el = document.getElementById(targetId);
      if (!el) {
        attempts += 1;
        if (attempts < maxAttempts) {
          rafId = window.requestAnimationFrame(tryFocus);
        }
        return;
      }

      const prefersReduced = window.matchMedia?.(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      el.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'center',
      });

      focusTargetElement(el);
      el.classList.add(HIGHLIGHT_CLASS);
      highlightedElRef.current = el;

      clearHighlightTimerRef.current = window.setTimeout(() => {
        el.classList.remove(HIGHLIGHT_CLASS);
        if (highlightedElRef.current === el) {
          highlightedElRef.current = null;
        }
      }, 1800);
    };

    rafId = window.requestAnimationFrame(() => {
      rafId = window.requestAnimationFrame(tryFocus);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isOpen, currentStep, lastJumpTarget, clearHighlight]);

  useEffect(() => () => clearHighlight(), [clearHighlight]);

  return { handleStepOrFieldJump, lastJumpTarget };
}
