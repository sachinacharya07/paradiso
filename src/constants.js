import { marked } from 'marked';

/**
 * Section definitions: [key, label, icon]
 */
export const SEC = [
  ['post', 'Updates', '✎'],
  ['review', 'Movies', '▶'],
  ['book', 'Books', '▤'],
  ['music', 'Mixtapes', '♫'],
  ['game', 'Arcade', '❖'],
  ['poem', 'Poems', '❀'],
  ['essay', 'Essays', '¶'],
  ['creative', 'Creative', '✦'],
  ['project', 'Work', '⚙'],
  ['interest', 'Interests', '♥'],
  ['thought', 'Thoughts', '☁'],
  ['quote', 'Quotes', '❝'],
  ['find', 'Finds', '⌕'],
  ['letter', 'Letters', '✉'],
  ['bucket', 'Bucket List', '☑'],
  ['timeline', 'Timeline', '◷'],
  ['scrap', 'Scrapbook', '▣'],
  ['fact', 'About Me', '☺'],
];

/**
 * Extra field placeholder text per section type.
 */
export const EXTRA = {
  review: 'Your Rating & Year (e.g. 4.5/5 · 2024 or 9/10)',
  book: 'Author · Rating · Status (e.g. Haruki Murakami · 5/5 · Finished)',
  music: 'Artist · Genre · Year (e.g. Tatsuro Yamashita · City Pop · 1982)',
  game: 'Platform · Score · Status (e.g. SNES · 9.5/10 · Beaten)',
  bucket: 'Date done (blank = not yet)',
  timeline: 'Date',
  find: 'Link URL',
};

/**
 * Section types that should show their body content expanded by default.
 */
export const SHORT = [
  'poem', 'thought', 'quote', 'fact', 'bucket', 'timeline', 'letter', 'book', 'music', 'game',
];

/**
 * Map of section key → display name.
 */
export const NAME = Object.fromEntries(SEC.map(s => [s[0], s[1]]));

/**
 * Set of all valid hash sections (for unknown route handling).
 */
export const VALID_SECTIONS = new Set(
  SEC.map(s => s[0]).concat(['archive', 'guest', 'admin'])
);

/**
 * Icons for "Now" section status types.
 */
export const NOW_ICONS = {
  listening: '🎧',
  watching: '📺',
  reading: '📖',
  thought: '💭',
};

/**
 * Average words per minute for reading time estimation.
 */
export const WPM = 200;

export function readingTime(text) {
  if (!text) return 0;
  const words = text.trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(words / WPM));
}

let ctx;
export function beep() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 520;
    g.gain.value = 0.03;
    o.connect(g);
    g.connect(ctx.destination);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
    o.start();
    o.stop(ctx.currentTime + 0.05);
  } catch {
    // audio not available
  }
}

/**
 * Configure marked with:
 * - HTML escaping (XSS prevention)
 * - Rich media auto-embeds for YouTube videos and Spotify tracks/albums
 */
marked.use({
  renderer: {
    html(token) {
      const raw = typeof token === 'object' && token.raw ? token.raw : String(token);
      return raw.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    },
    link(arg1, titleArg, textArg) {
      const href = typeof arg1 === 'object' ? arg1.href : arg1;
      const title = typeof arg1 === 'object' ? arg1.title : titleArg;
      const text = typeof arg1 === 'object' ? arg1.text : textArg;

      if (!href) return text || '';
      const trimmedHref = String(href).trim();
      const isSafeUrl = /^(https?:\/\/|mailto:|#|\/)/i.test(trimmedHref);
      if (!isSafeUrl) return text || '';

      // Auto-embed YouTube
      const ytMatch = trimmedHref.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
      if (ytMatch && (text === trimmedHref || !text)) {
        return `<div class="retro-media-embed youtube-embed"><iframe src="https://www.youtube-nocookie.com/embed/${ytMatch[1]}" frameborder="0" allowfullscreen loading="lazy" title="YouTube video"></iframe></div>`;
      }

      // Auto-embed Spotify
      const spMatch = trimmedHref.match(/open\.spotify\.com\/(track|album|playlist)\/([a-zA-Z0-9]+)/);
      if (spMatch && (text === trimmedHref || !text)) {
        return `<div class="retro-media-embed spotify-embed"><iframe src="https://open.spotify.com/embed/${spMatch[1]}/${spMatch[2]}" width="100%" height="152" frameborder="0" allow="encrypted-media" loading="lazy" title="Spotify audio"></iframe></div>`;
      }

      const safeHref = trimmedHref.replace(/"/g, '&quot;');
      const safeTitle = title ? String(title).replace(/"/g, '&quot;') : '';
      return `<a href="${safeHref}"${safeTitle ? ` title="${safeTitle}"` : ''} target="_blank" rel="noopener noreferrer">${text}</a>`;
    },
    image(arg1, titleArg, textArg) {
      const href = typeof arg1 === 'object' ? arg1.href : arg1;
      const title = typeof arg1 === 'object' ? arg1.title : titleArg;
      const text = typeof arg1 === 'object' ? arg1.text : textArg;

      if (!href) return '';
      const trimmedHref = String(href).trim();
      if (!/^(https?:\/\/|\/)/i.test(trimmedHref)) return '';

      const safeHref = trimmedHref.replace(/"/g, '&quot;');
      const safeAlt = (text || '').replace(/"/g, '&quot;');
      const safeTitle = title ? String(title).replace(/"/g, '&quot;') : '';
      return `<img src="${safeHref}" alt="${safeAlt}"${safeTitle ? ` title="${safeTitle}"` : ''} loading="lazy" />`;
    },
  },
});

export function md(t) {
  return { __html: marked.parse(t || '') };
}

export function normalizeHttpUrl(raw) {
  if (!raw) return '';
  const trimmed = String(raw).trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';
  return `https://${trimmed}`;
}

export function formatDate(date) {
  if (!date) return '';
  try {
    let d = null;
    if (typeof date.toDate === 'function') {
      d = date.toDate();
    } else if (date instanceof Date) {
      d = date;
    } else if (typeof date === 'string' || typeof date === 'number') {
      d = new Date(date);
    }
    if (d && !isNaN(d.getTime())) {
      return d.toLocaleDateString();
    }
  } catch {
    // fall through
  }
  return '';
}

export const PAGE_SIZE = 20;
