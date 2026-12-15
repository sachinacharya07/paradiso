import { useState, useEffect } from 'react';
import { WALLPAPERS } from '../hooks/useDesktopTheme';
import { playBeep, playMenuPop, playHoverTick, playThemeShift, playCrtSwitch } from '../utils/sound';

/**
 * Windows 95-style desktop right-click context menu.
 */
export default function DesktopContextMenu({
  wallpaper,
  setWallpaper,
  crtMode,
  cycleCrt,
  muted,
  toggleSound,
  onOpenSpecs,
}) {
  const [pos, setPos] = useState(null);
  const [showWallpapers, setShowWallpapers] = useState(false);

  useEffect(() => {
    const handleContextMenu = (e) => {
      // Only open if clicking on the desktop background (not inside a window or button)
      if (e.target.closest('.win, input, textarea, select, button, a')) {
        return;
      }
      e.preventDefault();
      playMenuPop();
      const x = Math.min(window.innerWidth - 200, Math.max(8, e.clientX));
      const y = Math.min(window.innerHeight - 240, Math.max(8, e.clientY));
      const openSubmenuLeft = x + 370 > window.innerWidth;
      setPos({ x, y, openSubmenuLeft });
      setShowWallpapers(false);
    };

    const handleClick = () => {
      setPos(null);
      setShowWallpapers(false);
    };

    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('click', handleClick);
    return () => {
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('click', handleClick);
    };
  }, []);

  if (!pos) return null;

  return (
    <div
      className="win desktop-context-menu"
      style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="bar context-bar">
        <span>Desktop Options</span>
      </div>
      <div className="context-items">
        {/* Creative Themes Submenu */}
        <div
          className="context-item context-submenu-parent"
          onMouseEnter={() => {
            playHoverTick();
            setShowWallpapers(true);
          }}
          onClick={() => setShowWallpapers(!showWallpapers)}
        >
          <span>🎨 Creative Themes</span>
          <span className="context-arrow">▶</span>

          {showWallpapers && (
            <div
              className="win context-submenu"
              style={
                pos.openSubmenuLeft
                  ? { left: 'auto', right: '100%' }
                  : undefined
              }
            >
              {WALLPAPERS.map((wp) => (
                <div
                  key={wp.id}
                  className={`context-item ${wallpaper === wp.id ? 'active' : ''}`}
                  onMouseEnter={playHoverTick}
                  onClick={() => {
                    playThemeShift();
                    setWallpaper(wp.id);
                    setPos(null);
                  }}
                >
                  {wallpaper === wp.id ? '✓ ' : '  '}
                  {wp.name}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cycle CRT Mode */}
        <div
          className="context-item"
          onMouseEnter={playHoverTick}
          onClick={() => {
            playCrtSwitch();
            cycleCrt();
          }}
        >
          <span>📺 CRT Mode: {crtMode.toUpperCase()}</span>
        </div>

        {/* Toggle Sound */}
        <div
          className="context-item"
          onClick={() => {
            toggleSound();
            playBeep();
          }}
        >
          <span>{muted ? '🔇 Sound: OFF' : '🔊 Sound: ON'}</span>
        </div>

        <div className="context-divider"></div>

        {/* System Specs Modal */}
        <div
          className="context-item"
          onClick={() => {
            playBeep();
            onOpenSpecs();
            setPos(null);
          }}
        >
          <span>ℹ System Specs</span>
        </div>

        {/* Refresh */}
        <div
          className="context-item"
          onClick={() => {
            playBeep();
            window.location.reload();
          }}
        >
          <span>🔄 Refresh Desktop</span>
        </div>
      </div>
    </div>
  );
}
