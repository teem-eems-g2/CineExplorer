'use client';

import React, { memo } from 'react';
import AppImage from './AppImage';

interface AppLogoProps {
  src?: string;
  iconName?: string;
  size?: number;
  className?: string;
  onClick?: () => void;
}

const AppLogo = memo(function AppLogo({ src, size = 34, className = '', onClick }: AppLogoProps) {
  return (
    <div
      className={`inline-flex items-center justify-center flex-shrink-0 ${
        onClick ? 'cursor-pointer hover:opacity-85 transition-opacity' : ''
      } ${className}`}
      onClick={onClick}
    >
      {src ? (
        <AppImage
          src={src}
          alt="CineExplorer logo"
          width={size}
          height={size}
          className="rounded-lg object-cover"
        />
      ) : (
        <div
          className="rounded-lg bg-cine-surface border border-cine-primary/25 flex items-center justify-center shadow-sm"
          style={{ width: size, height: size }}
          aria-hidden="true"
        >
          <svg
            width={Math.round(size * 0.6)}
            height={Math.round(size * 0.6)}
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="12" cy="12" r="9" stroke="#E6C896" strokeWidth="1.75" />
            <circle cx="12" cy="12" r="2.25" fill="#E05252" />
            <path
              d="M12 3V6.5M12 17.5V21M3 12H6.5M17.5 12H21"
              stroke="#E6C896"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
      )}
    </div>
  );
});

export default AppLogo;
