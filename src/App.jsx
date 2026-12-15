import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { db, auth, ADMIN, SITE, MUSIC } from './firebase';
import {
  doc,
  getDoc,
  setDoc,
  getDocs,
  collection,
  increment,
} from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { SEC, NAME, VALID_SECTIONS, NOW_ICONS, md } from './constants';
import { useTheme } from './hooks/useTheme';
import { useDesktopTheme } from './hooks/useDesktopTheme';
import { useToast } from './components/Toast';
import {
  playBeep,
  playCassetteClick,
  playHoverTick,
  playWindowOpen,
  playWindowClose,
  playCardShuffle,
  playScrollTick,
  playThemeShift,
  playCrtSwitch,
  playWhooshUp,
  toggleRainAudio,
  stopRainAudio,
} from './utils/sound';

import ThemeToggle from './components/ThemeToggle';
import DesktopContextMenu from './components/DesktopContextMenu';
import AmbientMotion from './components/AmbientMotion';
import PostList from './components/PostList';
import Admin from './components/Admin';
import Guestbook from './components/Guestbook';
import Search from './components/Search';
import SectionIcon from './components/SectionIcon';

export default function App() {
  const [sec, setSec] = useState(location.hash.slice(1));
  const [admin, setAdmin] = useState(false);
  const [st, setSt] = useState({});
  const [cnt, setCnt] = useState(null);
  const [rnd, setRnd] = useState(null);
  const [play, setPlay] = useState(false);
  const [rainOn, setRainOn] = useState(false);
  const [vfxOn, setVfxOn] = useState(() => {
    try {
      return localStorage.getItem('paradiso-vfx') !== 'false';
    } catch {
      return true;
    }
  });
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [rawEntryMeta, setRawEntryMeta] = useState([]);
  const [showSpecs, setShowSpecs] = useState(false);
  const [liveTrack, setLiveTrack] = useState(null);

  const au = useRef(null);
  const homeStageRef = useRef(null);
  const toast = useToast();
  const [theme] = useTheme();

  // Desktop wallpaper, CRT, and sound controls
  const {
    wallpaper,
    setWallpaper,
    cycleWallpaper,
    crtMode,
    cycleCrt,
    muted,
    toggleSound,
  } = useDesktopTheme();

  const isLightWorld = wallpaper === 'risograph' || wallpaper === 'super8';
  const effectiveTheme = isLightWorld ? 'light' : 'dark';

  // Keep [data-theme] polarity synchronized with active creative world
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', effectiveTheme);
  }, [effectiveTheme]);

  const handleToggleTheme = () => {
    playThemeShift();
    setWallpaper(isLightWorld ? 'chungking' : 'risograph');
  };

  // Validate section — redirect unknown hashes to home
  const validSec = sec && VALID_SECTIONS.has(sec) ? sec : '';

  // Update document title on navigation
  useEffect(() => {
    const title =
      validSec === 'guest'
        ? 'Guestbook'
        : validSec === 'archive'
          ? 'Archive'
          : validSec === 'admin'
            ? 'Admin'
            : NAME[validSec];
    document.title = validSec
      ? `${title} — ${SITE}`
      : `${SITE} — by Sachin`;
  }, [validSec]);

  // Hash change listener + auth + counter + entry counts
  useEffect(() => {
    const handleHash = () => {
      const hash = location.hash.slice(1);
      if (hash && !VALID_SECTIONS.has(hash)) {
        location.hash = '';
        setSec('');
        return;
      }
      if (hash) {
        playWindowOpen();
      } else {
        playWindowClose();
      }
      setSec(hash);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', handleHash);

    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setAdmin(!!u && u.email === ADMIN);
    });

    // Load "now" status
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'meta', 'status'));
        setSt(snap.data() || {});
      } catch (err) {
        console.error('Failed to load status:', err);
      }
    })();

    // Visitor counter
    const counterDoc = doc(db, 'meta', 'counter');
    (async () => {
      try {
        if (!sessionStorage.getItem('v')) {
          sessionStorage.setItem('v', '1');
          await setDoc(counterDoc, { n: increment(1) }, { merge: true });
        }
        const snap = await getDoc(counterDoc);
        setCnt(snap.data()?.n);
      } catch (err) {
        console.error('Counter error:', err);
      }
    })();

    // Load entry counts metadata for icon badges
    (async () => {
      try {
        const snap = await getDocs(collection(db, 'entries'));
        setRawEntryMeta(
          snap.docs.map((d) => ({
            type: d.data().type,
            draft: !!d.data().draft,
          }))
        );
      } catch {
        // non-critical
      }
    })();

    return () => {
      window.removeEventListener('hashchange', handleHash);
      unsubAuth();
    };
  }, []);

  // Derive visible entry counts (hide drafts from non-admin desktop badges)
  const entryCounts = useMemo(() => {
    const counts = {};
    rawEntryMeta.forEach((item) => {
      if (item.type && (admin || !item.draft)) {
        counts[item.type] = (counts[item.type] || 0) + 1;
      }
    });
    return counts;
  }, [rawEntryMeta, admin]);

  // Live Spotify sync via Last.fm API
  useEffect(() => {
    if (!st.lastFmUser) return;
    const fetchLastFm = async () => {
      try {
        const res = await fetch(
          `https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&user=${encodeURIComponent(
            st.lastFmUser
          )}&api_key=94cf9fc7598c1d5ec5bbd240d99ff604&format=json&limit=1`
        );
        const data = await res.json();
        const track = data?.recenttracks?.track?.[0];
        if (track) {
          const isNowPlaying = track['@attr']?.nowplaying === 'true';
          setLiveTrack({
            title: track.name,
            artist: track.artist['#text'],
            isPlaying: isNowPlaying,
          });
        }
      } catch {
        // silent fail
      }
    };

    fetchLastFm();
    const interval = setInterval(fetchLastFm, 25000);
    return () => clearInterval(interval);
  }, [st.lastFmUser]);

  // Keyboard shortcuts: Escape to close modals/windows
  useEffect(() => {
    const handler = (e) => {
      if (
        e.key === 'Escape' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        if (showSpecs) {
          setShowSpecs(false);
        } else if (rnd) {
          setRnd(null);
        } else {
          location.hash = '';
          setSec('');
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [rnd, showSpecs]);

  // Back to top button visibility + delicate wheel/scroll detent SFX
  useEffect(() => {
    let lastScrollY = window.scrollY;
    const handleScroll = () => {
      const y = window.scrollY;
      setShowBackToTop(y > 300);
      if (Math.abs(y - lastScrollY) > 48) {
        lastScrollY = y;
        playScrollTick();
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Random entry — strictly published personal facts & trivia about Sachin
  const random = useCallback(
    async (e) => {
      if (e) e.preventDefault();
      playCardShuffle();
      try {
        const snap = await getDocs(collection(db, 'entries'));
        const all = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((d) => admin || !d.draft);
        const facts = all.filter((d) => d.type === 'fact');
        const thoughts = all.filter((d) => d.type === 'thought');
        const pool = facts.length > 0 ? facts : thoughts.length > 0 ? thoughts : [];

        if (pool.length > 0) {
          const pick = pool[Math.floor(Math.random() * pool.length)];
          setRnd(pick);
        } else {
          setRnd({
            title: 'Hi, I’m Sachin! ☺',
            body: 'Welcome to Paradiso! Add trivia and fun facts about yourself in the Admin panel under **About Me (☺)** to see them randomly appear here.',
          });
        }
      } catch (err) {
        toast('Failed to load random fact: ' + err.message, 'error');
      }
    },
    [toast, admin]
  );

  // Music toggle with cassette latch sound
  const toggleMusic = async () => {
    if (!au.current) return;
    playCassetteClick();
    if (play) {
      au.current.pause();
      setPlay(false);
    } else {
      try {
        await au.current.play();
        setPlay(true);
      } catch (err) {
        toast('Could not start audio: ' + err.message, 'error');
        setPlay(false);
      }
    }
  };

  const scrollToTop = () => {
    playWhooshUp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const windowTitle =
    validSec === 'guest'
      ? 'Guestbook'
      : validSec === 'archive'
        ? 'Archive'
        : validSec === 'admin'
          ? 'Admin'
          : NAME[validSec];

  const handleToggleRain = () => {
    if (muted) {
      toast('Enable SFX first to hear ambient rain', 'info');
      return;
    }
    const active = toggleRainAudio();
    setRainOn(active);
  };

  const handleToggleSound = () => {
    if (!muted) {
      stopRainAudio();
      setRainOn(false);
    }
    toggleSound();
  };

  const handleToggleVfx = () => {
    playCrtSwitch();
    setVfxOn((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('paradiso-vfx', next ? 'true' : 'false');
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Subtle 3D camera parallax tilt on homepage stage
  const handleStageMouseMove = (e) => {
    if (!vfxOn || !homeStageRef.current) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const x = e.clientX / Math.max(1, window.innerWidth) - 0.5;
    const y = e.clientY / Math.max(1, window.innerHeight) - 0.5;
    homeStageRef.current.style.setProperty('--tilt-x', `${(-y * 3.2).toFixed(2)}deg`);
    homeStageRef.current.style.setProperty('--tilt-y', `${(x * 3.6).toFixed(2)}deg`);
  };

  const resetStageTilt = () => {
    if (homeStageRef.current) {
      homeStageRef.current.style.setProperty('--tilt-x', '0deg');
      homeStageRef.current.style.setProperty('--tilt-y', '0deg');
    }
  };

  return (
    <>
      {/* Real-Time Moving CGI & Volumetric VFX Engine */}
      <AmbientMotion wallpaper={wallpaper} active={!validSec && vfxOn} />

      {/* Desktop Right-Click Context Menu */}
      <DesktopContextMenu
        wallpaper={wallpaper}
        setWallpaper={setWallpaper}
        crtMode={crtMode}
        cycleCrt={cycleCrt}
        muted={muted}
        toggleSound={handleToggleSound}
        onOpenSpecs={() => setShowSpecs(true)}
      />

      <main
        className="desk"
        onClick={(e) => {
          const target = e.target.closest('button,a,.ico');
          if (target && !target.closest('.ico') && !target.closest('[data-custom-sfx="true"]')) {
            playBeep();
          }
        }}
      >
        {/* ===== HOMEPAGE ===== */}
        {!validSec && (
          <div
            ref={homeStageRef}
            className="home-view home-vfx-stage fade-in"
            onPointerMove={handleStageMouseMove}
            onPointerLeave={resetStageTilt}
          >
            <h1
              className="hero-title glitch"
              data-t={SITE}
              onPointerEnter={playHoverTick}
            >
              {SITE}
            </h1>
            <p className="by">by Sachin · 2026</p>

            {/* Search */}
            <Search admin={admin} />

            {/* Desktop icons grid */}
            <nav className="icons" aria-label="Sections">
              {SEC.map(([k, n, icon], i) => (
                <a
                  className="ico ico-stagger"
                  key={k}
                  href={'#' + k}
                  aria-label={n}
                  style={{ '--ico-i': i }}
                  onPointerEnter={playHoverTick}
                  onFocus={playHoverTick}
                >
                  <span>
                    <SectionIcon type={k} fallback={icon} size={26} />
                  </span>
                  <span className="ico-label">
                    {n}
                    {entryCounts[k] > 0 && (
                      <span className="badge" aria-label={`${entryCounts[k]} entries`}>
                        {entryCounts[k]}
                      </span>
                    )}
                  </span>
                </a>
              ))}
              <a
                className="ico ico-stagger"
                href="#archive"
                aria-label="Archive"
                style={{ '--ico-i': SEC.length }}
                onPointerEnter={playHoverTick}
                onFocus={playHoverTick}
              >
                <span>☰</span>
                <span className="ico-label">Archive</span>
              </a>
              <a
                className="ico ico-stagger"
                href="#guest"
                aria-label="Guestbook"
                style={{ '--ico-i': SEC.length + 1 }}
                onPointerEnter={playHoverTick}
                onFocus={playHoverTick}
              >
                <span>✍</span>
                <span className="ico-label">Guestbook</span>
              </a>
              <a
                className="ico ico-stagger"
                href="#"
                role="button"
                onClick={random}
                onPointerEnter={playHoverTick}
                onFocus={playHoverTick}
                aria-label="Random fact about Sachin"
                style={{ '--ico-i': SEC.length + 2 }}
              >
                <span>?</span>
                <span className="ico-label">Random Me</span>
              </a>
            </nav>

            {/* Now status window with live Spotify integration */}
            <section className="win now-window">
              <div className="bar">
                <span>now.txt</span>
                {liveTrack && <span className="now-live-tag">LIVE SYNC 🎵</span>}
              </div>
              <div
              className="body"
              onScroll={(e) => {
                if (e.currentTarget.scrollTop > 0) playScrollTick();
              }}
            >
                {/* Real-time Spotify / Last.fm Track */}
                {liveTrack ? (
                  <p className="now-live-track">
                    <span className="now-icon">🎧</span>
                    <b>currently listening:</b> {liveTrack.title} ― {liveTrack.artist}
                    {liveTrack.isPlaying && (
                      <span className="live-eq" title="Playing on Spotify">
                        {' '}ılı.lıllılı.ıllı
                      </span>
                    )}
                  </p>
                ) : (
                  st.listening && (
                    <p>
                      <span className="now-icon">{NOW_ICONS.listening}</span>
                      <b>currently listening:</b> {st.listening}
                    </p>
                  )
                )}

                {['watching', 'reading'].map(
                  (x) =>
                    st[x] && (
                      <p key={x}>
                        <span className="now-icon">{NOW_ICONS[x]}</span>
                        <b>currently {x}:</b> {st[x]}
                      </p>
                    )
                )}

                {st.thought && (
                  <p>
                    <span className="now-icon">{NOW_ICONS.thought}</span>
                    <b>thought of the day:</b> {st.thought}
                  </p>
                )}

                {!st.listening && !st.watching && !st.reading && !st.thought && !liveTrack && (
                  <p className="empty-state">nothing right now.</p>
                )}
              </div>
            </section>
          </div>
        )}

        {/* ===== SECTION WINDOW ===== */}
        {validSec && (
          <section className="win section-window slide-in">
            <div className="bar">
              <span>{windowTitle}</span>
              <a
                href="#"
                data-custom-sfx="true"
                title="Close (Esc)"
                aria-label="Close window"
              >
                ✕
              </a>
            </div>
            <div
              className="body"
              onScroll={(e) => {
                if (e.currentTarget.scrollTop > 0) playScrollTick();
              }}
            >
              {validSec === 'guest' ? (
                <Guestbook admin={admin} />
              ) : validSec === 'admin' ? (
                <Admin admin={admin} />
              ) : (
                <PostList t={validSec} admin={admin} />
              )}
            </div>
          </section>
        )}

        {/* ===== RANDOM ME MODAL ===== */}
        {rnd && (
          <div className="modal" onClick={() => setRnd(null)}>
            <div className="win modal-win" onClick={(e) => e.stopPropagation()}>
              <div className="bar">
                <span>random fact about me ☺</span>
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setRnd(null);
                  }}
                  aria-label="Close modal"
                >
                  ✕
                </a>
              </div>
              <div
              className="body"
              onScroll={(e) => {
                if (e.currentTarget.scrollTop > 0) playScrollTick();
              }}
            >
                <h3>{rnd.title}</h3>
                {rnd.image && (
                  <img src={rnd.image} alt={rnd.title || 'Fact attachment'} />
                )}
                <div className="md" dangerouslySetInnerHTML={md(rnd.body)} />
              </div>
            </div>
          </div>
        )}

        {/* ===== SYSTEM SPECS MODAL ===== */}
        {showSpecs && (
          <div className="modal" onClick={() => setShowSpecs(false)}>
            <div className="win modal-win" onClick={(e) => e.stopPropagation()}>
              <div className="bar">
                <span>System Properties · Paradiso OS</span>
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setShowSpecs(false);
                  }}
                  aria-label="Close modal"
                >
                  ✕
                </a>
              </div>
              <div className="body system-specs-body">
                <div className="specs-header">
                  <span className="specs-logo">✦ PARADISO OS</span>
                  <small>Version 2.2 · Release 2026</small>
                </div>
                <hr className="specs-divider" />
                <div className="specs-grid">
                  <div><b>Architect:</b> Sachin Bhattacharya</div>
                  <div><b>Environment:</b> React 18 + Vite 5</div>
                  <div><b>Database:</b> Cloud Firestore (Decentralized)</div>
                  <div><b>Storage:</b> Cloudinary Media</div>
                  <div><b>Audio Engine:</b> Web Audio API Synthesizer</div>
                  <div><b>Active Wallpaper:</b> {wallpaper.toUpperCase()}</div>
                  <div><b>CRT Scanlines:</b> {crtMode.toUpperCase()}</div>
                  <div><b>Total Sections:</b> {SEC.length} Bespoke Themes</div>
                </div>
                <p className="specs-tip">
                  💡 Tip: Right-click anywhere on the desktop to change wallpapers, toggle CRT modes, or mute sounds!
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ===== TASKBAR ===== */}
      <footer className="task">
        <a href="#" aria-label="Home">▶ {SITE}</a>
        <ThemeToggle theme={effectiveTheme || theme} toggleTheme={handleToggleTheme} />

        {/* Sound Toggle Button */}
        <button
          className="taskbar-tool-btn"
          onClick={handleToggleSound}
          title={muted ? 'Sound Muted (Click to enable)' : 'Sound Enabled (Click to mute)'}
          aria-label={muted ? 'Enable sound' : 'Mute sound'}
        >
          {muted ? 'SFX: OFF' : 'SFX: ON'}
        </button>

        {/* Ambient Rain Audio Toggle */}
        <button
          className={`taskbar-tool-btn ${rainOn ? 'rain-active' : ''}`}
          onClick={handleToggleRain}
          title="Toggle atmospheric midnight rain audio"
        >
          {rainOn ? 'RAIN: ON' : 'RAIN: OFF'}
        </button>

        {/* Creative Theme Cycler */}
        <button
          className="taskbar-tool-btn mood-btn"
          data-custom-sfx="true"
          onClick={() => {
            playThemeShift();
            cycleWallpaper();
          }}
          onPointerEnter={playHoverTick}
          title={`Active Theme: ${wallpaper.toUpperCase()} (Click to switch visual worlds)`}
        >
          THEME: {wallpaper.toUpperCase()}
        </button>

        {/* CRT Mode Cycler */}
        <button
          className="taskbar-tool-btn crt-btn"
          data-custom-sfx="true"
          onClick={() => {
            playCrtSwitch();
            cycleCrt();
          }}
          onPointerEnter={playHoverTick}
          title={`CRT Effect: ${crtMode.toUpperCase()} (Click to toggle)`}
        >
          CRT: {crtMode.toUpperCase()}
        </button>

        {/* CGI VFX Toggle */}
        <button
          className={`taskbar-tool-btn ${vfxOn ? 'vfx-active' : ''}`}
          data-custom-sfx="true"
          onClick={handleToggleVfx}
          onPointerEnter={playHoverTick}
          title="Toggle live CGI background visual effects"
        >
          {vfxOn ? 'VFX: ON' : 'VFX: OFF'}
        </button>

        <span aria-label="Visitor count">
          {cnt != null && `visitors: ${String(cnt).padStart(6, '0')}`}
        </span>

        {MUSIC && (
          <>
            <audio
              ref={au}
              src={MUSIC}
              loop
              onPlay={() => setPlay(true)}
              onPause={() => setPlay(false)}
            />
            <button
              onClick={toggleMusic}
              aria-label={play ? 'Pause music' : 'Play music'}
              title="Cassette Audio Player"
            >
              {play ? '❚❚' : '♪'}
            </button>
          </>
        )}
        <a href="#admin" aria-label="Admin panel">⚙</a>
      </footer>

      {/* ===== BACK TO TOP ===== */}
      {showBackToTop && (
        <button
          className="back-to-top"
          data-custom-sfx="true"
          onClick={scrollToTop}
          onPointerEnter={playHoverTick}
          title="Back to top"
          aria-label="Back to top"
        >
          ↑
        </button>
      )}
    </>
  );
}
