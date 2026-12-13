'use client';

import React from 'react';
import { useApp } from '@/context/app-context';
import { normalizeCaseStatus } from '@/lib/case-status';
import { Plus } from 'lucide-react';
import { NavTabIcon, NavTabIconName } from '@/components/common/nav-tab-icons';

interface MobileNavItem {
  id: string;
  label: string;
  iconName: NavTabIconName;
  badge: number | null;
}

export function MobileBottomNav() {
  const { activeSection, setActiveSection, cases, setIsNewCaseModalOpen } = useApp();

  const isDonorPortal = activeSection === 'donor-portal';
  if (isDonorPortal) return null;

  const pendingReviewCount =
    cases?.filter(
      (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'pending_review'
    ).length ?? 0;

  const rightTabs: MobileNavItem[] = [
    {
      id: 'dashboard',
      label: 'الرئيسية',
      iconName: 'dashboard',
      badge: null,
    },
    {
      id: 'cases',
      label: 'إدارة الحالات',
      iconName: 'adminCases',
      badge: pendingReviewCount > 0 ? pendingReviewCount : null,
    },
  ];

  const leftTabs: MobileNavItem[] = [
    {
      id: 'allocation',
      label: 'الميزانية',
      iconName: 'allocation',
      badge: null,
    },
    {
      id: 'reports',
      label: 'التقارير',
      iconName: 'reports',
      badge: null,
    },
  ];

  const renderTabButton = (item: MobileNavItem) => {
    const isActive = activeSection === item.id;

    return (
      <button
        key={item.id}
        type="button"
        aria-current={isActive ? 'page' : undefined}
        onClick={() => setActiveSection(item.id)}
        className={`group relative pointer-events-auto min-h-[46px] py-1.5 px-1 rounded-xl flex flex-col items-center justify-center transition-colors duration-200 ease-out motion-reduce:transition-none select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 ${
          isActive
            ? 'text-[#005756] font-semibold'
            : 'text-slate-500 hover:text-slate-800 font-medium'
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-xl bg-[#005756]/10 origin-center transition-all duration-200 ease-out motion-reduce:transition-none ${
            isActive ? 'scale-100 opacity-100' : 'scale-90 opacity-0'
          }`}
        />

        <span className="pointer-events-none relative z-10 inline-flex items-center justify-center">
          <span className="inline-flex items-center justify-center group-active:scale-90 transition-transform duration-100 ease-out motion-reduce:transition-none">
            <NavTabIcon name={item.iconName} active={isActive} />
          </span>

          {item.badge !== null && (
            <span
              className="absolute -top-1.5 -left-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#005756] text-white text-[9px] font-bold tabular-nums flex items-center justify-center ring-2 ring-white transition-transform duration-150 ease-out group-active:scale-110"
            >
              {item.badge}
            </span>
          )}
        </span>

        <span
          className={`pointer-events-none relative z-10 text-[10.5px] leading-tight mt-0.5 whitespace-nowrap transition-colors duration-200 ${
            isActive ? 'font-semibold text-[#005756]' : 'font-medium text-slate-500 group-hover:text-slate-800'
          }`}
        >
          {item.label}
        </span>
      </button>
    );
  };

  return (
    <nav
      dir="rtl"
      aria-label="شريط التنقل السريع للهاتف"
      className="md:hidden fixed bottom-0 inset-x-0 w-full z-40 pointer-events-auto bg-white/80 backdrop-blur-lg supports-[backdrop-filter]:bg-white/75 border-t border-slate-200/70 shadow-[0_-4px_20px_rgba(15,23,42,0.04)] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-5 items-center gap-1 pointer-events-auto">
        {rightTabs.map(renderTabButton)}

        <div className="relative flex items-center justify-center overflow-visible pointer-events-auto">
          <button
            type="button"
            onClick={() => setIsNewCaseModalOpen(true)}
            aria-label="تسجيل حالة جديدة"
            className="group pointer-events-auto relative z-50 -translate-y-4 w-14 h-14 rounded-2xl bg-[#005756] hover:bg-[#004746] text-white flex items-center justify-center border-0 shadow-md shadow-[#005756]/20 active:shadow-lg active:shadow-[#005756]/25 active:scale-90 transition-all duration-200 ease-out cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1.5 rounded-2xl bg-[#005756]/25 opacity-0 scale-75 group-active:opacity-100 group-active:scale-125 transition-all duration-200 ease-out motion-reduce:transition-none"
            />
            <Plus
              size={24}
              strokeWidth={2.4}
              aria-hidden="true"
              className="pointer-events-none relative z-10 group-active:rotate-90 transition-transform duration-200 ease-out motion-reduce:transition-none"
            />
          </button>
        </div>

        {leftTabs.map(renderTabButton)}
      </div>
    </nav>
  );
}
