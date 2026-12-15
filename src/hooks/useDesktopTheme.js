import { useState, useEffect, useCallback } from 'react';
import { isMuted, setMuted } from '../utils/sound';

const WALLPAPER_KEY = 'paradiso-wallpaper-v2';
const CRT_KEY = 'paradiso-crt-mode-v2';

export const WALLPAPERS = [
  { id: 'midnight', name: 'Wong Kar-wai Midnight', color: 'linear-gradient(160deg, #11161b, #1d262b)' },
  { id: 'teal', name: 'Windows 95 Teal', color: '#006e6e' },
  { id: 'rainydusk', name: 'Rainy Neon Dusk', color: 'linear-gradient(160deg, #252b34, #3b3038)' },
  { id: 'parchment', name: 'Aged Zine Paper', color: '#ebe4d5' },
  { id: 'sakura', name: 'Tokyo Rain Sakura', color: 'linear-gradient(135deg, #2b2029 0%, #3d2c3a 100%)' },
  { id: 'matrix', name: 'Phosphor CRT', color: '#0f2814' },
  { id: 'synthwave', name: 'Crimson Horizon', color: '#1a1118' },
  { id: 'macos', name: 'Classic System 7', color: '#c8c4bc' },
];

export const CRT_MODES = ['subtle', 'retro', 'off'];

export function useDesktopTheme() {
  const [wallpaper, setWallpaper] = useState(() => {
    try {
      return localStorage.getItem(WALLPAPER_KEY) || 'midnight';
    } catch {
      return 'midnight';
    }
  });

  const [crtMode, setCrtMode] = useState(() => {
    try {
      return localStorage.getItem(CRT_KEY) || 'subtle';
    } catch {
      return 'subtle';
    }
  });

  const [muted, setMutedState] = useState(() => isMuted());

  // Apply wallpaper
  useEffect(() => {
    document.documentElement.setAttribute('data-wallpaper', wallpaper);
    try {
      localStorage.setItem(WALLPAPER_KEY, wallpaper);
    } catch {
      // ignore
    }
  }, [wallpaper]);

  // Apply CRT mode
  useEffect(() => {
    document.documentElement.setAttribute('data-crt', crtMode);
    try {
      localStorage.setItem(CRT_KEY, crtMode);
    } catch {
      // ignore
    }
  }, [crtMode]);

  const toggleSound = useCallback(() => {
    setMutedState(prev => {
      const next = !prev;
      setMuted(next);
      return next;
    });
  }, []);

  const cycleCrt = useCallback(() => {
    setCrtMode(prev => {
      const idx = CRT_MODES.indexOf(prev);
      const next = CRT_MODES[(idx + 1) % CRT_MODES.length];
      return next;
    });
  }, []);

  const cycleWallpaper = useCallback(() => {
    setWallpaper(prev => {
      const idx = WALLPAPERS.findIndex(w => w.id === prev);
      const nextIdx = idx === -1 ? 0 : (idx + 1) % WALLPAPERS.length;
      return WALLPAPERS[nextIdx].id;
    });
  }, []);

  return {
    wallpaper,
    setWallpaper,
    cycleWallpaper,
    crtMode,
    cycleCrt,
    muted,
    toggleSound,
  };
}
