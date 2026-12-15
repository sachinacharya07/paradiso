import { useState, useMemo } from 'react';
import QuotePoster from './QuotePoster';
import { playCardShuffle, playBeep } from '../../utils/sound';

function getQuoteAuthor(r) {
  if (r.title && r.body) return r.title.trim();
  if (r.extra) return r.extra.trim();
  return 'Anonymous';
}

export default function QuoteSection({ items, admin = false, onEdit, reload }) {
  const [authorFilter, setAuthorFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [spotlightId, setSpotlightId] = useState(null);

  const authors = useMemo(() => {
    const counts = new Map();
    items.forEach((item) => {
      const a = getQuoteAuthor(item);
      if (a && a !== 'Anonymous') {
        counts.set(a, (counts.get(a) || 0) + 1);
      }
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [items]);

  const spotlightItem = useMemo(() => {
    if (!spotlightId) return null;
    return items.find((q) => q.id === spotlightId) || null;
  }, [items, spotlightId]);

  const filtered = useMemo(() => {
    let list = [...items];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (item) =>
          item.title?.toLowerCase().includes(q) ||
          item.body?.toLowerCase().includes(q) ||
          item.extra?.toLowerCase().includes(q)
      );
    }

    if (authorFilter !== 'all') {
      list = list.filter((item) => getQuoteAuthor(item).toLowerCase() === authorFilter.toLowerCase());
    }

    list.sort((a, b) => (b.date?.seconds || 0) - (a.date?.seconds || 0));
    return list;
  }, [items, search, authorFilter]);

  const pickSpotlight = () => {
    if (!items.length) return;
    playCardShuffle();
    const randomItem = items[Math.floor(Math.random() * items.length)];
    setSpotlightId(randomItem.id);
  };

  return (
    <div className="quote-section-wrap">
      <div className="section-header-banner quote-banner">
        <div className="section-banner-title-box">
          <span className="section-banner-icon">❝</span>
          <div>
            <h2 className="section-banner-heading">TYPOGRAPHIC QUOTE HALL</h2>
            <p className="section-banner-sub">Lines from films, books, philosophy, and overheard moments worth framing.</p>
          </div>
        </div>

        <div className="section-stat-badges">
          <div className="stat-badge">
            <span className="stat-num">{items.length}</span>
            <span className="stat-lbl">QUOTES</span>
          </div>
          <div className="stat-badge">
            <span className="stat-num">{authors.length || 1}</span>
            <span className="stat-lbl">VOICES</span>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              className="filter-btn spotlight-trigger-btn"
              onClick={pickSpotlight}
            >
              ✦ SPOTLIGHT QUOTE
            </button>
          )}
        </div>
      </div>

      {spotlightItem && (
        <div className="quote-spotlight-frame">
          <div className="spotlight-bar">
            <span>✦ DAILY TYPESET SPOTLIGHT</span>
            <button type="button" className="clear-search-btn" onClick={() => setSpotlightId(null)}>
              ✕ CLOSE
            </button>
          </div>
          <QuotePoster
            r={spotlightItem}
            admin={admin}
            onEdit={onEdit}
            reload={reload}
            index={0}
          />
        </div>
      )}

      <div className="section-filter-bar">
        <div className="filter-group">
          <span className="filter-label">AUTHOR:</span>
          <button
            type="button"
            className={`filter-btn ${authorFilter === 'all' ? 'active' : ''}`}
            onClick={() => {
              playBeep();
              setAuthorFilter('all');
            }}
          >
            ALL ({items.length})
          </button>
          {authors.map(([authName, cnt]) => (
            <button
              key={authName}
              type="button"
              className={`filter-btn ${authorFilter.toLowerCase() === authName.toLowerCase() ? 'active' : ''}`}
              onClick={() => {
                playBeep();
                setAuthorFilter(authName);
              }}
            >
              {authName} ({cnt})
            </button>
          ))}
        </div>

        <div className="filter-group right-controls">
          <input
            type="search"
            placeholder="Search quotes or sources..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="section-search-input"
          />
        </div>
      </div>

      <div className="quotes-masonry">
        {filtered.length === 0 ? (
          <p className="empty-state">No quotes match your filter.</p>
        ) : (
          filtered.map((r, i) => (
            <QuotePoster
              key={r.id}
              r={r}
              admin={admin}
              onEdit={onEdit}
              reload={reload}
              index={i}
            />
          ))
        )}
      </div>
    </div>
  );
}
