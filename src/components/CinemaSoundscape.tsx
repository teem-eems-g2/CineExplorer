'use client';

import React, { useState, useEffect, useRef } from 'react';
import { SpeakerWaveIcon, SpeakerXMarkIcon } from '@heroicons/react/24/outline';
import { cinemaAudio } from '@/lib/cinemaAudio';

export default function CinemaSoundscape({ compact = false }: { compact?: boolean }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.25);
  const [showSlider, setShowSlider] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (cinemaAudio.getIsPlaying()) {
        cinemaAudio.stopAmbiance();
      }
    };
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSlider(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSlider(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleToggle = () => {
    const active = cinemaAudio.toggleAmbiance();
    setIsPlaying(active);
    if (active) setShowSlider(true);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    cinemaAudio.setVolume(val);
  };

  return (
    <div
      ref={containerRef}
      className="relative flex items-center"
      onMouseEnter={() => {
        if (isPlaying) setShowSlider(true);
      }}
      onMouseLeave={() => setShowSlider(false)}
    >
      <button
        type="button"
        onClick={handleToggle}
        className={`h-9 px-3 rounded-lg text-xs font-display font-semibold whitespace-nowrap transition-colors duration-200 flex items-center gap-2 border ${
          isPlaying
            ? 'bg-cine-primary/15 border-cine-primary/45 text-cine-primary'
            : 'bg-white/[0.04] border-white/10 text-cine-foreground/75 hover:text-cine-foreground hover:border-white/20'
        }`}
        title="Toggle ambient cinema theater room tone"
        aria-label={isPlaying ? 'Mute theater soundscape' : 'Play theater soundscape'}
        aria-pressed={isPlaying}
      >
        {isPlaying ? (
          <SpeakerWaveIcon className="w-3.5 h-3.5 text-cine-primary flex-shrink-0" />
        ) : (
          <SpeakerXMarkIcon className="w-3.5 h-3.5 opacity-70 flex-shrink-0" />
        )}

        {!compact && (
          <span className="hidden xl:inline">{isPlaying ? 'Room Tone On' : 'Theater Audio'}</span>
        )}
        {!compact && <span className="xl:hidden">{isPlaying ? 'Audio On' : 'Audio'}</span>}
        {compact && <span>{isPlaying ? 'Auditorium Audio On' : 'Theater Audio'}</span>}
      </button>

      {showSlider && (
        <div className="absolute right-0 top-full mt-2 px-3 py-2.5 glass-dark rounded-xl border border-white/12 shadow-card flex items-center gap-2.5 z-50 animate-fade-in min-w-[164px]">
          <span className="text-[11px] text-cine-muted font-body">Vol</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={handleVolumeChange}
            className="w-20 accent-[#E6C896] h-1 bg-white/20 rounded-lg cursor-pointer"
            aria-label="Soundscape Volume"
          />
          <span className="text-[11px] font-mono text-cine-foreground/80 tabular-nums">
            {Math.round(volume * 100)}%
          </span>
        </div>
      )}
    </div>
  );
}
