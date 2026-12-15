/**
 * Organic Physical Foley & Analog Sound Engine (Web Audio API)
 * Synthesizes tactile mechanical clicks, paper turns, 35mm camera shutters,
 * vinyl needle drops, rubber ink stamps, cartridge locks, and live rain droplets.
 * Zero bare robotic sine beeps.
 */

let audioCtx = null;
const STORAGE_KEY = 'paradiso-sound-muted';
let lastHoverTickAt = 0;
let rainState = null;
const noisePool = {};

function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/** Create or return a cached pooled noise buffer */
function createNoiseBuffer(ctx, durationSec, color = 'white') {
  if (durationSec <= 2) {
    if (!noisePool[color]) {
      noisePool[color] = buildNoiseBuffer(ctx, 2, color);
    }
    return noisePool[color];
  }
  return buildNoiseBuffer(ctx, durationSec, color);
}

function buildNoiseBuffer(ctx, durationSec, color) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  if (color === 'brown') {
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      data[i] = last * 2.5;
    }
  } else if (color === 'pink') {
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.18) * 0.35;
    }
  } else {
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }
  return buffer;
}

export function isMuted() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setMuted(muted) {
  try {
    localStorage.setItem(STORAGE_KEY, muted ? 'true' : 'false');
  } catch {
    // ignore
  }
  if (muted && rainState) {
    stopRainAudio();
  }
}

export function isRainActive() {
  return !!rainState;
}

/**
 * 1. Mechanical Microswitch Click (Replaces generic sine beep for general UI taps)
 */
export function playBeep() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Crisp transient contact snap
    const snap = ctx.createBufferSource();
    snap.buffer = createNoiseBuffer(ctx, 0.012, 'white');
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2600 + Math.random() * 400, t);
    bp.Q.setValueAtTime(2.5, t);
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.08, t);
    snapGain.gain.exponentialRampToValueAtTime(0.001, t + 0.012);
    snap.connect(bp);
    bp.connect(snapGain);
    snapGain.connect(ctx.destination);
    snap.start(t);

    // Tactile plastic key-cap bottom-out thump
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(210, t);
    thump.frequency.exponentialRampToValueAtTime(75, t + 0.028);
    thumpGain.gain.setValueAtTime(0.06, t);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thump.start(t);
    thump.stop(t + 0.032);
  } catch {
    // ignore
  }
}

/**
 * 2. Dial Detent / Film Sprocket Hover Tick (Homepage icon hover SFX)
 */
export function playHoverTick() {
  if (isMuted()) return;
  const now = performance.now();
  if (now - lastHoverTickAt < 45) return;
  lastHoverTickAt = now;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const tick = ctx.createBufferSource();
    tick.buffer = createNoiseBuffer(ctx, 0.008, 'white');
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(3400 + Math.random() * 500, t);
    hp.Q.setValueAtTime(4.0, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.045, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.008);

    tick.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);
    tick.start(t);
  } catch {
    // ignore
  }
}

/**
 * 3. 35mm SLR Camera Shutter / Window Open (Dual-curtain mechanical clack)
 */
export function playWindowOpen() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // First curtain release
    const c1 = ctx.createBufferSource();
    c1.buffer = createNoiseBuffer(ctx, 0.025, 'pink');
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(1900, t);
    f1.Q.setValueAtTime(1.8, t);
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.11, t);
    g1.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
    c1.connect(f1);
    f1.connect(g1);
    g1.connect(ctx.destination);
    c1.start(t);

    // Body mirror thump
    const body = ctx.createOscillator();
    const bodyG = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(145, t + 0.01);
    body.frequency.exponentialRampToValueAtTime(52, t + 0.055);
    bodyG.gain.setValueAtTime(0.09, t + 0.01);
    bodyG.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    body.connect(bodyG);
    bodyG.connect(ctx.destination);
    body.start(t + 0.01);
    body.stop(t + 0.065);

    // Second shutter curtain settle (45ms later)
    const c2 = ctx.createBufferSource();
    c2.buffer = createNoiseBuffer(ctx, 0.02, 'white');
    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(2800, t + 0.045);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.075, t + 0.045);
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    c2.connect(f2);
    f2.connect(g2);
    g2.connect(ctx.destination);
    c2.start(t + 0.045);
  } catch {
    // ignore
  }
}

/**
 * 4. Folder Tab Close / Steel Latch Release (Window Close SFX)
 */
export function playWindowClose() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const latch = ctx.createBufferSource();
    latch.buffer = createNoiseBuffer(ctx, 0.03, 'pink');
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1800, t);
    lp.frequency.exponentialRampToValueAtTime(500, t + 0.03);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
    latch.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    latch.start(t);

    const thud = ctx.createOscillator();
    const thudG = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(115, t);
    thud.frequency.exponentialRampToValueAtTime(48, t + 0.045);
    thudG.gain.setValueAtTime(0.07, t);
    thudG.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    thud.connect(thudG);
    thudG.connect(ctx.destination);
    thud.start(t);
    thud.stop(t + 0.055);
  } catch {
    // ignore
  }
}

/**
 * 5. Soft Book / Zine Page Turn (Shaped noise brush sweep)
 */
export function playPageTurn() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const paper = ctx.createBufferSource();
    paper.buffer = createNoiseBuffer(ctx, 0.14, 'pink');

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, t);
    bp.frequency.exponentialRampToValueAtTime(2600, t + 0.11);
    bp.Q.setValueAtTime(1.4, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.095, t + 0.035);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    paper.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    paper.start(t);
  } catch {
    // ignore
  }
}

/**
 * 6. Heavy Rubber Ink Stamp Thud (Library card, Bucket list, Stamps)
 */
export function playStampThud() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Deep desk cushion impact
    const punch = ctx.createOscillator();
    const pGain = ctx.createGain();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(125, t);
    punch.frequency.exponentialRampToValueAtTime(38, t + 0.07);
    pGain.gain.setValueAtTime(0.16, t);
    pGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    punch.connect(pGain);
    pGain.connect(ctx.destination);
    punch.start(t);
    punch.stop(t + 0.085);

    // Rubber ink slap texture
    const slap = ctx.createBufferSource();
    slap.buffer = createNoiseBuffer(ctx, 0.025, 'pink');
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1400, t);
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.08, t);
    sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
    slap.connect(lp);
    lp.connect(sGain);
    sGain.connect(ctx.destination);
    slap.start(t);
  } catch {
    // ignore
  }
}

/**
 * 7. Vinyl Needle Drop & Warm Pop (Mixtapes / Spinning Record)
 */
export function playVinylDrop() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Stylus landing low thump
    const thud = ctx.createOscillator();
    const g = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(95, t);
    thud.frequency.exponentialRampToValueAtTime(34, t + 0.06);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    thud.connect(g);
    g.connect(ctx.destination);
    thud.start(t);
    thud.stop(t + 0.075);

    // Short surface crackle burst (2 pops + soft groove hiss)
    const crackle = ctx.createBufferSource();
    crackle.buffer = createNoiseBuffer(ctx, 0.18, 'white');
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(3800, t);
    hp.Q.setValueAtTime(2.0, t);
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.035, t);
    cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    crackle.connect(hp);
    hp.connect(cGain);
    cGain.connect(ctx.destination);
    crackle.start(t);
  } catch {
    // ignore
  }
}

/**
 * 8. Polaroid Instant Camera Click + Film Eject Whir (Scrapbook & Photo Modal)
 */
export function playCameraShutter() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    playWindowOpen();

    // Subtle film motor whir 75ms after shutter
    const motor = ctx.createOscillator();
    const motorG = ctx.createGain();
    motor.type = 'sawtooth';
    motor.frequency.setValueAtTime(240, t + 0.075);
    motor.frequency.linearRampToValueAtTime(280, t + 0.24);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(600, t + 0.075);

    motorG.gain.setValueAtTime(0.001, t + 0.075);
    motorG.gain.linearRampToValueAtTime(0.022, t + 0.11);
    motorG.gain.exponentialRampToValueAtTime(0.001, t + 0.26);

    motor.connect(lp);
    lp.connect(motorG);
    motorG.connect(ctx.destination);
    motor.start(t + 0.075);
    motor.stop(t + 0.27);
  } catch {
    // ignore
  }
}

/**
 * 9. Cartridge Slot Lock Click (Retro Arcade)
 */
export function playArcadeClick() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Physical plastic lock click + warm detuned 8-bit fifth chirp
    playBeep();

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = 'square';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(440, t + 0.02);
    osc2.frequency.setValueAtTime(660, t + 0.02);
    gain.gain.setValueAtTime(0.028, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc1.start(t + 0.02);
    osc2.start(t + 0.02);
    osc1.stop(t + 0.095);
    osc2.stop(t + 0.095);
  } catch {
    // ignore
  }
}

/**
 * 10. Dynamic Ambient Midnight Rain Soundscape (Window rumble + natural random raindrops)
 */
export function startRainAudio() {
  if (isMuted() || rainState) return false;
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;

    const source = ctx.createBufferSource();
    source.buffer = createNoiseBuffer(ctx, 5, 'brown');
    source.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(920, ctx.currentTime);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.07, ctx.currentTime + 1.0);

    source.connect(lp);
    lp.connect(masterGain);
    masterGain.connect(ctx.destination);
    source.start();

    // Natural irregular window-pane droplet ticks
    const dropTimer = setInterval(() => {
      if (!rainState || isMuted()) return;
      if (Math.random() > 0.55) return;
      try {
        const now = ctx.currentTime;
        const drop = ctx.createBufferSource();
        drop.buffer = createNoiseBuffer(ctx, 0.015, 'white');
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1400 + Math.random() * 2600, now);
        bp.Q.setValueAtTime(6 + Math.random() * 6, now);

        const dg = ctx.createGain();
        dg.gain.setValueAtTime(0.012 + Math.random() * 0.015, now);
        dg.gain.exponentialRampToValueAtTime(0.0005, now + 0.015);

        drop.connect(bp);
        bp.connect(dg);
        dg.connect(ctx.destination);
        drop.start(now);
      } catch {
        // ignore
      }
    }, 240);

    rainState = { source, lp, masterGain, dropTimer };
    return true;
  } catch {
    return false;
  }
}

export function stopRainAudio() {
  if (!rainState) return false;
  try {
    clearInterval(rainState.dropTimer);
    rainState.source.stop();
    rainState.source.disconnect();
    rainState.lp.disconnect();
    rainState.masterGain.disconnect();
  } catch {
    // ignore
  }
  rainState = null;
  return false;
}

export function toggleRainAudio() {
  if (rainState) return stopRainAudio();
  return startRainAudio();
}

/**
 * 11. Typewriter / Mechanical Key Strike (for Guestbook & Poem typing)
 */
export function playTypewriterClick() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = createNoiseBuffer(ctx, 0.022, 'white');

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400 + (Math.random() * 500 - 250), t);
    filter.Q.setValueAtTime(2.6, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.085, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.022);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(t);

    // Light hammer wood tap
    const tap = ctx.createOscillator();
    const tapG = ctx.createGain();
    tap.type = 'triangle';
    tap.frequency.setValueAtTime(190, t);
    tap.frequency.exponentialRampToValueAtTime(70, t + 0.015);
    tapG.gain.setValueAtTime(0.04, t);
    tapG.gain.exponentialRampToValueAtTime(0.001, t + 0.018);
    tap.connect(tapG);
    tapG.connect(ctx.destination);
    tap.start(t);
    tap.stop(t + 0.02);
  } catch {
    // ignore
  }
}

/**
 * 12. Ticket Perforation / Paper Tear (Cinema stubs)
 */
export function playPaperTear() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const bufferSize = Math.floor(ctx.sampleRate * 0.09);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      // Micro-perforation stutter texture
      const env = Math.sin((i / bufferSize) * Math.PI) * (i % 450 < 280 ? 1 : 0.3);
      output[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2900, t);
    filter.Q.setValueAtTime(1.2, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(t);
  } catch {
    // ignore
  }
}

/**
 * 13. Floppy Disk Head Seek + Latch (Admin Save Entry)
 */
export function playFloppySave() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Authentic stepper-motor seek clicks ("tik-tik-trrr")
    [0, 0.055, 0.11, 0.16].forEach((offset, idx) => {
      const click = ctx.createOscillator();
      const cg = ctx.createGain();
      click.type = 'sawtooth';
      click.frequency.setValueAtTime(idx % 2 === 0 ? 185 : 225, t + offset);

      const lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.setValueAtTime(950, t + offset);

      cg.gain.setValueAtTime(0.07, t + offset);
      cg.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.038);

      click.connect(lp);
      lp.connect(cg);
      cg.connect(ctx.destination);
      click.start(t + offset);
      click.stop(t + offset + 0.042);
    });
  } catch {
    // ignore
  }
}

/**
 * 14. Cassette Transport Deck Latch (Music Play/Pause)
 */
export function playCassetteClick() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const thud = ctx.createOscillator();
    const g1 = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(150, t);
    thud.frequency.exponentialRampToValueAtTime(42, t + 0.04);
    g1.gain.setValueAtTime(0.14, t);
    g1.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    thud.connect(g1);
    g1.connect(ctx.destination);
    thud.start(t);
    thud.stop(t + 0.05);

    const spring = ctx.createBufferSource();
    spring.buffer = createNoiseBuffer(ctx, 0.02, 'white');
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, t + 0.032);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.09, t + 0.032);
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.052);
    spring.connect(bp);
    bp.connect(g2);
    g2.connect(ctx.destination);
    spring.start(t + 0.032);
  } catch {
    // ignore
  }
}

/**
 * 15. Train Station Bell / Transit Relay Chime (Timeline stations)
 */
export function playSubwayChime() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Metallic bell partials (warm fifth + inharmonic chime shimmer)
    const freqs = [
      { f: 523.25, delay: 0, dur: 0.45, vol: 0.055 },
      { f: 1046.5, delay: 0, dur: 0.25, vol: 0.02 },
      { f: 783.99, delay: 0.14, dur: 0.55, vol: 0.055 },
      { f: 1567.98, delay: 0.14, dur: 0.28, vol: 0.018 },
    ];
    freqs.forEach(({ f, delay, dur, vol }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + delay);
      g.gain.setValueAtTime(vol, t + delay);
      g.gain.exponentialRampToValueAtTime(0.0005, t + delay + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t + delay);
      osc.stop(t + delay + dur + 0.02);
    });
  } catch {
    // ignore
  }
}


/**
 * 16. Index Card Riffle / Deck Shuffle (Random Me, Random Quote, Random Fact)
 */
export function playCardShuffle() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    [0, 0.032, 0.068, 0.105].forEach((offset, idx) => {
      const card = ctx.createBufferSource();
      card.buffer = createNoiseBuffer(ctx, 0.025, 'pink');

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600 + idx * 320, t + offset);
      bp.Q.setValueAtTime(1.8, t + offset);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.08, t + offset);
      g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.025);

      card.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      card.start(t + offset);
    });
  } catch {
    // ignore
  }
}

let lastScrollTickAt = 0;

/**
 * 17. Delicate Film-Reel / Mouse-Wheel Scroll Detent (Rate-limited)
 */
export function playScrollTick() {
  if (isMuted()) return;
  const now = performance.now();
  if (now - lastScrollTickAt < 85) return;
  lastScrollTickAt = now;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const tick = ctx.createBufferSource();
    tick.buffer = createNoiseBuffer(ctx, 0.006, 'white');
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200 + Math.random() * 400, t);
    bp.Q.setValueAtTime(4.5, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.022, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.006);

    tick.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    tick.start(t);
  } catch {
    // ignore
  }
}

/**
 * 18. Rotary Selector Knob + Analog Swell (Theme World Switcher)
 */
export function playThemeShift() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Heavy bakelite knob snap
    const knob = ctx.createOscillator();
    const kg = ctx.createGain();
    knob.type = 'triangle';
    knob.frequency.setValueAtTime(170, t);
    knob.frequency.exponentialRampToValueAtTime(55, t + 0.045);
    kg.gain.setValueAtTime(0.14, t);
    kg.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    knob.connect(kg);
    kg.connect(ctx.destination);
    knob.start(t);
    knob.stop(t + 0.055);

    // Subtle warm analog filter sweep
    const air = ctx.createBufferSource();
    air.buffer = createNoiseBuffer(ctx, 0.16, 'pink');
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(600, t + 0.02);
    bp.frequency.exponentialRampToValueAtTime(1900, t + 0.16);
    bp.Q.setValueAtTime(1.4, t + 0.02);
    const ag = ctx.createGain();
    ag.gain.setValueAtTime(0.001, t + 0.02);
    ag.gain.linearRampToValueAtTime(0.045, t + 0.06);
    ag.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    air.connect(bp);
    bp.connect(ag);
    ag.connect(ctx.destination);
    air.start(t + 0.02);
  } catch {
    // ignore
  }
}

/**
 * 19. CRT Tube Degauss / Static Snap (CRT Cycler)
 */
export function playCrtSwitch() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Sharp phosphor snap
    const snap = ctx.createBufferSource();
    snap.buffer = createNoiseBuffer(ctx, 0.03, 'white');
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(3200, t);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.075, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    snap.connect(hp);
    hp.connect(sg);
    sg.connect(ctx.destination);
    snap.start(t);

    // Short 60Hz coil hum decay
    const coil = ctx.createOscillator();
    const cg = ctx.createGain();
    coil.type = 'sawtooth';
    coil.frequency.setValueAtTime(120, t);
    coil.frequency.exponentialRampToValueAtTime(58, t + 0.18);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(360, t);
    cg.gain.setValueAtTime(0.045, t);
    cg.gain.exponentialRampToValueAtTime(0.0005, t + 0.19);
    coil.connect(lp);
    lp.connect(cg);
    cg.connect(ctx.destination);
    coil.start(t);
    coil.stop(t + 0.2);
  } catch {
    // ignore
  }
}

/**
 * 20. Context Menu Unfurl Pop (Right-click desktop)
 */
export function playMenuPop() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const pop = ctx.createBufferSource();
    pop.buffer = createNoiseBuffer(ctx, 0.015, 'pink');
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1800, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.07, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.015);
    pop.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    pop.start(t);
  } catch {
    // ignore
  }
}

/**
 * 21. Soft Tape Fast-Forward Zip (Back to Top)
 */
export function playWhooshUp() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const air = ctx.createBufferSource();
    air.buffer = createNoiseBuffer(ctx, 0.18, 'pink');
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(500, t);
    bp.frequency.exponentialRampToValueAtTime(3200, t + 0.16);
    bp.Q.setValueAtTime(2.0, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.075, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    air.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    air.start(t);
  } catch {
    // ignore
  }
}

/**
 * 22. Muffled Quiet Mechanical Key (Search bar typing)
 */
export function playSoftKey() {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const key = ctx.createBufferSource();
    key.buffer = createNoiseBuffer(ctx, 0.01, 'pink');
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(1100 + Math.random() * 350, t);
    lp.Q.setValueAtTime(1.8, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.04, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.01);

    key.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    key.start(t);
  } catch {
    // ignore
  }
}
