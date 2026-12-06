'use client';

import React from 'react';
import type { AppUserRole } from '@/types';
import { AdminArtScene, FinanceArtScene } from './role-art-scenes-primary';
import { DonorArtScene, ResearcherArtScene } from './role-art-scenes-field';

export function RoleHumanitarianArt({ role }: { role: AppUserRole }) {
  return (
    <div className="relative w-full h-full min-h-[160px] md:min-h-[175px] flex items-center justify-center overflow-hidden select-none bg-slate-900">
      {role === 'admin' && <AdminArtScene />}
      {role === 'finance' && <FinanceArtScene />}
      {role === 'researcher' && <ResearcherArtScene />}
      {role === 'donor' && <DonorArtScene />}
    </div>
  );
}
