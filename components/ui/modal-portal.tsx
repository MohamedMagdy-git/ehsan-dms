'use client';

import React, { useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

const emptySubscribe = () => () => {};

/**
 * Mounts modal overlays directly into `document.body` so their backdrop and
 * dialog always escape any ancestor stacking contexts (e.g., transformed
 * sidebars, sticky headers, or animated containers) and cover the full viewport.
 */
export function ModalPortal({ children }: { children: React.ReactNode }) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient) return null;
  return createPortal(children, document.body);
}
