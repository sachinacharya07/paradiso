import { useState, useMemo } from 'react';
import EditorialArticle from './EditorialArticle';
import { readingTime } from '../../constants';
import { playBeep } from '../../utils/sound';

const EDITORIAL_META = {
  post: {
    icon: '✎',
    heading: 'DISPATCH WIRE · PERSONAL UPDATES',
    sub: 'Status logs, life updates, and recent dispatches from the desk.',
    bannerClass: 'post-banner',
    countLabel: 'UPDATES',
  },
  essay: {
    icon: '¶',
    heading: 'THE PARADISO REVIEW · ESSAYS',
    sub: 'Longform reflections, cultural notes, and quiet midnight philosophy.',
    bannerClass: 'essay-banner',
    countLabel: 'ESSAYS',
  },
  creative: {
    icon: '✦',
    heading: 'EXPERIMENTAL ATELIER · CREATIVE',
    sub: 'Photography, visual sketches, graphic experiments, and creative works.',
    bannerClass: 'creative-banner',
    countLabel: 'WORKS',
  },
  interest: {
    icon: '♥',
    heading: 'CABINET OF CURIOSITIES · INTERESTS',
    sub: 'Rabbit holes, aesthetics, crafts, and obsessions worth documenting.',
    bannerClass: 'interest-banner',
    countLabel: 'OBSESSIONS',
  },
};

export default function EditorialSection({ t, items, admin = false, onEdit, reload }) {
  const [search, setSearch] = useState('');
  const [mediaOnly, setMediaOnly] = useState(false);
  const [sortBy, setSortBy] = useState('newest');

  const meta = EDITORIAL_META[t] || EDITORIAL_META.post;

  const totalMinutes = useMemo(() => {
    return items.reduce((acc, item) => acc + readingTime(item.body), 0);
  }, [items]);

  const mediaCount = useMemo(() => {
    return items.filter((item) => !!item.image).length;
  }, [items]);

  const filteredAndSorted = useMemo(() => {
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

    if (mediaOnly) {
      list = list.filter((item) => !!item.image);
    }

    if (sortBy === 'longest') {
      list.sort((a, b) => (b.body?.length || 0) - (a.body?.length || 0));
    } else if (sortBy === 'title') {
      list.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else {
      list.sort((a, b) => (b.date?.seconds || 0) - (a.date?.seconds || 0));
    }

    return list;
  }, [items, search, mediaOnly, sortBy]);

  return (
    <div className={`editorial-section-wrap section-type-${t}`}>
      <div className={`section-header-banner ${meta.bannerClass}`}>
        <div className="section-banner-title-box">
          <span className="section-banner-icon">{meta.icon}</span>
          <div>
            <h2 className="section-banner-heading">{meta.heading}</h2>
            <p className="section-banner-sub">{meta.sub}</p>
          </div>
        </div>

        <div className="section-stat-badges">
          <div className="stat-badge">
            <span className="stat-num">{items.length}</span>
            <span className="stat-lbl">{meta.countLabel}</span>
          </div>
          <div className="stat-badge">
            <span className="stat-num">{totalMinutes}m</span>
            <span className="stat-lbl">TOTAL READ</span>
          </div>
        </div>
      </div>

      <div className="section-filter-bar">
        <div className="filter-group">
          <span className="filter-label">SHOW:</span>
          <button
            type="button"
            className={`filter-btn ${!mediaOnly ? 'active' : ''}`}
            onClick={() => {
              playBeep();
              setMediaOnly(false);
            }}
          >
            ALL ({items.length})
          </button>
          {mediaCount > 0 && (
            <button
              type="button"
              className={`filter-btn ${mediaOnly ? 'active' : ''}`}
              onClick={() => {
                playBeep();
                setMediaOnly(true);
              }}
            >
              ▣ WITH IMAGES ({mediaCount})
            </button>
          )}
        </div>

        <div className="filter-group right-controls">
          <input
            type="search"
            placeholder={`Search ${meta.countLabel.toLowerCase()}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="section-search-input"
          />

          <select
            className="section-sort-select"
            value={sortBy}
            onChange={(e) => {
              playBeep();
              setSortBy(e.target.value);
            }}
          >
            <option value="newest">Latest Published</option>
            <option value="longest">Longest Read</option>
            <option value="title">Title (A-Z)</option>
          </select>
        </div>
      </div>

      <div className="editorial-feed">
        {filteredAndSorted.length === 0 ? (
          <p className="empty-state">nothing here yet.</p>
        ) : (
          filteredAndSorted.map((r, i) => (
            <EditorialArticle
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
