import { useState, useMemo } from 'react';
import RolodexFind from './RolodexFind';
import { playPaperTear, playBeep } from '../../utils/sound';

function extractDomain(extra) {
  if (!extra) return '';
  try {
    return new URL(extra.startsWith('http') ? extra : `https://${extra}`).hostname.replace('www.', '');
  } catch {
    return '';
  }
}

export default function FindSection({ items, admin = false, onEdit, reload }) {
  const [domainFilter, setDomainFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [search, setSearch] = useState('');

  const domains = useMemo(() => {
    const counts = new Map();
    items.forEach((item) => {
      const d = extractDomain(item.extra);
      if (d) counts.set(d, (counts.get(d) || 0) + 1);
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [items]);

  const filteredAndSorted = useMemo(() => {
    let list = [...items];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (f) =>
          f.title?.toLowerCase().includes(q) ||
          f.extra?.toLowerCase().includes(q) ||
          f.body?.toLowerCase().includes(q)
      );
    }

    if (domainFilter !== 'all') {
      list = list.filter((f) => extractDomain(f.extra) === domainFilter);
    }

    if (sortBy === 'title') {
      list.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else if (sortBy === 'domain') {
      list.sort((a, b) => extractDomain(a.extra).localeCompare(extractDomain(b.extra)));
    } else {
      list.sort((a, b) => (b.date?.seconds || 0) - (a.date?.seconds || 0));
    }

    return list;
  }, [items, search, domainFilter, sortBy]);

  return (
    <div className="find-section-wrap">
      <div className="section-header-banner find-banner">
        <div className="section-banner-title-box">
          <span className="section-banner-icon">⌕</span>
          <div>
            <h2 className="section-banner-heading">ROLODEX INDEX · WEB FINDS</h2>
            <p className="section-banner-sub">Hand-picked websites, tools, obscure corners of the net, and digital treasures.</p>
          </div>
        </div>

        <div className="section-stat-badges">
          <div className="stat-badge">
            <span className="stat-num">{items.length}</span>
            <span className="stat-lbl">LINKS</span>
          </div>
          <div className="stat-badge">
            <span className="stat-num">{domains.length}</span>
            <span className="stat-lbl">DOMAINS</span>
          </div>
        </div>
      </div>

      <div className="section-filter-bar">
        <div className="filter-group">
          <span className="filter-label">SOURCE:</span>
          <button
            type="button"
            className={`filter-btn ${domainFilter === 'all' ? 'active' : ''}`}
            onClick={() => {
              playPaperTear();
              setDomainFilter('all');
            }}
          >
            ALL ({items.length})
          </button>
          {domains.map(([dom, cnt]) => (
            <button
              key={dom}
              type="button"
              className={`filter-btn ${domainFilter === dom ? 'active' : ''}`}
              onClick={() => {
                playPaperTear();
                setDomainFilter(dom);
              }}
            >
              {dom} ({cnt})
            </button>
          ))}
        </div>

        <div className="filter-group right-controls">
          <input
            type="search"
            placeholder="Search links or notes..."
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
            <option value="newest">Latest Saved</option>
            <option value="title">Title (A-Z)</option>
            <option value="domain">Domain (A-Z)</option>
          </select>
        </div>
      </div>

      <div className="rolodex-list">
        {filteredAndSorted.length === 0 ? (
          <p className="empty-state">No bookmarks match this filter.</p>
        ) : (
          filteredAndSorted.map((r, i) => (
            <RolodexFind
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
