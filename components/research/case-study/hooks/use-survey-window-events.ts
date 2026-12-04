'use client';

import { useEffect } from 'react';

export function useSurveyWindowEvents(params: {
  isOpen: boolean;
  isSuccessSubmitted: boolean;
  isEditMode: boolean;
  showIncompleteSubmitModal: boolean;
  setShowIncompleteSubmitModal: (val: boolean) => void;
  setShowCloseConfirm: React.Dispatch<React.SetStateAction<boolean>>;
  saveDraftNowRef: React.RefObject<() => string | null>;
  onClose: () => void;
}) {
  const {
    isOpen,
    isSuccessSubmitted,
    isEditMode,
    showIncompleteSubmitModal,
    setShowIncompleteSubmitModal,
    setShowCloseConfirm,
    saveDraftNowRef,
    onClose,
  } = params;

  useEffect(() => {
    if (!isOpen || isSuccessSubmitted) return;
    const onHide = () => {
      if (document.visibilityState === 'hidden') saveDraftNowRef.current();
    };
    const onBlur = () => saveDraftNowRef.current();
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      if (showIncompleteSubmitModal) {
        setShowIncompleteSubmitModal(false);
        return;
      }
      if (isEditMode) {
        onClose();
        return;
      }
      saveDraftNowRef.current();
      setShowCloseConfirm((prev) => !prev);
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onBlur);
    window.addEventListener('blur', onBlur);
    window.addEventListener('keydown', onEsc, true);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onBlur);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('keydown', onEsc, true);
    };
  }, [
    isOpen,
    isSuccessSubmitted,
    isEditMode,
    showIncompleteSubmitModal,
    setShowIncompleteSubmitModal,
    setShowCloseConfirm,
    saveDraftNowRef,
    onClose,
  ]);
}
