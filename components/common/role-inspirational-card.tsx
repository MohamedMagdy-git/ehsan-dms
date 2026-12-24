'use client';

import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { BookOpen, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useApp } from '@/context/app-context';
import { useAuth } from '@/context/auth-context';
import type { AppUserRole } from '@/types';
import {
  INSPIRATIONAL_CARDS,
  ROLE_CARD_CONFIGS,
  getDailyInspirationalCard,
} from './inspirational/role-card-configs';
import { getDailyQuoteIndex } from './inspirational/role-card-types';
import type {
  InspirationalCardData,
  RoleCardConfig,
  RoleDailyQuote,
} from './inspirational/role-card-types';
import { RoleHumanitarianArt } from './inspirational/role-humanitarian-art';

export {
  INSPIRATIONAL_CARDS,
  ROLE_CARD_CONFIGS,
  getDailyInspirationalCard,
  getDailyQuoteIndex,
};
export type { InspirationalCardData, RoleCardConfig, RoleDailyQuote };

const RESEARCHER_SIGNATURE_PHRASES = [
  'إحسان',
  'هل جزاء الإحسان إلا الإحسان',
] as const;

function subscribeGreetingWindow(callback: () => void): () => void {
  const id = window.setInterval(callback, 60_000);
  return () => window.clearInterval(id);
}

function getGreetingWindowSnapshot(): string {
  const now = new Date();
  const period = now.getHours() < 12 ? 'am' : 'pm';
  return `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${period}`;
}

function getServerGreetingWindowSnapshot(): string {
  return 'ssr';
}

function formatHijriDate(date: Date): string {
  const options: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  };
  try {
    return new Intl.DateTimeFormat(
      'ar-EG-u-ca-islamic-umalqura-nu-latn',
      options
    ).format(date);
  } catch {
    try {
      return new Intl.DateTimeFormat(
        'ar-EG-u-ca-islamic-nu-latn',
        options
      ).format(date);
    } catch {
      return new Intl.DateTimeFormat('ar-EG-u-nu-latn', options).format(date);
    }
  }
}

function ResearcherCompactSignature({
  overImage,
  enableCycle,
}: {
  overImage: boolean;
  enableCycle: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [phraseIndex, setPhraseIndex] = useState(0);

  const shouldCycle = enableCycle && !prefersReducedMotion;

  useEffect(() => {
    if (!shouldCycle) return;
    const timer = window.setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % RESEARCHER_SIGNATURE_PHRASES.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [shouldCycle]);

  const activeIndex = shouldCycle ? phraseIndex : 0;
  const activeText = RESEARCHER_SIGNATURE_PHRASES[activeIndex];
  const isLongPhrase = activeIndex === 1;

  const textClass = overImage
    ? isLongPhrase
      ? 'font-aref-ruqaa font-normal text-xs sm:text-sm text-white leading-none drop-shadow-xs whitespace-nowrap'
      : 'font-aref-ruqaa font-normal text-base text-white leading-none drop-shadow-xs whitespace-nowrap'
    : isLongPhrase
      ? 'font-aref-ruqaa font-normal text-[11px] sm:text-xs text-[#005756]/70 leading-none whitespace-nowrap'
      : 'font-aref-ruqaa font-normal text-sm text-[#005756]/70 leading-none whitespace-nowrap';

  if (!shouldCycle) {
    return (
      <span className={`inline-flex items-center min-h-[20px] select-none shrink-0 ${textClass}`}>
        {activeText}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center justify-end min-h-[20px] select-none shrink-0">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={activeText}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.6, ease: 'easeInOut' }}
          className={textClass}
        >
          {activeText}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function RoleVisualSignature({ enableCycle }: { enableCycle: boolean }) {
  const prefersReducedMotion = useReducedMotion();
  const [phraseIndex, setPhraseIndex] = useState(0);

  const shouldCycle = enableCycle && !prefersReducedMotion;

  useEffect(() => {
    if (!shouldCycle) return;
    const timer = window.setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % RESEARCHER_SIGNATURE_PHRASES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [shouldCycle]);

  const activeIndex = shouldCycle ? phraseIndex : 0;
  const activeText = RESEARCHER_SIGNATURE_PHRASES[activeIndex];
  const isLongPhrase = activeIndex === 1;

  const textClass = isLongPhrase
    ? 'font-aref-ruqaa font-normal text-teal-200/95 text-sm sm:text-base md:text-[13px] lg:text-sm xl:text-[15px] leading-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)] whitespace-nowrap pb-0.5'
    : 'font-aref-ruqaa font-normal text-teal-200/95 text-xl sm:text-2xl leading-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)] whitespace-nowrap';

  if (!shouldCycle) {
    return <span className={`${textClass} shrink-0`}>{activeText}</span>;
  }

  return (
    <span className="inline-flex items-end justify-end min-h-[24px] select-none shrink-0">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={activeText}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.6, ease: 'easeInOut' }}
          className={textClass}
        >
          {activeText}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function RoleCardVisual({
  imageSrc,
  caption,
  role,
}: {
  imageSrc: string;
  caption: string;
  role: AppUserRole;
}) {
  const [imageFailed, setImageFailed] = React.useState(false);

  return (
    <div className="relative w-full aspect-[6/5] md:aspect-auto md:h-full md:min-h-[240px] flex items-center justify-center overflow-hidden select-none bg-[var(--brand-sidebar)]">
      {!imageFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageSrc}
          alt={caption}
          width={600}
          height={500}
          decoding="async"
          className="w-full h-full object-cover object-center transition-transform duration-500 hover:scale-105"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div className="relative w-full h-full">
          <RoleHumanitarianArt role={role} />
        </div>
      )}

      {/* Subtle Matte Edge Ring */}
      <div className="absolute inset-0 ring-1 ring-inset ring-white/10 pointer-events-none" />

      {/* Smooth Feathered Bottom Gradient Overlay (Zero Hard Edges) */}
      <div className="absolute inset-x-0 bottom-0 z-10 w-full px-3.5 pt-14 pb-2.5 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-end justify-end">
        <RoleVisualSignature enableCycle={role === 'admin'} />
      </div>
    </div>
  );
}

interface RoleInspirationalCardProps {
  role?: AppUserRole;
  variant?: 'default' | 'compact';
  showImage?: boolean;
  headerMode?: 'role' | 'greeting';
  className?: string;
}

export function RoleInspirationalCard({
  role,
  variant = 'default',
  showImage = true,
  headerMode = 'role',
  className = '',
}: RoleInspirationalCardProps) {
  const { currentUserRole } = useApp();
  const { user } = useAuth();
  const activeRole = role || currentUserRole;
  const roleConfig = ROLE_CARD_CONFIGS[activeRole] || ROLE_CARD_CONFIGS.admin;
  const [quoteOffset, setQuoteOffset] = useState(0);
  const [compactImageFailed, setCompactImageFailed] = useState(false);

  const greetingSnapshot = useSyncExternalStore(
    subscribeGreetingWindow,
    getGreetingWindowSnapshot,
    getServerGreetingWindowSnapshot
  );

  const hijriDateLabel = useMemo(() => {
    if (greetingSnapshot === 'ssr') return null;
    return formatHijriDate(new Date());
  }, [greetingSnapshot]);

  const userDisplayName = user.name?.trim() || 'المستخدم';
  const greetingLabel =
    greetingSnapshot === 'ssr'
      ? `أهلاً، ${userDisplayName}`
      : greetingSnapshot.endsWith('-am')
        ? `صباح الخير، ${userDisplayName}`
        : `مساء الخير، ${userDisplayName}`;

  if (variant === 'compact') {
    const quotes = roleConfig.quotes;
    const baseIndex = getDailyQuoteIndex(quotes.length);
    const activeQuote = quotes[(baseIndex + quoteOffset) % quotes.length] || quotes[0];
    const hasCompactImage = showImage && Boolean(roleConfig.imageSrc) && !compactImageFailed;
    const isResearcherCompact = activeRole === 'researcher';

    return (
      <section
        dir="rtl"
        aria-label={roleConfig.roleBadge}
        className={`${
          hasCompactImage ? 'bg-white' : 'bg-slate-50/90'
        } border border-slate-200/70 rounded-2xl overflow-hidden ${className}`}
      >
        {hasCompactImage && (
          <div className="relative h-28 sm:h-32 w-full overflow-hidden select-none bg-[#005756]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={roleConfig.imageSrc}
              alt={roleConfig.artCaption}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setCompactImageFailed(true)}
              className="w-full h-full object-cover object-[50%_18%]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 w-3/4 h-20"
              style={{
                background:
                  'radial-gradient(ellipse 90% 95% at 0% 100%, rgba(0, 87, 86, 0.94) 0%, rgba(0, 87, 86, 0.58) 45%, rgba(0, 87, 86, 0) 78%)',
              }}
            />
            <div className="absolute inset-x-0 bottom-0 z-10 px-3.5 pb-2.5 flex items-end justify-end">
              <div className="relative z-10">
                <ResearcherCompactSignature
                  overImage={true}
                  enableCycle={isResearcherCompact}
                />
              </div>
            </div>
          </div>
        )}

        <div className="p-3.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="text-[11px] font-medium text-slate-400 truncate"
                suppressHydrationWarning
              >
                {activeQuote.reference}
              </span>
              {quotes.length > 1 && (
                <button
                  type="button"
                  onClick={() => setQuoteOffset((prev) => (prev + 1) % quotes.length)}
                  aria-label="عرض آية أخرى"
                  className="w-5 h-5 rounded-md text-slate-400 hover:text-[#005756] hover:bg-slate-200/60 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30"
                >
                  <RefreshCw size={11} strokeWidth={1.9} aria-hidden="true" />
                </button>
              )}
            </div>

            {!hasCompactImage && (
              <ResearcherCompactSignature
                overImage={false}
                enableCycle={isResearcherCompact}
              />
            )}
          </div>

          <blockquote
            className="font-amiri-quran font-normal text-base sm:text-lg leading-[2.15] text-slate-800 text-right"
            suppressHydrationWarning
          >
            <span className="text-[#005756]/55 font-serif font-normal text-base select-none ml-1">
              ﴿
            </span>
            {activeQuote.verse}
            <span className="text-[#005756]/55 font-serif font-normal text-base select-none mr-1">
              ﴾
            </span>
          </blockquote>

          <p className="text-xs text-slate-500 leading-relaxed" suppressHydrationWarning>
            {activeQuote.reflectionText}
          </p>
        </div>
      </section>
    );
  }

  const cardData = getDailyInspirationalCard(activeRole);
  const IconComponent = cardData.Icon;

  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/80 shadow-none overflow-hidden transition-colors duration-200 ${className}`}
    >
      <div className="flex flex-col-reverse md:flex-row items-stretch">
        {/* 1. Content Panel (الجانب الأيمن للنصوص في RTL) */}
        <div className="p-5 sm:p-6 flex flex-col justify-between space-y-4 min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {headerMode === 'greeting' ? (
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="text-sm font-semibold text-slate-800 tracking-tight whitespace-nowrap">
                  {greetingLabel}
                </span>
                {hijriDateLabel && (
                  <span className="rounded-full bg-slate-100/80 border border-slate-200/50 px-2.5 py-1 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {hijriDateLabel}
                  </span>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-slate-700">
                <span className="flex items-center gap-1.5 font-bold text-slate-900 tracking-tight">
                  <BookOpen size={14} className="text-slate-400 shrink-0" />
                  <span>{cardData.roleBadge}</span>
                </span>
                <span className="text-slate-300 select-none">·</span>
                <span className="text-slate-600 font-semibold">{cardData.themeLabel}</span>
              </div>
            )}

            <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200/80 text-xs font-medium">
              {cardData.reference}
            </span>
          </div>

          <div className="py-1.5">
            <blockquote className="text-lg sm:text-xl lg:text-2xl font-normal text-slate-900 leading-[2.3] font-amiri-quran tracking-normal text-right">
              <span className="text-amber-600 font-serif font-normal text-xl sm:text-2xl select-none ml-1.5">
                ﴿
              </span>
              {cardData.verse}
              <span className="text-amber-600 font-serif font-normal text-xl sm:text-2xl select-none mr-1.5">
                ﴾
              </span>
            </blockquote>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
            <div className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center bg-slate-50 text-slate-400 border border-slate-200/80 mt-0.5">
              <IconComponent size={14} className="text-slate-400" />
            </div>
            <p className="min-w-0 text-slate-600">
              {headerMode !== 'greeting' && cardData.reflectionTitle && (
                <strong className="text-slate-800 font-semibold ml-1">
                  {cardData.reflectionTitle}:
                </strong>
              )}
              {cardData.reflectionText}
            </p>
          </div>
        </div>

        {/* 2. Visual Panel: Original Image Asset (الجانب الأيسر بصرياً في RTL) */}
        <div className="w-full md:w-64 lg:w-72 xl:w-80 shrink-0 border-b md:border-b-0 md:border-r border-slate-200/80 overflow-hidden">
          <RoleCardVisual
            imageSrc={cardData.imageSrc}
            caption={cardData.artCaption}
            role={activeRole}
          />
        </div>
      </div>
    </div>
  );
}
