'use client';

import React, { useState, useCallback, useMemo, useEffect, memo } from 'react';
import Image from 'next/image';

const DEFAULT_POSTER_FALLBACK =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='600' viewBox='0 0 400 600'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%23141720'/%3E%3Cstop offset='100%25' stop-color='%2308090d'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='400' height='600' fill='url(%23g)'/%3E%3Ccircle cx='200' cy='270' r='36' fill='none' stroke='%23e6c896' stroke-opacity='0.35' stroke-width='2'/%3E%3Cpolygon points='190,254 190,286 218,270' fill='%23e6c896' fill-opacity='0.45'/%3E%3C/svg%3E";

interface AppImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
  quality?: number;
  placeholder?: 'blur' | 'empty';
  blurDataURL?: string;
  fill?: boolean;
  sizes?: string;
  onClick?: () => void;
  onError?: () => void;
  fallbackSrc?: string;
  loading?: 'lazy' | 'eager';
  unoptimized?: boolean;
}

const AppImage = memo(function AppImage({
  src,
  alt,
  width,
  height,
  className = '',
  priority = false,
  quality = 85,
  placeholder = 'empty',
  blurDataURL,
  fill = false,
  sizes,
  onClick,
  onError: onErrorProp,
  fallbackSrc = DEFAULT_POSTER_FALLBACK,
  loading = 'lazy',
  unoptimized = false,
}: AppImageProps) {
  const [imageSrc, setImageSrc] = useState(src || fallbackSrc);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const nextSrc = src || fallbackSrc;
    setImageSrc(nextSrc);
    setHasError(false);
    setIsLoading(true);
  }, [src, fallbackSrc]);

  const isExternalOrData = useMemo(
    () =>
      typeof imageSrc === 'string' && (imageSrc.startsWith('http') || imageSrc.startsWith('data:')),
    [imageSrc]
  );
  const resolvedUnoptimized = unoptimized || isExternalOrData;

  const handleError = useCallback(() => {
    onErrorProp?.();
    if (!hasError && imageSrc !== fallbackSrc) {
      setImageSrc(fallbackSrc);
      setHasError(true);
    }
    setIsLoading(false);
  }, [hasError, imageSrc, fallbackSrc, onErrorProp]);

  const handleLoad = useCallback(() => {
    setIsLoading(false);
  }, []);

  const imageClassName = useMemo(() => {
    const classes = ['transition-opacity duration-300', className];
    if (isLoading && !hasError) {
      classes.push('bg-cine-surface shimmer');
    }
    if (onClick) {
      classes.push('cursor-pointer hover:opacity-90');
    }
    return classes.filter(Boolean).join(' ');
  }, [className, isLoading, hasError, onClick]);

  if (fill) {
    return (
      <div className="relative w-full h-full bg-cine-surface">
        <Image
          src={imageSrc}
          alt={alt}
          fill
          sizes={sizes || '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw'}
          quality={quality}
          placeholder={placeholder}
          blurDataURL={placeholder === 'blur' ? blurDataURL : undefined}
          unoptimized={resolvedUnoptimized}
          priority={priority}
          loading={priority ? undefined : loading}
          onError={handleError}
          onLoad={handleLoad}
          onClick={onClick}
          className={imageClassName}
        />
      </div>
    );
  }

  return (
    <Image
      src={imageSrc}
      alt={alt}
      width={width || 400}
      height={height || 300}
      sizes={sizes}
      quality={quality}
      placeholder={placeholder}
      blurDataURL={placeholder === 'blur' ? blurDataURL : undefined}
      unoptimized={resolvedUnoptimized}
      priority={priority}
      loading={priority ? undefined : loading}
      onError={handleError}
      onLoad={handleLoad}
      onClick={onClick}
      className={imageClassName}
    />
  );
});

AppImage.displayName = 'AppImage';

export default AppImage;
