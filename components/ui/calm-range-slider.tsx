'use client';

import React, { useRef, useState, useCallback } from 'react';

interface CalmRangeSliderProps {
  id?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  ariaLabel: string;
  formatValue?: (val: number) => string;
  onChange: (value: number) => void;
  className?: string;
}

function snapToStep(raw: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, raw));
  if (max <= min) return min;
  if (clamped >= max - step * 0.15) return max;
  if (clamped <= min + step * 0.15) return min;
  const stepped = Math.round((clamped - min) / step) * step + min;
  return Math.min(max, Math.max(min, stepped));
}

export function CalmRangeSlider({
  id,
  value,
  min,
  max,
  step = 1,
  ariaLabel,
  formatValue,
  onChange,
  className = '',
}: CalmRangeSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const safeSpan = Math.max(1, max - min);
  const clampedValue = Math.min(max, Math.max(min, value));
  const percentage = ((clampedValue - min) / safeSpan) * 100;
  const displayValue = formatValue ? formatValue(clampedValue) : String(clampedValue);
  const showBubble = isDragging || isHovered || isFocused;

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      if (rect.width <= 0) return;

      const isRtl = getComputedStyle(track).direction === 'rtl';
      const rawRatio = isRtl
        ? (rect.right - clientX) / rect.width
        : (clientX - rect.left) / rect.width;
      const ratio = Math.min(1, Math.max(0, rawRatio));
      const nextVal = snapToStep(min + ratio * safeSpan, min, max, step);
      if (nextVal !== clampedValue) {
        onChange(nextVal);
      }
    },
    [min, max, step, safeSpan, clampedValue, onChange]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus();
    setIsDragging(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const isRtl = trackRef.current
      ? getComputedStyle(trackRef.current).direction === 'rtl'
      : true;

    let nextValue: number | null = null;
    if (e.key === 'ArrowLeft') {
      nextValue = clampedValue + (isRtl ? step : -step);
    } else if (e.key === 'ArrowRight') {
      nextValue = clampedValue + (isRtl ? -step : step);
    } else if (e.key === 'ArrowUp') {
      nextValue = clampedValue + step;
    } else if (e.key === 'ArrowDown') {
      nextValue = clampedValue - step;
    } else if (e.key === 'PageUp') {
      nextValue = clampedValue + step * 2;
    } else if (e.key === 'PageDown') {
      nextValue = clampedValue - step * 2;
    } else if (e.key === 'Home') {
      nextValue = min;
    } else if (e.key === 'End') {
      nextValue = max;
    }

    if (nextValue !== null) {
      e.preventDefault();
      onChange(snapToStep(nextValue, min, max, step));
    }
  };

  return (
    <div
      className={`relative pt-2 pb-1 select-none touch-none ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        ref={trackRef}
        id={id}
        role="slider"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={clampedValue}
        aria-valuetext={displayValue}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => setIsDragging(false)}
        onKeyDown={handleKeyDown}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className="relative h-6 flex items-center cursor-pointer focus:outline-hidden group"
      >
        <div className="relative w-full h-1.5 rounded-full bg-slate-200/85 overflow-hidden">
          <div
            style={{ width: `${percentage}%` }}
            className={`absolute inset-y-0 start-0 rounded-full bg-[var(--brand-primary)] ${
              isDragging ? 'transition-none' : 'transition-[width] duration-150 ease-out'
            }`}
          />
        </div>

        {/* Thumb */}
        <div
          style={{ insetInlineStart: `${percentage}%` }}
          className={`absolute top-1/2 -translate-y-1/2 rtl:translate-x-1/2 ltr:-translate-x-1/2 w-4 h-4 rounded-full bg-white border-2 border-[var(--brand-primary)] shadow-xs pointer-events-none ${
            isDragging
              ? 'scale-115 ring-4 ring-[#005756]/15 transition-transform duration-75'
              : 'group-hover:scale-110 group-focus-visible:ring-4 group-focus-visible:ring-[#005756]/15 transition-all duration-150'
          }`}
        />

        {/* Floating Value Tooltip */}
        <div
          style={{ insetInlineStart: `${percentage}%` }}
          aria-hidden="true"
          className={`absolute -top-6 rtl:translate-x-1/2 ltr:-translate-x-1/2 px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10.5px] font-semibold tabular-nums whitespace-nowrap shadow-xs pointer-events-none transition-all duration-150 ${
            showBubble ? 'opacity-100 -translate-y-0.5' : 'opacity-0 translate-y-1'
          }`}
        >
          {displayValue}
        </div>
      </div>
    </div>
  );
}
