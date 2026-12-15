import { useState, useMemo } from 'react';
import ProjectBlueprint from './ProjectBlueprint';
import { playBeep } from '../../utils/sound';

function parseProjectTags(extra) {
  if (!extra) return { tags: [], hasDemo: false };
  const tags = [];
  let hasDemo = false;
  String(extra).split('·').forEach((part) => {
    const trimmed = part.trim();
    if (trimmed.startsWith('http')) {
      hasDemo = true;
    } else if (trimmed) {
      tags.push(trimmed);
    }
  });
  return { tags, hasDemo };
}

export default function ProjectSection({ items, admin = false, onEdit, reload }) {
  const [techFilter, setTechFilter] = useState('all');
  const [demoOnly, setDemoOnly] = useState(false);
  const [search, setSearch] = useState('');

  const { allTags, demoCount } = useMemo(() => {
    const map = new Map();
    let demos = 0;
    items.forEach((p) => {
      const { tags, hasDemo } = parseProjectTags(p.extra);
      if (hasDemo) demos++;
      tags.forEach((t) => map.set(t, (map.get(t) || 0) + 1));
    });
    return {
      allTags: Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 7),
      demoCount: demos,
    };
  }, [items]);

  const filtered = useMemo(() => {
    let list = [...items];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.title?.toLowerCase().includes(q) ||
          p.body?.toLowerCase().includes(q) ||
          p.extra?.toLowerCase().includes(q)
      );
    }

    if (demoOnly) {
      list = list.filter((p) => parseProjectTags(p.extra).hasDemo);
    }

    if (techFilter !== 'all') {
      list = list.filter((p) =>
        parseProjectTags(p.extra).tags.some((t) => t.toLowerCase() === techFilter.toLowerCase())
      );
    }

    list.sort((a, b) => (b.date?.seconds || 0) - (a.date?.seconds || 0));
    return list;
  }, [items, search, techFilter, demoOnly]);

  return (
    <div className="project-section-wrap">
      <div className="section-header-banner project-banner">
        <div className="section-banner-title-box">
          <span className="section-banner-icon">⚙</span>
          <div>
            <h2 className="section-banner-heading">ENGINEERING WORKBENCH · BUILDS</h2>
            <p className="section-banner-sub">Software blueprints, creative coding experiments, tools, and shipped work.</p>
          </div>
        </div>

        <div className="section-stat-badges">
          <div className="stat-badge">
            <span className="stat-num">{items.length}</span>
            <span className="stat-lbl">SYSTEMS</span>
          </div>
          <div className="stat-badge">
            <span className="stat-num">{demoCount}</span>
            <span className="stat-lbl">LIVE DEMOS</span>
          </div>
        </div>
      </div>

      <div className="section-filter-bar">
        <div className="filter-group">
          <span className="filter-label">STACK:</span>
          <button
            type="button"
            className={`filter-btn ${techFilter === 'all' ? 'active' : ''}`}
            onClick={() => {
              playBeep();
              setTechFilter('all');
            }}
          >
            ALL ({items.length})
          </button>
          {allTags.map(([tag, cnt]) => (
            <button
              key={tag}
              type="button"
              className={`filter-btn ${techFilter.toLowerCase() === tag.toLowerCase() ? 'active' : ''}`}
              onClick={() => {
                playBeep();
                setTechFilter(tag);
              }}
            >
              {tag} ({cnt})
            </button>
          ))}
          <button
            type="button"
            className={`filter-btn ${demoOnly ? 'active' : ''}`}
            onClick={() => {
              playBeep();
              setDemoOnly(!demoOnly);
            }}
          >
            🚀 LIVE DEMOS ({demoCount})
          </button>
        </div>

        <div className="filter-group right-controls">
          <input
            type="search"
            placeholder="Search projects or tech..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="section-search-input"
          />
        </div>
      </div>

      <div className="projects-workbench-grid">
        {filtered.length === 0 ? (
          <p className="empty-state">No projects match this filter.</p>
        ) : (
          filtered.map((r, i) => (
            <ProjectBlueprint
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
