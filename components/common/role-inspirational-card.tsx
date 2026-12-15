'use client';

import React from 'react';
import { BookOpen } from 'lucide-react';
import { useApp } from '@/context/app-context';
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
      <div className="absolute inset-x-0 bottom-0 z-10 w-full px-3.5 pt-14 pb-2.5 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-end justify-between gap-2">
        <span className="text-white/95 text-xs font-medium tracking-wide drop-shadow-sm truncate pb-0.5">
          {caption}
        </span>
        <span className="font-aref-ruqaa font-normal text-teal-200/95 text-xl sm:text-2xl leading-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)] shrink-0">
          إحسان
        </span>
      </div>
    </div>
  );
}

interface RoleInspirationalCardProps {
  role?: AppUserRole;
  className?: string;
}

export function RoleInspirationalCard({ role, className = '' }: RoleInspirationalCardProps) {
  const { currentUserRole } = useApp();
  const activeRole = role || currentUserRole;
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
            <div className="flex items-center gap-2 text-xs text-slate-700">
              <span className="flex items-center gap-1.5 font-bold text-slate-900 tracking-tight">
                <BookOpen size={14} className="text-slate-400 shrink-0" />
                <span>{cardData.roleBadge}</span>
              </span>
              <span className="text-slate-300 select-none">·</span>
              <span className="text-slate-600 font-semibold">{cardData.themeLabel}</span>
            </div>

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
              <strong className="text-slate-800 font-semibold ml-1">
                {cardData.reflectionTitle}:
              </strong>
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
