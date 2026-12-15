import { useEffect, useRef } from 'react';

/**
 * Lightweight atmospheric homepage motion canvas:
 * - Soft slanted midnight rain streaks & subtle cinema bokeh motes
 * - Subtle pointer ripples when moving or clicking on the desktop
 * - Adapts mood to active wallpaper & respects prefers-reduced-motion
 */
export default function AmbientMotion({ wallpaper = 'midnight', active = true }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!active) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const isLight = wallpaper === 'parchment' || wallpaper === 'macos';
    const isSakura = wallpaper === 'sakura';
    const isMatrix = wallpaper === 'matrix';

    // Generate subtle rain / dust particles
    const dropCount = isLight ? 24 : 52;
    const drops = Array.from({ length: dropCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      len: 10 + Math.random() * 18,
      speed: 2.2 + Math.random() * 2.8,
      alpha: 0.08 + Math.random() * 0.16,
    }));

    // Slow ambient film bokeh / dust motes
    const motes = Array.from({ length: 18 }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.5 + Math.random() * 3.5,
      vx: (Math.random() - 0.5) * 0.3,
      vy: -0.15 - Math.random() * 0.25,
      hue: isMatrix
        ? 'rgba(155, 188, 15,'
        : isSakura
          ? 'rgba(220, 140, 165,'
          : idx % 2 === 0
            ? 'rgba(224, 164, 88,'
            : 'rgba(204, 82, 80,',
      alpha: isLight ? 0.12 : 0.22,
    }));

    // Subtle puddle / click ripples
    const ripples = [];
    const spawnRipple = (x, y) => {
      ripples.push({ x, y, r: 4, maxR: 48, alpha: 0.28 });
    };

    const handlePointerDown = (e) => {
      if (!e.target.closest('.win')) {
        spawnRipple(e.clientX, e.clientY);
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('pointerdown', handlePointerDown);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // 1. Rain streaks or drifting motes
      if (!isLight && !isSakura) {
        ctx.lineWidth = 1;
        drops.forEach((d) => {
          ctx.strokeStyle = isMatrix
            ? `rgba(155, 188, 15, ${d.alpha})`
            : `rgba(232, 224, 210, ${d.alpha})`;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - d.len * 0.18, d.y + d.len);
          ctx.stroke();

          d.x -= d.speed * 0.18;
          d.y += d.speed;
          if (d.y > height + 20) {
            d.y = -20;
            d.x = Math.random() * (width + 60);
          }
          if (d.x < -20) d.x = width + 10;
        });
      }

      // 2. Bokeh dust / amber embers
      motes.forEach((m) => {
        ctx.fillStyle = `${m.hue} ${m.alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();

        m.x += m.vx;
        m.y += m.vy;
        if (m.y < -10) {
          m.y = height + 10;
          m.x = Math.random() * width;
        }
        if (m.x < -10) m.x = width + 10;
        if (m.x > width + 10) m.x = -10;
      });

      // 3. Subtle desktop click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        ctx.strokeStyle = isLight
          ? `rgba(35, 32, 36, ${rp.alpha})`
          : `rgba(224, 164, 88, ${rp.alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();

        rp.r += 1.25;
        rp.alpha -= 0.008;
        if (rp.alpha <= 0 || rp.r >= rp.maxR) {
          ripples.splice(i, 1);
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [wallpaper, active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="ambient-motion-canvas"
      aria-hidden="true"
    />
  );
}
