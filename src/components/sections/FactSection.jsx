import { useState, useMemo } from 'react';
import IdBadgeFact from './IdBadgeFact';
import { playCardShuffle } from '../../utils/sound';

export default function FactSection({ items, admin = false, onEdit, reload }) {
  const [search, setSearch] = useState('');
  const [highlightedId, setHighlightedId] = useState(null);

  const filtered = useMemo(() => {
    let list = [...items];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (f) => f.title?.toLowerCase().includes(q) || f.body?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [items, search]);

  const highlightedItem = useMemo(() => {
    if (!highlightedId) return null;
    return items.find((f) => f.id === highlightedId) || null;
  }, [items, highlightedId]);

  const rollRandomFact = () => {
    if (!items.length) return;
    playCardShuffle();
    const randomItem = items[Math.floor(Math.random() * items.length)];
    setHighlightedId(randomItem.id);
  };

  return (
    <div className="fact-section-wrap">
      <div className="section-header-banner fact-banner">
        <div className="section-banner-title-box">
          <span className="section-banner-icon">☺</span>
          <div>
            <h2 className="section-banner-heading">IDENTITY DOSSIER · ABOUT SACHIN</h2>
            <p className="section-banner-sub">Verified personal trivia, lore, quirks, and random facts from the archive.</p>
          </div>
        </div>

        <div className="section-stat-badges">
          <div className="stat-badge">
            <span className="stat-num">{items.length}</span>
            <span className="stat-lbl">RECORDS</span>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              className="filter-btn spotlight-trigger-btn"
              onClick={rollRandomFact}
            >
              🎲 PICK RANDOM FACT
            </button>
          )}
        </div>
      </div>

      {highlightedItem && (
        <div className="quote-spotlight-frame">
          <div className="spotlight-bar">
            <span>☺ RANDOM DOSSIER PULL</span>
            <button type="button" className="clear-search-btn" onClick={() => setHighlightedId(null)}>
              ✕ CLOSE
            </button>
          </div>
          <IdBadgeFact
            r={highlightedItem}
            admin={admin}
            onEdit={onEdit}
            reload={reload}
            index={0}
          />
        </div>
      )}

      <div className="section-filter-bar">
        <div className="filter-group">
          <span className="filter-label">DOSSIER FILES:</span>
          <span className="badge-pill">{filtered.length} VERIFIED CARDS</span>
        </div>

        <div className="filter-group right-controls">
          <input
            type="search"
            placeholder="Search facts or trivia..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="section-search-input"
          />
        </div>
      </div>

      <div className="id-badges-grid">
        {filtered.length === 0 ? (
          <p className="empty-state">No dossier facts match this search.</p>
        ) : (
          filtered.map((r, i) => (
            <IdBadgeFact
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
