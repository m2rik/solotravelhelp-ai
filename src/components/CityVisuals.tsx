'use client';

type CountryCode = 'JP' | 'TH' | 'PT' | 'MX' | 'CO' | 'IN' | 'VN' | 'ES';

export function CountryFlag({ code }: { code: CountryCode }) {
  switch (code) {
    case 'JP':
      return (
        <svg viewBox="0 0 30 20" className="h-5 w-7 shrink-0 rounded-[3px] shadow-sm" aria-hidden="true">
          <rect width="30" height="20" fill="#ffffff" />
          <circle cx="15" cy="10" r="5.5" fill="#dc2626" />
        </svg>
      );
    case 'TH':
      return (
        <svg viewBox="0 0 30 20" className="h-5 w-7 shrink-0 rounded-[3px] shadow-sm" aria-hidden="true">
          <rect width="30" height="20" fill="#ef4444" />
          <rect y="3.3" width="30" height="13.4" fill="#ffffff" />
          <rect y="6.6" width="30" height="6.8" fill="#1e3a8a" />
        </svg>
      );
    case 'PT':
      return (
        <svg viewBox="0 0 30 20" className="h-5 w-7 shrink-0 rounded-[3px] shadow-sm" aria-hidden="true">
          <rect width="12" height="20" fill="#15803d" />
          <rect x="12" width="18" height="20" fill="#dc2626" />
          <circle cx="12" cy="10" r="3.6" fill="#facc15" />
          <circle cx="12" cy="10" r="2.1" fill="#dc2626" />
        </svg>
      );
    case 'MX':
      return (
        <svg viewBox="0 0 30 20" className="h-5 w-7 shrink-0 rounded-[3px] shadow-sm" aria-hidden="true">
          <rect width="10" height="20" fill="#15803d" />
          <rect x="10" width="10" height="20" fill="#ffffff" />
          <rect x="20" width="10" height="20" fill="#dc2626" />
          <circle cx="15" cy="10" r="2.2" fill="#92400e" />
        </svg>
      );
    case 'CO':
      return (
        <svg viewBox="0 0 30 20" className="h-5 w-7 shrink-0 rounded-[3px] shadow-sm" aria-hidden="true">
          <rect width="30" height="10" fill="#facc15" />
          <rect y="10" width="30" height="5" fill="#1d4ed8" />
          <rect y="15" width="30" height="5" fill="#dc2626" />
        </svg>
      );
    case 'IN':
      return (
        <svg viewBox="0 0 30 20" className="h-5 w-7 shrink-0 rounded-[3px] shadow-sm" aria-hidden="true">
          <rect width="30" height="6.7" fill="#f97316" />
          <rect y="6.7" width="30" height="6.6" fill="#ffffff" />
          <rect y="13.3" width="30" height="6.7" fill="#15803d" />
          <circle cx="15" cy="10" r="2.2" fill="none" stroke="#1d4ed8" strokeWidth="1" />
        </svg>
      );
    case 'VN':
      return (
        <svg viewBox="0 0 30 20" className="h-5 w-7 shrink-0 rounded-[3px] shadow-sm" aria-hidden="true">
          <rect width="30" height="20" fill="#dc2626" />
          <polygon
            points="15,4.5 16.5,8.8 21,8.8 17.3,11.4 18.7,15.6 15,13 11.3,15.6 12.7,11.4 9,8.8 13.5,8.8"
            fill="#facc15"
          />
        </svg>
      );
    case 'ES':
      return (
        <svg viewBox="0 0 30 20" className="h-5 w-7 shrink-0 rounded-[3px] shadow-sm" aria-hidden="true">
          <rect width="30" height="5" fill="#dc2626" />
          <rect y="5" width="30" height="10" fill="#facc15" />
          <rect y="15" width="30" height="5" fill="#dc2626" />
          <rect x="7" y="7.5" width="3.5" height="5" rx="0.8" fill="#b45309" />
        </svg>
      );
  }
}

export function CityThumbnail({ cityCode }: { cityCode: string }) {
  switch (cityCode) {
    case 'TYO':
      return (
        <svg viewBox="0 0 48 36" className="h-9 w-11 shrink-0 rounded-lg object-cover" aria-hidden="true">
          <defs>
            <linearGradient id="tyoSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="60%" stopColor="#701a75" />
              <stop offset="100%" stopColor="#f43f5e" />
            </linearGradient>
          </defs>
          <rect width="48" height="36" fill="url(#tyoSky)" />
          <circle cx="35" cy="11" r="5" fill="#fde68a" opacity="0.85" />
          <path d="M0 36 L10 21 L20 36 Z" fill="#18181b" opacity="0.7" />
          <rect x="20" y="12" width="3" height="24" fill="#fb7185" />
          <path d="M18 36 L21.5 10 L25 36 Z" fill="#e11d48" />
          <rect x="28" y="18" width="6" height="18" fill="#09090b" />
          <rect x="36" y="22" width="8" height="14" fill="#18181b" />
          <rect x="4" y="24" width="7" height="12" fill="#09090b" />
        </svg>
      );
    case 'BKK':
      return (
        <svg viewBox="0 0 48 36" className="h-9 w-11 shrink-0 rounded-lg object-cover" aria-hidden="true">
          <defs>
            <linearGradient id="bkkSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#431407" />
              <stop offset="55%" stopColor="#c2410c" />
              <stop offset="100%" stopColor="#facc15" />
            </linearGradient>
          </defs>
          <rect width="48" height="36" fill="url(#bkkSky)" />
          <circle cx="14" cy="13" r="5" fill="#fef08a" opacity="0.9" />
          <path d="M22 36 L26 9 L30 36 Z" fill="#78350f" />
          <path d="M15 36 L18 19 L21 36 Z" fill="#451a03" />
          <path d="M31 36 L34 19 L37 36 Z" fill="#451a03" />
          <rect y="30" width="48" height="6" fill="#1c1917" opacity="0.8" />
        </svg>
      );
    case 'LIS':
      return (
        <svg viewBox="0 0 48 36" className="h-9 w-11 shrink-0 rounded-lg object-cover" aria-hidden="true">
          <defs>
            <linearGradient id="lisSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0c4a6e" />
              <stop offset="60%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#fed7aa" />
            </linearGradient>
          </defs>
          <rect width="48" height="36" fill="url(#lisSky)" />
          <rect y="25" width="48" height="11" fill="#0369a1" />
          <path d="M0 25 L16 17 L32 21 L48 16 L48 25 Z" fill="#c2410c" />
          <rect x="7" y="18" width="9" height="7" fill="#fef3c7" />
          <rect x="20" y="19" width="10" height="6" fill="#f59e0b" />
          <path d="M0 23 Q24 14 48 23" stroke="#dc2626" strokeWidth="1.5" fill="none" />
        </svg>
      );
    case 'MEX':
      return (
        <svg viewBox="0 0 48 36" className="h-9 w-11 shrink-0 rounded-lg object-cover" aria-hidden="true">
          <defs>
            <linearGradient id="mexSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#312e81" />
              <stop offset="55%" stopColor="#be185d" />
              <stop offset="100%" stopColor="#fb923c" />
            </linearGradient>
          </defs>
          <rect width="48" height="36" fill="url(#mexSky)" />
          <path d="M0 30 Q12 18 24 27 Q36 16 48 28 L48 36 L0 36 Z" fill="#18181b" opacity="0.7" />
          <rect x="22" y="11" width="4" height="25" fill="#e4e4e7" />
          <circle cx="24" cy="9.5" r="2.2" fill="#facc15" />
          <rect x="7" y="21" width="8" height="15" fill="#27272a" />
          <rect x="34" y="19" width="8" height="17" fill="#27272a" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 48 36" className="h-9 w-11 shrink-0 rounded-lg object-cover" aria-hidden="true">
          <defs>
            <linearGradient id="mdeSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#064e3b" />
              <stop offset="55%" stopColor="#059669" />
              <stop offset="100%" stopColor="#a7f3d0" />
            </linearGradient>
          </defs>
          <rect width="48" height="36" fill="url(#mdeSky)" />
          <path d="M0 24 Q14 10 28 21 Q38 12 48 20 L48 36 L0 36 Z" fill="#065f46" />
          <path d="M0 30 Q18 20 32 28 Q42 22 48 27 L48 36 L0 36 Z" fill="#022c22" />
          <rect x="12" y="25" width="5" height="11" fill="#d97706" />
          <rect x="20" y="23" width="6" height="13" fill="#b45309" />
          <rect x="30" y="26" width="5" height="10" fill="#d97706" />
        </svg>
      );
  }
}
