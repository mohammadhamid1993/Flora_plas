import React from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  brandName?: string;
  secondaryName?: string;
  customLogoUrl?: string;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'light',
  size = 'md',
  showWordmark = true,
  brandName = 'فلورا بلس',
  secondaryName = 'FLORA BLISS',
  customLogoUrl,
  className = '',
}) => {
  const dim = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';
  const isDefaultSvg = !customLogoUrl || customLogoUrl === '/icon.svg';

  const textColor = variant === 'light' ? 'text-white' : 'text-[#0D1813]';
  const subColor = variant === 'light' ? 'text-amber-200/90' : 'text-[#096841]';

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      {isDefaultSvg ? (
        <span
          className={`${dim} relative inline-flex items-center justify-center rounded-2xl shrink-0 overflow-hidden shadow-sm ${
            variant === 'light'
              ? 'bg-gradient-to-br from-[#0E8353] to-[#042E1C] ring-1 ring-amber-200/35'
              : 'bg-gradient-to-br from-[#096841] to-[#042E1C] ring-1 ring-emerald-950/15'
          }`}
        >
          <svg
            viewBox="0 0 64 64"
            aria-hidden="true"
            className="w-[78%] h-[78%]"
            fill="none"
          >
            <defs>
              <linearGradient id="bl-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FEF3C7" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
            </defs>
            <circle cx="32" cy="32" r="28" stroke="url(#bl-gold)" strokeWidth="1.2" opacity="0.55" />
            <circle cx="32" cy="12" r="2.6" fill="url(#bl-gold)" />
            <path
              d="M32 24 C31 17 25 13 18 14 C19 21 25 24 32 24 Z"
              fill="#A7F3D0"
            />
            <path
              d="M32 24 C33 17 39 13 46 14 C45 21 39 24 32 24 Z"
              fill="url(#bl-gold)"
            />
            <path
              d="M19 26 H45 L41.5 43.5 C40.8 47 37.8 49.5 34.2 49.5 H29.8 C26.2 49.5 23.2 47 22.5 43.5 L19 26 Z"
              fill="#FFFFFF"
              fillOpacity="0.96"
            />
            <path
              d="M21.2 33 C25 30.8 29 34.8 32 33 C35 31.2 39 34 42.8 32.5 L40.6 43 C40.1 45.4 37.8 47.2 35.2 47.2 H28.8 C26.2 47.2 23.9 45.4 23.4 43 L21.2 33 Z"
              fill="url(#bl-gold)"
            />
            <path
              d="M32 49.5 V54.5 M26 55 H38"
              stroke="url(#bl-gold)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </span>
      ) : (
        <img
          src={customLogoUrl}
          alt={brandName}
          className={`${dim} rounded-2xl object-contain bg-white/10 p-1 ring-1 ring-white/20 shrink-0`}
        />
      )}

      {showWordmark && (
        <span className="flex flex-col leading-none text-start">
          <span
            className={`font-extrabold tracking-tight whitespace-nowrap ${
              size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-base' : 'text-lg'
            } ${textColor}`}
          >
            {brandName}
          </span>
          {size !== 'sm' && (
            <span
              className={`text-[10px] font-semibold tracking-[0.18em] uppercase mt-1 whitespace-nowrap ${subColor}`}
              style={{fontFamily: '"Cormorant Garamond", serif'}}
            >
              {secondaryName}
            </span>
          )}
        </span>
      )}
    </span>
  );
};
