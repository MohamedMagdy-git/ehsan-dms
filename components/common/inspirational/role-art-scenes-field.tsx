import React from 'react';

export function ResearcherArtScene() {
  return (
    <svg
      viewBox="0 0 320 220"
      className="w-full h-full object-cover"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="resSky" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#14532d" />
          <stop offset="60%" stopColor="#166534" />
          <stop offset="100%" stopColor="#052e16" />
        </linearGradient>
        <radialGradient id="resLantern" cx="62%" cy="40%" r="45%">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.55" />
          <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="220" fill="url(#resSky)" />
      <rect width="320" height="220" fill="url(#resLantern)" />
      <path d="M 120 220 L 120 85 Q 195 40 270 85 L 270 220 Z" fill="none" stroke="rgba(254, 240, 138, 0.2)" strokeWidth="1.5" />
      <path d="M 50 45 A 15 15 0 0 0 70 32 A 13 13 0 0 1 50 45 Z" fill="#fef08a" opacity="0.85" />
      <path d="M 10 220 Q 30 140 70 120" stroke="rgba(22, 101, 52, 0.7)" strokeWidth="3" fill="none" />
      <path d="M 70 120 Q 45 105 20 115 M 70 120 Q 55 95 35 90 M 70 120 Q 80 90 70 75" stroke="rgba(34, 197, 94, 0.4)" strokeWidth="1.5" fill="none" />
      <ellipse cx="140" cy="130" rx="7.5" ry="8.5" fill="#fde68a" />
      <path d="M 125 220 L 128 150 Q 140 145 152 148 L 156 220 Z" fill="#064e3b" />
      <path d="M 132 150 L 148 150 L 146 175 L 134 175 Z" fill="#047857" />
      <line x1="133" y1="162" x2="147" y2="162" stroke="#fef08a" strokeWidth="1.5" />
      <path d="M 148 155 Q 165 162 178 156" stroke="#fde68a" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <ellipse cx="180" cy="158" rx="8" ry="6" fill="#b45309" stroke="#fde68a" strokeWidth="1" />
      <path d="M 172 158 Q 180 152 188 158" stroke="#fde68a" strokeWidth="1.2" fill="none" />
      <ellipse cx="218" cy="134" rx="7" ry="8" fill="#fde68a" opacity="0.9" />
      <path d="M 205 220 L 208 152 Q 220 148 230 152 L 235 220 Z" fill="#052e16" />
      <path d="M 212 158 Q 198 162 186 158" stroke="#fde68a" strokeWidth="2" strokeLinecap="round" fill="none" />
      <ellipse cx="180" cy="205" rx="45" ry="10" fill="#f59e0b" opacity="0.15" />
    </svg>
  );
}

export function DonorArtScene() {
  return (
    <svg
      viewBox="0 0 320 220"
      className="w-full h-full object-cover"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="donSky" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#78350f" />
          <stop offset="45%" stopColor="#92400e" />
          <stop offset="85%" stopColor="#064e3b" />
          <stop offset="100%" stopColor="#022c22" />
        </linearGradient>
        <radialGradient id="donDawn" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.6" />
          <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="donWheat" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#fef08a" />
        </linearGradient>
      </defs>
      <rect width="320" height="220" fill="url(#donSky)" />
      <rect width="320" height="220" fill="url(#donDawn)" />
      <line x1="160" y1="110" x2="80" y2="20" stroke="rgba(254, 240, 138, 0.25)" strokeWidth="1.2" strokeDasharray="3 3" />
      <line x1="160" y1="110" x2="160" y2="10" stroke="rgba(254, 240, 138, 0.35)" strokeWidth="1.5" strokeDasharray="3 3" />
      <line x1="160" y1="110" x2="240" y2="20" stroke="rgba(254, 240, 138, 0.25)" strokeWidth="1.2" strokeDasharray="3 3" />
      <path d="M 160 210 Q 160 140 160 70" stroke="url(#donWheat)" strokeWidth="2.5" fill="none" />
      <ellipse cx="157" cy="80" rx="3.5" ry="7" transform="rotate(-20 157 80)" fill="#fef08a" />
      <ellipse cx="163" cy="80" rx="3.5" ry="7" transform="rotate(20 163 80)" fill="#fef08a" />
      <ellipse cx="157" cy="98" rx="3.5" ry="7" transform="rotate(-25 157 98)" fill="#fde047" />
      <ellipse cx="163" cy="98" rx="3.5" ry="7" transform="rotate(25 163 98)" fill="#fde047" />
      <ellipse cx="160" cy="65" rx="3" ry="8" fill="#fffbeb" />
      <path d="M 150 210 Q 140 150 120 90" stroke="url(#donWheat)" strokeWidth="2" fill="none" />
      <ellipse cx="118" cy="96" rx="3" ry="6" transform="rotate(-35 118 96)" fill="#fde047" />
      <ellipse cx="125" cy="102" rx="3" ry="6" transform="rotate(10 125 102)" fill="#fde047" />
      <path d="M 140 210 Q 120 160 90 115" stroke="url(#donWheat)" strokeWidth="1.8" fill="none" />
      <ellipse cx="88" cy="120" rx="3" ry="6" transform="rotate(-45 88 120)" fill="#fde047" />
      <path d="M 170 210 Q 180 150 200 90" stroke="url(#donWheat)" strokeWidth="2" fill="none" />
      <ellipse cx="202" cy="96" rx="3" ry="6" transform="rotate(35 202 96)" fill="#fde047" />
      <ellipse cx="195" cy="102" rx="3" ry="6" transform="rotate(-10 195 102)" fill="#fde047" />
      <path d="M 180 210 Q 200 160 230 115" stroke="url(#donWheat)" strokeWidth="1.8" fill="none" />
      <ellipse cx="232" cy="120" rx="3" ry="6" transform="rotate(45 232 120)" fill="#fde047" />
      <path d="M 80 220 Q 130 190 155 190 Q 160 195 160 220 Z" fill="#451a03" opacity="0.8" />
      <path d="M 240 220 Q 190 190 165 190 Q 160 195 160 220 Z" fill="#3f1d0b" opacity="0.85" />
      <circle cx="160" cy="188" r="5" fill="#fef08a" />
      <circle cx="160" cy="188" r="9" fill="none" stroke="rgba(254, 240, 138, 0.4)" strokeWidth="1" />
    </svg>
  );
}
