'use client';

import React from 'react';
import {
  Banknote,
  CalendarDays,
  CircleEllipsis,
  FileChartColumn,
  FileText,
  Home,
  LayoutGrid,
  Users,
  Wallet,
} from 'lucide-react';

export type NavTabIconName =
  | 'home'
  | 'cases'
  | 'delivery'
  | 'schedule'
  | 'more'
  | 'dashboard'
  | 'adminCases'
  | 'allocation'
  | 'reports';

export interface NavTabIconProps {
  name: NavTabIconName;
  active: boolean;
  className?: string;
}

function renderLucideOutline(name: NavTabIconName, className: string): React.ReactNode {
  const props = { strokeWidth: 2, 'aria-hidden': true as const, className };
  switch (name) {
    case 'home':
      return <Home {...props} />;
    case 'cases':
      return <FileText {...props} />;
    case 'delivery':
      return <Banknote {...props} />;
    case 'schedule':
      return <CalendarDays {...props} />;
    case 'more':
      return <CircleEllipsis {...props} />;
    case 'dashboard':
      return <LayoutGrid {...props} />;
    case 'adminCases':
      return <Users {...props} />;
    case 'allocation':
      return <Wallet {...props} />;
    case 'reports':
      return <FileChartColumn {...props} />;
  }
}

function renderSolidPaths(name: NavTabIconName): React.ReactNode {
  switch (name) {
    case 'home':
      return (
        <path
          fill="currentColor"
          d="M10.71 1.97a2 2 0 0 1 2.58 0l7.5 6.43c.45.39.71.95.71 1.55v9.3A2.25 2.25 0 0 1 19.25 21.5H15v-8.25A1.25 1.25 0 0 0 13.75 12h-3.5A1.25 1.25 0 0 0 9 13.25v8.25H4.75A2.25 2.25 0 0 1 2.5 19.25v-9.3c0-.6.26-1.16.71-1.55l7.5-6.43Z"
        />
      );

    case 'cases':
      return (
        <>
          <path
            fill="currentColor"
            fillRule="evenodd"
            clipRule="evenodd"
            d="M5.75 1.75h7.5v5.5a1.5 1.5 0 0 0 1.5 1.5h5.5v11.5a2 2 0 0 1-2 2h-12.5a2 2 0 0 1-2-2V3.75a2 2 0 0 1 2-2Zm2.5 6.45a.8.8 0 0 0 0 1.6h2a.8.8 0 0 0 0-1.6h-2Zm0 4a.8.8 0 0 0 0 1.6h7.5a.8.8 0 0 0 0-1.6h-7.5Zm0 4a.8.8 0 0 0 0 1.6h7.5a.8.8 0 0 0 0-1.6h-7.5Z"
          />
          <path
            fill="currentColor"
            d="M14.75 2.05 19.95 7.25H15.5a.75.75 0 0 1-.75-.75V2.05Z"
          />
        </>
      );

    case 'delivery':
      return (
        <path
          fill="currentColor"
          fillRule="evenodd"
          clipRule="evenodd"
          d="M4.5 5.25h15A2.5 2.5 0 0 1 22 7.75v8.5a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 16.25v-8.5a2.5 2.5 0 0 1 2.5-2.5Zm7.5 3.9a2.85 2.85 0 1 0 0 5.7 2.85 2.85 0 0 0 0-5.7ZM5.75 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm12.5 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z"
        />
      );

    case 'schedule':
      return (
        <>
          <path
            fill="currentColor"
            d="M8 1.5a1 1 0 0 1 1 1v1.25h6V2.5a1 1 0 1 1 2 0v1.25h2a2.25 2.25 0 0 1 2.25 2.25v3.25H2.75V6A2.25 2.25 0 0 1 5 3.75h2V2.5a1 1 0 0 1 1-1Z"
          />
          <path
            fill="currentColor"
            fillRule="evenodd"
            clipRule="evenodd"
            d="M2.75 10.75h18.5V20a2.25 2.25 0 0 1-2.25 2.25H5A2.25 2.25 0 0 1 2.75 20v-9.25Zm5.25 2.1a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Zm4 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Zm4 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Zm-8 4a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Zm4 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Zm4 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Z"
          />
        </>
      );

    case 'more':
      return (
        <path
          fill="currentColor"
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 1.75a10.25 10.25 0 1 0 0 20.5 10.25 10.25 0 0 0 0-20.5Zm-5 8.85a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Zm5 0a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Zm5 0a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Z"
        />
      );

    case 'dashboard':
      return (
        <>
          <rect fill="currentColor" x="2.5" y="2.5" width="8" height="8" rx="1.75" />
          <rect fill="currentColor" x="13.5" y="2.5" width="8" height="8" rx="1.75" />
          <rect fill="currentColor" x="13.5" y="13.5" width="8" height="8" rx="1.75" />
          <rect fill="currentColor" x="2.5" y="13.5" width="8" height="8" rx="1.75" />
        </>
      );

    case 'adminCases':
      return (
        <>
          <circle fill="currentColor" cx="9" cy="7" r="4.25" />
          <path
            fill="currentColor"
            d="M1.75 19.25A4.75 4.75 0 0 1 6.5 14.5h5a4.75 4.75 0 0 1 4.75 4.75V21a.75.75 0 0 1-.75.75h-13a.75.75 0 0 1-.75-.75v-1.75Z"
          />
          <circle fill="currentColor" cx="17.25" cy="7.25" r="2.85" />
          <path
            fill="currentColor"
            d="M17.3 14.65a4.75 4.75 0 0 1 4.95 4.74V21a.75.75 0 0 1-.75.75h-3.25a.5.5 0 0 1-.5-.5v-2c0-1.75-.6-3.35-1.6-4.62.38.01.76.02 1.15.02Z"
          />
        </>
      );

    case 'allocation':
      return (
        <>
          <path
            fill="currentColor"
            d="M5 2.75h13a1.25 1.25 0 0 1 1.25 1.25v2H5a1.625 1.625 0 0 1 0-3.25Z"
          />
          <path
            fill="currentColor"
            fillRule="evenodd"
            clipRule="evenodd"
            d="M2.75 5.25c0 1.24 1.01 2.25 2.25 2.25h15a1.25 1.25 0 0 1 1.25 1.25v3h-3.5a2.25 2.25 0 0 0 0 4.5h3.5v3.75a1.25 1.25 0 0 1-1.25 1.25H5A2.25 2.25 0 0 1 2.75 19V5.25Zm15 7.8a.95.95 0 1 0 0 1.9h3.5v-1.9h-3.5Z"
          />
        </>
      );

    case 'reports':
      return (
        <>
          <path
            fill="currentColor"
            fillRule="evenodd"
            clipRule="evenodd"
            d="M6 2h7.25v5.25A1.75 1.75 0 0 0 15 9h5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm2 12.8a.9.9 0 0 0-.9.9v1.9a.9.9 0 1 0 1.8 0v-1.9a.9.9 0 0 0-.9-.9Zm4-4.5a.9.9 0 0 0-.9.9v6.4a.9.9 0 1 0 1.8 0v-6.4a.9.9 0 0 0-.9-.9Zm4 2.3a.9.9 0 0 0-.9.9v4.1a.9.9 0 1 0 1.8 0v-4.1a.9.9 0 0 0-.9-.9Z"
          />
          <path
            fill="currentColor"
            d="M15 2.25 19.75 7H15.6a.6.6 0 0 1-.6-.6V2.25Z"
          />
        </>
      );
  }
}

const SPRING_POP_CSS = `
@keyframes nav-spring-pop {
  0% { transform: scale(0.92); }
  55% { transform: scale(1.08); }
  100% { transform: scale(1); }
}
.animate-nav-spring-pop {
  animation: nav-spring-pop 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
@media (prefers-reduced-motion: reduce) {
  .animate-nav-spring-pop {
    animation: none;
  }
}
`;

export function NavTabIcon({ name, active, className = '' }: NavTabIconProps) {
  const sharedClass = `w-5 h-5 shrink-0 transition-colors duration-150 ${className}`.trim();

  return (
    <>
      <style href="nav-spring-pop" precedence="default">
        {SPRING_POP_CSS}
      </style>
      {active ? (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className={`${sharedClass} text-[#005756] animate-nav-spring-pop motion-reduce:animate-none`}
        >
          {renderSolidPaths(name)}
        </svg>
      ) : (
        renderLucideOutline(name, `${sharedClass} text-slate-500 group-hover:text-slate-800`)
      )}
    </>
  );
}
