import React from 'react';

export function AdminArtScene() {
  return (
    <svg
      viewBox="0 0 320 220"
      className="w-full h-full object-cover"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="adminSky" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--brand-primary-hover)" />
          <stop offset="60%" stopColor="var(--brand-primary)" />
          <stop offset="100%" stopColor="#0f2b2a" />
        </linearGradient>
        <radialGradient id="adminGlow" cx="50%" cy="35%" r="55%">
          <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.45" />
          <stop offset="60%" stopColor="#d97706" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="adminGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      <rect width="320" height="220" fill="url(#adminSky)" />
      <rect width="320" height="220" fill="url(#adminGlow)" />
      <path d="M 60 220 L 60 90 Q 160 20 260 90 L 260 220 Z" fill="none" stroke="rgba(251, 191, 36, 0.22)" strokeWidth="1.5" />
      <path d="M 80 220 L 80 100 Q 160 40 240 100 L 240 220 Z" fill="none" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1" />
      <line x1="160" y1="65" x2="100" y2="130" stroke="rgba(251, 191, 36, 0.2)" strokeWidth="1" strokeDasharray="3 3" />
      <line x1="160" y1="65" x2="160" y2="140" stroke="rgba(251, 191, 36, 0.25)" strokeWidth="1" strokeDasharray="3 3" />
      <line x1="160" y1="65" x2="220" y2="130" stroke="rgba(251, 191, 36, 0.2)" strokeWidth="1" strokeDasharray="3 3" />
      <circle cx="160" cy="65" r="14" fill="var(--brand-sidebar)" stroke="url(#adminGold)" strokeWidth="1.5" />
      <path d="M 160 55 L 160 75 M 150 63 L 170 63" stroke="#fbbf24" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M 148 63 L 144 71 Q 150 74 156 71 Z" fill="#fbbf24" opacity="0.9" />
      <path d="M 172 63 L 164 71 Q 170 74 176 71 Z" fill="#fbbf24" opacity="0.9" />
      <ellipse cx="160" cy="148" rx="8" ry="9" fill="#fde68a" opacity="0.9" />
      <path d="M 145 220 L 148 165 Q 160 160 172 165 L 175 220 Z" fill="#0d4a49" />
      <ellipse cx="120" cy="155" rx="7" ry="8" fill="#fef3c7" opacity="0.8" />
      <path d="M 108 220 L 111 170 Q 120 166 129 170 L 132 220 Z" fill="#063534" />
      <path d="M 125 174 Q 142 178 152 172" stroke="#fde68a" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <ellipse cx="200" cy="155" rx="7" ry="8" fill="#fef3c7" opacity="0.8" />
      <path d="M 188 220 L 191 170 Q 200 166 209 170 L 212 220 Z" fill="#063534" />
      <path d="M 195 174 Q 178 178 168 172" stroke="#fde68a" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <rect x="154" y="166" width="12" height="10" rx="2" fill="url(#adminGold)" />
      <path d="M 40 210 Q 70 195 100 205" stroke="rgba(251, 191, 36, 0.4)" strokeWidth="1.5" fill="none" />
      <path d="M 280 210 Q 250 195 220 205" stroke="rgba(251, 191, 36, 0.4)" strokeWidth="1.5" fill="none" />
    </svg>
  );
}

export function FinanceArtScene() {
  return (
    <svg
      viewBox="0 0 320 220"
      className="w-full h-full object-cover"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="finSky" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#082f49" />
          <stop offset="50%" stopColor="#0369a1" />
          <stop offset="100%" stopColor="#002b42" />
        </linearGradient>
        <radialGradient id="finGlow" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.3" />
          <stop offset="60%" stopColor="#fbbf24" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="finGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <rect width="320" height="220" fill="url(#finSky)" />
      <rect width="320" height="220" fill="url(#finGlow)" />
      <polygon points="160,20 220,70 160,120 100,70" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
      <polygon points="160,35 205,70 160,105 115,70" fill="none" stroke="rgba(251,191,36,0.18)" strokeWidth="1" />
      <g transform="translate(160, 105)">
        <path
          d="M 0 -45 Q 35 -40 40 0 Q 35 45 0 60 Q -35 45 -40 0 Q -35 -40 0 -45 Z"
          fill="#033d59"
          stroke="url(#finGold)"
          strokeWidth="1.5"
          opacity="0.95"
        />
        <circle cx="0" cy="-5" r="7" fill="#fbbf24" />
        <path d="M -3 -3 L 3 -3 L 5 18 L -5 18 Z" fill="#fbbf24" />
        <circle cx="-20" cy="-22" r="4.5" fill="#fde047" opacity="0.9" />
        <circle cx="22" cy="-18" r="4" fill="#fde047" opacity="0.9" />
        <circle cx="-16" cy="22" r="3.5" fill="#fde047" opacity="0.8" />
        <circle cx="18" cy="24" r="3.5" fill="#fde047" opacity="0.8" />
      </g>
      <path d="M 70 220 Q 110 180 145 175 Q 160 178 160 190 L 160 220 Z" fill="#062233" opacity="0.9" />
      <path d="M 250 220 Q 210 180 175 175 Q 160 178 160 190 L 160 220 Z" fill="#082b3d" opacity="0.95" />
      <path d="M 70 145 Q 90 90 130 65" stroke="rgba(251, 191, 36, 0.35)" strokeWidth="1.5" fill="none" strokeDasharray="2 3" />
      <path d="M 250 145 Q 230 90 190 65" stroke="rgba(251, 191, 36, 0.35)" strokeWidth="1.5" fill="none" strokeDasharray="2 3" />
    </svg>
  );
}
