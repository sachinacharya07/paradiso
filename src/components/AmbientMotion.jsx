import { useEffect, useRef } from 'react';

/**
 * Real-Time Moving CGI & Volumetric VFX Engine (Pure HTML5 2D/3D Canvas, 60fps)
 * Renders distinct cinematic visual effects worlds per theme:
 * - chungking: Volumetric HK neon beams, 3-depth parallax rain, wet street reflections, anamorphic lens flare
 * - tokyo94: True 3D perspective receding horizon grid + wireframe CRT orb + parallax starfield
 * - risograph: Kinetic halftone dot waves + multiply-blended orbiting ink plates
 * - botanica: Diagonal volumetric god-rays, swaying organic canopy ferns, glowing bioluminescent spores
 * - blueprint: Real 3D matrix-rotated wireframe polyhedron + CAD radar sweep & telemetry arcs
 * - super8: Authentic Kodachrome projector light-leak flares, film gate flicker, moving celluloid scratches
 */
export default function AmbientMotion({ wallpaper = 'chungking', active = true }) {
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
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let time = 0;
    let frameScale = 1;
    let lastTimestamp = performance.now();
    let isHidden = document.hidden;

    const sizeCanvas = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    sizeCanvas();

    // Smooth camera mouse parallax target (-1..1)
    let targetCamX = 0;
    let targetCamY = 0;
    let camX = 0;
    let camY = 0;

    const handleResize = () => sizeCanvas();

    const handleVisibility = () => {
      isHidden = document.hidden;
      if (!isHidden) {
        lastTimestamp = performance.now();
      }
    };

    const handlePointerMove = (e) => {
      targetCamX = (e.clientX / Math.max(1, width) - 0.5) * 2;
      targetCamY = (e.clientY / Math.max(1, height) - 0.5) * 2;
    };

    // Interactive splash / pulse ripples on click
    const ripples = [];
    const handlePointerDown = (e) => {
      if (!e.target.closest('.win')) {
        ripples.push({ x: e.clientX, y: e.clientY, r: 4, maxR: 95, alpha: 0.55 });
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('visibilitychange', handleVisibility);

    // ------------------------------------------------------------------
    // Pre-seeded scene state pools
    // ------------------------------------------------------------------
    // 3-depth rain drops + lens bokeh for Chungking
    const rainDrops = Array.from({ length: 130 }, (_, i) => {
      const layer = i % 3; // 0 = far mist, 1 = mid, 2 = near fast
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        layer,
        len: 14 + layer * 18 + Math.random() * 14,
        speed: 4.5 + layer * 4.2 + Math.random() * 2,
        alpha: 0.08 + layer * 0.09,
      };
    });

    const lensBokeh = Array.from({ length: 14 }, (_, i) => ({
      rx: Math.random(),
      ry: Math.random() * 0.8,
      r: 18 + Math.random() * 44,
      phase: Math.random() * Math.PI * 2,
      warm: i % 2 === 0,
    }));

    // 3D Starfield for Tokyo 94
    const stars = Array.from({ length: 75 }, () => ({
      x: (Math.random() - 0.5) * width * 2,
      y: -Math.random() * height * 0.65,
      z: Math.random() * 900 + 100,
    }));

    // Bioluminescent spores for Botanica
    const spores = Array.from({ length: 42 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.8 + Math.random() * 3.5,
      vx: (Math.random() - 0.5) * 0.45,
      vy: -0.2 - Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    }));

    // Super-8 dust & film scratches
    const scratches = Array.from({ length: 4 }, () => ({
      x: Math.random() * width,
      life: Math.random() * 100,
      speed: (Math.random() - 0.5) * 1.6,
    }));

    // 3D Icosahedron / Octahedral wireframe vertices for Blueprint
    const phi = (1 + Math.sqrt(5)) / 2;
    const rawVerts = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
    ];
    const edges = [];
    for (let i = 0; i < rawVerts.length; i++) {
      for (let j = i + 1; j < rawVerts.length; j++) {
        const dx = rawVerts[i][0] - rawVerts[j][0];
        const dy = rawVerts[i][1] - rawVerts[j][1];
        const dz = rawVerts[i][2] - rawVerts[j][2];
        if (Math.hypot(dx, dy, dz) < 2.1) edges.push([i, j]);
      }
    }

    // ------------------------------------------------------------------
    // Per-World CGI Renderers
    // ------------------------------------------------------------------
    function drawChungkingVfx() {
      // 1. Volumetric Hong Kong Neon Light Beams from top edges
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      const amberPulse = 0.78 + 0.22 * Math.sin(time * 1.4);
      const beam1 = ctx.createRadialGradient(
        width * 0.14 - camX * 28,
        height * 0.08 - camY * 18,
        10,
        width * 0.2,
        height * 0.42,
        width * 0.55
      );
      beam1.addColorStop(0, `rgba(229, 159, 71, ${0.24 * amberPulse})`);
      beam1.addColorStop(0.5, `rgba(229, 159, 71, ${0.07 * amberPulse})`);
      beam1.addColorStop(1, 'transparent');
      ctx.fillStyle = beam1;
      ctx.fillRect(0, 0, width, height);

      const redPulse = 0.8 + 0.2 * Math.cos(time * 0.9 + 1.2);
      const beam2 = ctx.createRadialGradient(
        width * 0.88 - camX * 36,
        height * 0.22 - camY * 22,
        12,
        width * 0.8,
        height * 0.55,
        width * 0.5
      );
      beam2.addColorStop(0, `rgba(209, 75, 67, ${0.2 * redPulse})`);
      beam2.addColorStop(0.5, `rgba(184, 68, 62, ${0.06 * redPulse})`);
      beam2.addColorStop(1, 'transparent');
      ctx.fillStyle = beam2;
      ctx.fillRect(0, 0, width, height);

      // 2. Out-of-focus cinematic rain-on-lens bokeh orbs
      lensBokeh.forEach((b) => {
        const pulse = 0.55 + 0.45 * Math.sin(time * 0.7 + b.phase);
        const bx = b.rx * width - camX * 22;
        const by = b.ry * height - camY * 14;
        const grad = ctx.createRadialGradient(bx, by, b.r * 0.1, bx, by, b.r);
        const col = b.warm ? '229, 159, 71' : '217, 82, 74';
        grad.addColorStop(0, `rgba(${col}, ${0.06 * pulse})`);
        grad.addColorStop(0.75, `rgba(${col}, ${0.03 * pulse})`);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Horizontal anamorphic cinema lens flare streak driven by cursor X
      const flareY = height * 0.24 - camY * 16;
      const flareGrad = ctx.createLinearGradient(0, flareY, width, flareY);
      flareGrad.addColorStop(0, 'transparent');
      flareGrad.addColorStop(Math.max(0.1, Math.min(0.9, 0.5 + camX * 0.25)), 'rgba(229, 159, 71, 0.14)');
      flareGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = flareGrad;
      ctx.fillRect(0, flareY - 1, width, 2);

      ctx.restore();

      // 3. Wet Asphalt Horizon Reflection Shimmer (bottom 26% of screen)
      const horizonY = height * 0.74;
      for (let i = 0; i < 24; i++) {
        const ry = horizonY + i * ((height - horizonY) / 24);
        const wave = Math.sin(time * 2.2 + i * 0.65) * 18;
        const stripW = 80 + (i * 19) % 220;
        const rx = ((i % 2 === 0 ? width * 0.25 : width * 0.72) + wave - camX * (15 + i * 1.5)) - stripW / 2;
        ctx.fillStyle =
          i % 2 === 0
            ? `rgba(229, 159, 71, ${0.055 - i * 0.0018})`
            : `rgba(217, 82, 74, ${0.048 - i * 0.0015})`;
        ctx.fillRect(rx, ry, stripW, 2.2);
      }

      // 4. 3-Layer Parallax Rain Streaks + ground impact splash rings
      ctx.lineWidth = 1;
      rainDrops.forEach((d) => {
        const slant = -d.len * 0.22 + camX * (d.layer + 1) * 4;
        ctx.strokeStyle =
          d.layer === 2
            ? `rgba(240, 226, 204, ${d.alpha})`
            : `rgba(229, 159, 71, ${d.alpha})`;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + slant, d.y + d.len);
        ctx.stroke();

        d.x += slant * 0.18 * frameScale;
        d.y += d.speed * frameScale;
        if (d.y > height + 20) {
          // Spawn small perspective puddle ring when near drops hit bottom asphalt
          if (d.layer === 2 && Math.random() > 0.75 && ripples.length < 28) {
            ripples.push({
              x: d.x,
              y: height * (0.76 + Math.random() * 0.2),
              r: 2,
              maxR: 26,
              alpha: 0.24,
              elliptical: true,
            });
          }
          d.y = -25;
          d.x = Math.random() * (width + 100) - 50;
        }
        if (d.x < -30) d.x = width + 20;
        if (d.x > width + 30) d.x = -20;
      });
    }

    function drawTokyo94Vfx() {
      const horizonY = height * 0.56 - camY * 22;
      const vanishX = width * 0.5 - camX * 80;

      // 1. Parallax Starfield above horizon
      stars.forEach((s) => {
        s.z -= 1.4 * frameScale;
        if (s.z <= 20) s.z = 950;
        const k = 280 / s.z;
        const px = vanishX + s.x * k;
        const py = horizonY + s.y * k;
        if (py > 0 && py < horizonY) {
          const alpha = Math.min(0.65, (1 - s.z / 950) * 0.8);
          ctx.fillStyle = `rgba(104, 232, 181, ${alpha})`;
          ctx.fillRect(px, py, 1.8, 1.8);
        }
      });

      // 2. Wireframe 3D Holographic CRT Moon/Orb sitting on the horizon
      const orbR = Math.min(width, height) * 0.16;
      const orbX = vanishX;
      const orbY = horizonY - orbR * 0.32;
      ctx.save();
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
      ctx.clip();

      const sunGrad = ctx.createLinearGradient(orbX, orbY - orbR, orbX, orbY + orbR);
      sunGrad.addColorStop(0, 'rgba(232, 90, 156, 0.26)');
      sunGrad.addColorStop(0.55, 'rgba(104, 232, 181, 0.18)');
      sunGrad.addColorStop(1, 'rgba(19, 23, 38, 0.1)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(orbX - orbR, orbY - orbR, orbR * 2, orbR * 2);

      // Animated CRT horizontal scan cutouts on orb
      ctx.fillStyle = 'rgba(12, 15, 29, 0.55)';
      for (let sy = -orbR; sy < orbR; sy += 10) {
        const barH = 2 + ((sy + orbR) / (orbR * 2)) * 4;
        const scrollOff = (time * 18) % 10;
        ctx.fillRect(orbX - orbR, orbY + sy + scrollOff, orbR * 2, barH);
      }
      ctx.restore();

      // 3. True 3D Receding Neon Horizon Grid
      ctx.strokeStyle = 'rgba(104, 232, 181, 0.22)';
      ctx.lineWidth = 1;
      const bottomY = height + 20;

      // Radiating longitude rails
      for (let i = -14; i <= 14; i++) {
        ctx.beginPath();
        ctx.moveTo(vanishX, horizonY);
        ctx.lineTo(vanishX + i * (width * 0.14), bottomY);
        ctx.stroke();
      }

      // Exponentially scrolling horizontal cross-rails moving forward
      const speedPhase = (time * 0.8) % 1;
      for (let z = 0; z < 16; z++) {
        const t = (z + speedPhase) / 16;
        const y = horizonY + Math.pow(t, 2.3) * (bottomY - horizonY);
        ctx.strokeStyle = `rgba(232, 90, 156, ${0.06 + t * 0.28})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Glowing Horizon line
      ctx.strokeStyle = 'rgba(104, 232, 181, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(width, horizonY);
      ctx.stroke();
    }

    function drawRisographVfx() {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';

      // Orbiting kinetic Prussian cobalt & fluorescent vermilion ink plates
      const cx = width * 0.5 - camX * 30;
      const cy = height * 0.48 - camY * 25;

      const plate1X = cx + Math.cos(time * 0.45) * 140;
      const plate1Y = cy + Math.sin(time * 0.35) * 80;
      ctx.fillStyle = 'rgba(224, 74, 50, 0.14)';
      ctx.beginPath();
      ctx.arc(plate1X, plate1Y, Math.min(width, height) * 0.24, 0, Math.PI * 2);
      ctx.fill();

      const plate2X = cx + Math.cos(time * 0.45 + Math.PI) * 160;
      const plate2Y = cy + Math.sin(time * 0.35 + Math.PI * 0.7) * 90;
      ctx.fillStyle = 'rgba(35, 71, 139, 0.14)';
      ctx.beginPath();
      ctx.arc(plate2X, plate2Y, Math.min(width, height) * 0.27, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Kinetic undulating halftone wave matrix across canvas
      const spacing = 36;
      for (let x = spacing / 2; x < width; x += spacing) {
        for (let y = spacing / 2; y < height; y += spacing) {
          const wave = Math.sin(x * 0.008 + time * 1.3) * Math.cos(y * 0.008 - time * 0.9);
          const r = Math.max(0.8, 1.4 + wave * 1.8);
          ctx.fillStyle =
            (Math.floor(x / spacing) + Math.floor(y / spacing)) % 2 === 0
              ? 'rgba(35, 71, 139, 0.13)'
              : 'rgba(224, 74, 50, 0.1)';
          ctx.beginPath();
          ctx.arc(x - camX * 6, y - camY * 6, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function drawBotanicaVfx() {
      // 1. Diagonal Volumetric Sunbeams (God-Rays streaming from top-left)
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 4; i++) {
        const shift = Math.sin(time * 0.35 + i * 1.4) * 45 - camX * (20 + i * 8);
        const startX = width * (0.12 + i * 0.22) + shift;
        const beamW = 70 + i * 35;

        const rayGrad = ctx.createLinearGradient(startX, 0, startX + 240, height * 0.85);
        rayGrad.addColorStop(0, 'rgba(136, 181, 148, 0.12)');
        rayGrad.addColorStop(0.5, 'rgba(216, 156, 74, 0.05)');
        rayGrad.addColorStop(1, 'transparent');

        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(startX, 0);
        ctx.lineTo(startX + beamW, 0);
        ctx.lineTo(startX + beamW + 260, height);
        ctx.lineTo(startX + 190, height);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 2. Swaying Parametric Organic Vines along bottom/edges
      ctx.strokeStyle = 'rgba(110, 156, 122, 0.22)';
      ctx.lineWidth = 2;
      for (let v = 0; v < 5; v++) {
        const baseX = width * (0.08 + v * 0.22) - camX * 14;
        const sway = Math.sin(time * 0.9 + v) * 28;
        ctx.beginPath();
        ctx.moveTo(baseX, height);
        ctx.quadraticCurveTo(baseX + sway * 0.6, height * 0.72, baseX + sway, height * 0.45 + (v % 2) * 80);
        ctx.stroke();
      }

      // 3. Luminous Firefly Spores with glowing halos
      spores.forEach((sp) => {
        sp.phase += 0.04 * frameScale;
        const glow = 0.4 + 0.6 * Math.sin(sp.phase);
        const sx = sp.x - camX * 16;
        const sy = sp.y - camY * 10;

        const halo = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, sp.r * 5);
        halo.addColorStop(0, `rgba(216, 156, 74, ${0.45 * glow})`);
        halo.addColorStop(1, 'transparent');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(sx, sy, sp.r * 5, 0, Math.PI * 2);
        ctx.fill();

        sp.x += sp.vx * frameScale;
        sp.y += sp.vy * frameScale;
        if (sp.y < -15) {
          sp.y = height + 15;
          sp.x = Math.random() * width;
        }
        if (sp.x < -15) sp.x = width + 15;
        if (sp.x > width + 15) sp.x = -15;
      });
    }

    function drawBlueprintVfx() {
      const cx = width * 0.78 - camX * 35;
      const cy = height * 0.34 - camY * 25;
      const scale = Math.min(width, height) * 0.14;

      // 1. CAD Concentric Compass Circles + Rotating Radar Sweep
      ctx.strokeStyle = 'rgba(100, 210, 255, 0.18)';
      ctx.lineWidth = 1;
      [1.1, 1.55, 2.0].forEach((mult) => {
        ctx.beginPath();
        ctx.arc(cx, cy, scale * mult, 0, Math.PI * 2);
        ctx.stroke();
      });

      const sweepAngle = time * 0.55;
      ctx.strokeStyle = 'rgba(100, 210, 255, 0.35)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweepAngle) * scale * 2.0, cy + Math.sin(sweepAngle) * scale * 2.0);
      ctx.stroke();

      // 2. Real 3D Matrix-Rotated Wireframe Icosahedron
      const rotY = time * 0.45 + camX * 0.8;
      const rotX = time * 0.3 + camY * 0.6;
      const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX), sinX = Math.sin(rotX);

      const projected = rawVerts.map(([vx, vy, vz]) => {
        // Rotate Y
        const x1 = vx * cosY - vz * sinY;
        const z1 = vz * cosY + vx * sinY;
        // Rotate X
        const y2 = vy * cosX - z1 * sinX;
        const z2 = z1 * cosX + vy * sinX;
        const perspective = 4.2 / (4.2 + z2);
        return [cx + x1 * scale * perspective, cy + y2 * scale * perspective];
      });

      ctx.strokeStyle = 'rgba(162, 227, 255, 0.48)';
      ctx.lineWidth = 1.25;
      edges.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(projected[a][0], projected[a][1]);
        ctx.lineTo(projected[b][0], projected[b][1]);
        ctx.stroke();
      });

      // Tiny drafting crosshair nodes at vertices
      ctx.fillStyle = 'rgba(100, 210, 255, 0.75)';
      projected.forEach(([px, py]) => {
        ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
      });
    }

    function drawSuper8Vfx() {
      // 1. Authentic Super-8 Warm Kodachrome Edge Light-Leak Flare
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const leakPulse = 0.5 + 0.5 * Math.sin(time * 0.85);
      const leakGrad = ctx.createRadialGradient(
        width * 0.05 - camX * 20,
        height * 0.5 + Math.sin(time * 0.6) * 90,
        10,
        width * 0.18,
        height * 0.5,
        width * 0.45
      );
      leakGrad.addColorStop(0, `rgba(212, 136, 42, ${0.22 * leakPulse})`);
      leakGrad.addColorStop(0.5, `rgba(184, 68, 42, ${0.14 * leakPulse})`);
      leakGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = leakGrad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      // 2. Projector Gate Vignette & Micro-Flicker
      const flicker = 0.03 + Math.random() * 0.025;
      ctx.fillStyle = `rgba(212, 136, 42, ${flicker})`;
      ctx.fillRect(0, 0, width, height);

      // 3. Moving Vertical Celluloid Film Scratches
      scratches.forEach((sc) => {
        sc.x += sc.speed * frameScale;
        sc.life -= 1 * frameScale;
        if (sc.life <= 0) {
          sc.x = Math.random() * width;
          sc.life = 40 + Math.random() * 140;
          sc.speed = (Math.random() - 0.5) * 1.4;
        }
        ctx.strokeStyle = 'rgba(244, 234, 212, 0.09)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sc.x, 0);
        ctx.lineTo(sc.x + (Math.random() - 0.5) * 1.5, height);
        ctx.stroke();
      });
    }

    // ------------------------------------------------------------------
    // Master Render Loop (Delta-time normalized for 60/120/144Hz monitors)
    // ------------------------------------------------------------------
    const draw = (now) => {
      rafId = window.requestAnimationFrame(draw);
      if (isHidden) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;
      time += dt;
      frameScale = dt * 60;

      // Smooth damped camera tracking
      const camLerp = 1 - Math.pow(0.94, frameScale);
      camX += (targetCamX - camX) * camLerp;
      camY += (targetCamY - camY) * camLerp;

      ctx.clearRect(0, 0, width, height);

      if (wallpaper === 'tokyo94') {
        drawTokyo94Vfx();
      } else if (wallpaper === 'risograph') {
        drawRisographVfx();
      } else if (wallpaper === 'botanica') {
        drawBotanicaVfx();
      } else if (wallpaper === 'blueprint') {
        drawBlueprintVfx();
      } else if (wallpaper === 'super8') {
        drawSuper8Vfx();
      } else {
        drawChungkingVfx();
      }

      // Render concentric splash / shockwave ripples on click & rain hits
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        ctx.strokeStyle =
          wallpaper === 'risograph'
            ? `rgba(224, 74, 50, ${rp.alpha})`
            : wallpaper === 'blueprint'
              ? `rgba(100, 210, 255, ${rp.alpha})`
              : wallpaper === 'tokyo94'
                ? `rgba(104, 232, 181, ${rp.alpha})`
                : `rgba(229, 159, 71, ${rp.alpha})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        if (rp.elliptical) {
          ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.35, 0, 0, Math.PI * 2);
        } else {
          ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        }
        ctx.stroke();

        rp.r += (rp.elliptical ? 0.9 : 1.9) * frameScale;
        rp.alpha -= 0.011 * frameScale;
        if (rp.alpha <= 0 || rp.r >= rp.maxR) {
          ripples.splice(i, 1);
        }
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('visibilitychange', handleVisibility);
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
