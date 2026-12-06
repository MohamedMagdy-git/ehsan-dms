import type React from 'react';
import type { AppUserRole } from '@/types';

export interface RoleDailyQuote {
  verse: string;
  reference: string;
  themeLabel: string;
  reflectionTitle: string;
  reflectionText: string;
}

export interface RoleCardConfig {
  roleBadge: string;
  artCaption: string;
  accentColor: string;
  badgeStyle: string;
  borderColor: string;
  imageSrc: string;
  Icon: React.ElementType;
  quotes: RoleDailyQuote[];
}

export interface InspirationalCardData {
  verse: string;
  reference: string;
  themeLabel: string;
  roleBadge: string;
  artCaption: string;
  reflectionTitle: string;
  reflectionText: string;
  accentColor: string;
  badgeStyle: string;
  borderColor: string;
  imageSrc: string;
  Icon: React.ElementType;
}

export function getDailyQuoteIndex(quotesLength: number): number {
  if (quotesLength <= 1) return 0;
  const utcDay = Math.floor(Date.now() / 86400000);
  return Math.abs(utcDay) % quotesLength;
}
