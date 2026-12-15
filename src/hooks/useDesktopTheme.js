import { useState, useEffect, useCallback } from 'react';
import { isMuted, setMuted } from '../utils/sound';

const WALLPAPER_KEY = 'paradiso-world-theme-v3';
const CRT_KEY = 'paradiso-crt-mode-v2';

export const WALLPAPERS = [
  { id: 'chungking', name: 'Chungking Express (2AM)', color: 'linear-gradient(160deg, #0b1416, #182326)' },
  { id: 'tokyo94', name: 'Tokyo 94 Trinitron', color: 'linear-gradient(160deg, #0e111d, #1c192b)' },
  { id: 'risograph', name: 'Risograph Art Zine', color: '#efe8da' },
  { id: 'botanica', name: 'Rainy Greenhouse', color: '#131c17' },
  { id: 'blueprint', name: 'Cyanotype Draft', color: '#0b284d' },
  { id: 'super8', name: 'Super-8 Kodachrome', color: 'linear-gradient(160deg, #271a12, #f4ead4)' },
];

export const CRT_MODES = ['subtle', 'retro', 'off'];

export function useDesktopTheme() {
  const [wallpaper, setWallpaper] = useState(() => {
    try {
      const saved = localStorage.getItem(WALLPAPER_KEY);
      if (saved && WALLPAPERS.some(w => w.id === saved)) return saved;
      return 'chungking';
    } catch {
      return 'chungking';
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

  useEffect(() => {
    document.documentElement.setAttribute('data-wallpaper', wallpaper);
    try {
      localStorage.setItem(WALLPAPER_KEY, wallpaper);
    } catch {
      // ignore
    }
  }, [wallpaper]);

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
