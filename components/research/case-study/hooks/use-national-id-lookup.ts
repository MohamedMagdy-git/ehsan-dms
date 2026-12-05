'use client';

import { useEffect, useRef, useState } from 'react';
import type { MemberGender } from '@/types';
import {
  calculateAgeFromBirthDate,
  formatIsoBirthDate,
  normalizeNationalIdInput,
  parseEgyptianNationalId,
} from '../utils/egyptian-national-id';

export interface IdentityFieldUpdates {
  nationalId?: string;
  birthDate?: string;
  age?: number | null;
  gender?: MemberGender | '';
}

interface UseNationalIdLookupOptions {
  nationalId: string;
  birthDate: string;
  age: number | null;
  gender?: MemberGender | '';
  onChange: (updates: IdentityFieldUpdates) => void;
}

const EXTRACTION_DELAY_MS = 380;

export function useNationalIdLookup({
  nationalId,
  birthDate,
  age,
  gender = '',
  onChange,
}: UseNationalIdLookupOptions) {
  const [isExtracting, setIsExtracting] = useState(false);
  const [didJustExtract, setDidJustExtract] = useState(false);
  const timerRef = useRef<number | null>(null);
  const latestOnChangeRef = useRef(onChange);

  useEffect(() => {
    latestOnChangeRef.current = onChange;
  }, [onChange]);

  const clearPendingTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => clearPendingTimer, []);

  const normalizedBirthDate = formatIsoBirthDate(birthDate);
  const parsedId = parseEgyptianNationalId(nationalId);

  const isAutoMatched = Boolean(
    !isExtracting &&
      parsedId.isValid &&
      parsedId.birthDate &&
      normalizedBirthDate === parsedId.birthDate &&
      age === parsedId.age &&
      (!parsedId.gender || gender === parsedId.gender)
  );

  const handleNationalIdChange = (rawVal: string) => {
    const digits = normalizeNationalIdInput(rawVal);
    if (digits === nationalId) return;

    clearPendingTimer();

    if (digits.length < 14) {
      setIsExtracting(false);
      setDidJustExtract(false);
      onChange({
        nationalId: digits,
        birthDate: '',
        age: null,
        gender: '',
      });
      return;
    }

    const parsed = parseEgyptianNationalId(digits);
    if (!parsed.isValid || !parsed.birthDate || typeof parsed.age !== 'number') {
      setIsExtracting(false);
      setDidJustExtract(false);
      onChange({
        nationalId: digits,
        birthDate: '',
        age: null,
        gender: '',
      });
      return;
    }

    setDidJustExtract(false);
    setIsExtracting(true);
    onChange({ nationalId: digits });

    const extractedDate = formatIsoBirthDate(parsed.birthDate);
    const extractedAge = parsed.age;
    const extractedGender = parsed.gender || '';

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setIsExtracting(false);
      setDidJustExtract(true);
      latestOnChangeRef.current({
        nationalId: digits,
        birthDate: extractedDate,
        age: extractedAge,
        gender: extractedGender,
      });
    }, EXTRACTION_DELAY_MS);
  };

  const handleBirthDateChange = (rawDate: string) => {
    setDidJustExtract(false);
    const isoDate = rawDate ? formatIsoBirthDate(rawDate) || rawDate : '';
    const computedAge = isoDate ? calculateAgeFromBirthDate(isoDate) : null;
    onChange({
      birthDate: isoDate,
      age: rawDate === '' ? null : computedAge !== null ? computedAge : age,
    });
  };

  const handleAgeChange = (rawValue: string) => {
    setDidJustExtract(false);
    onChange({
      age: rawValue === '' ? null : Math.max(0, Number(rawValue) || 0),
    });
  };

  const handleGenderChange = (nextGender: MemberGender) => {
    setDidJustExtract(false);
    onChange({
      gender: gender === nextGender ? '' : nextGender,
    });
  };

  return {
    parsedId,
    normalizedBirthDate,
    isExtracting,
    showSuccessBadge: !isExtracting && (didJustExtract || isAutoMatched),
    handleNationalIdChange,
    handleBirthDateChange,
    handleAgeChange,
    handleGenderChange,
  };
}
