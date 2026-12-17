'use client';

import React from 'react';
import { Tooltip } from '@/components/ui/tooltip';

export interface CollapsedSidebarTooltipProps {
  enabled: boolean;
  label: string;
  badge?: string | number | null;
  children: React.ReactNode;
  className?: string;
}

export function CollapsedSidebarTooltip({
  enabled,
  label,
  badge,
  children,
  className,
}: CollapsedSidebarTooltipProps) {
  return (
    <Tooltip
      enabled={enabled}
      label={label}
      badge={badge}
      side="left"
      offset={12}
      hideOnMobile
      zIndexClass="z-[45]"
      className={className}
    >
      {children}
    </Tooltip>
  );
}
