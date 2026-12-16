'use client';

import React, { useState } from 'react';
import AppImage from '@/components/ui/AppImage';

interface CastAvatarProps {
  name: string;
  photo?: string;
  size?: number;
  className?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function CastAvatar({
  name,
  photo,
  size = 40,
  className = 'w-10 h-10',
}: CastAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (!photo || failed) {
    return (
      <div
        className={`${className} rounded-full flex-shrink-0 bg-cine-surface border border-white/10 flex items-center justify-center font-display font-bold text-xs text-cine-primary select-none`}
        aria-hidden="true"
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <div
      className={`${className} rounded-full overflow-hidden flex-shrink-0 bg-cine-surface border border-white/10`}
    >
      <AppImage
        src={photo}
        alt={`${name} portrait`}
        width={size}
        height={size}
        loading="eager"
        className="object-cover w-full h-full"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
