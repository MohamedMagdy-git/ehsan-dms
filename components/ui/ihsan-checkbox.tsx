/*
 * From Uiverse.io by Shammy2002 - https://uiverse.io/Shammy2002/evil-shrimp-6
 * MIT License, Copyright (c) Shammy2002 (TOHIRZODA SH)
 */

'use client';

import React from 'react';

export type IhsanCheckboxSize = 'sm' | 'md';

export interface IhsanCheckboxMarkProps {
  checked: boolean;
  size?: IhsanCheckboxSize;
  disabled?: boolean;
  interactive?: boolean;
  className?: string;
}

/**
 * Visual glassmorphic animated checkbox box for card-based multi-select checklists
 * where the outer wrapper is already a <label> or <button>.
 */
export function IhsanCheckboxMark({
  checked,
  size = 'md',
  disabled = false,
  interactive = true,
  className = '',
}: IhsanCheckboxMarkProps) {
  return (
    <span
      aria-hidden="true"
      data-checked={checked ? 'true' : 'false'}
      data-disabled={disabled ? 'true' : 'false'}
      data-interactive={interactive ? 'true' : 'false'}
      data-size={size}
      className={`ihsan-checkbox__mark ${className}`.trim()}
    />
  );
}

export interface IhsanCheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  size?: IhsanCheckboxSize;
  label?: React.ReactNode;
  labelClassName?: string;
  containerClassName?: string;
}

export const IhsanCheckbox = React.forwardRef<HTMLInputElement, IhsanCheckboxProps>(
  function IhsanCheckbox(
    {
      size = 'md',
      label,
      labelClassName = '',
      containerClassName = '',
      className = '',
      disabled = false,
      id,
      checked,
      defaultChecked,
      onChange,
      ...rest
    },
    ref
  ) {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <label
        htmlFor={inputId}
        data-disabled={disabled ? 'true' : 'false'}
        data-size={size}
        className={`ihsan-checkbox inline-flex items-center gap-2.5 ${containerClassName}`.trim()}
      >
        <input
          ref={ref}
          id={inputId}
          type="checkbox"
          disabled={disabled}
          checked={checked}
          defaultChecked={defaultChecked}
          onChange={onChange}
          className={`ihsan-checkbox__input ${className}`.trim()}
          {...rest}
        />
        <span
          aria-hidden="true"
          data-size={size}
          className="ihsan-checkbox__mark"
        />
        {label !== undefined && label !== null && (
          <span className={`text-xs font-medium text-slate-700 leading-snug ${labelClassName}`.trim()}>
            {label}
          </span>
        )}
      </label>
    );
  }
);
