import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'paradiso-theme-v2';

/**
 * Hook to manage light/dark theme.
 * Defaults to 'dark' (Wong Kar-wai Midnight Cinema), toggleable to 'light' (Aged Zine Paper).
 */
export function useTheme() {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // localStorage not available
    }
    return 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // localStorage not available
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  return [theme, toggleTheme];
}
