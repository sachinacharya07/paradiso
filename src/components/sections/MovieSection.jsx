import { useState, useMemo } from 'react';
import MovieTicket from './MovieTicket';
import { playPaperTear, playBeep } from '../../utils/sound';

/**
 * Filter and Sortable Movie Section (▶)
 * Cinema banner, live stats, search, filter by stars (All, 5 Stars, 4+ Stars),
 * and sort by release year, rating, or newest.
 */
export default function MovieSection({ items, admin = false, onEdit, reload }) {
  const [starFilter, setStarFilter] = useState('all'); // 'all', '5', '4plus'
  const [sortBy, setSortBy] = useState('newest'); // 'newest', 'rating', 'year'
  const [search, setSearch] = useState('');

  // Extract numeric rating helper (out of 5)
  const getRatingValue = (r) => {
    if (!r.extra) return 0;
    const match = String(r.extra).match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+)/);
    if (match) {
      const val = parseFloat(match[1]);
      const max = parseFloat(match[2]);
      return max === 10 ? val / 2 : (val / max) * 5;
    }
    const singleMatch = String(r.extra).match(/(\d+(?:\.\d+)?)/);
    if (singleMatch) {
      const val = parseFloat(singleMatch[1]);
      return val > 5 ? val / 2 : val;
    }
    const stars = (String(r.extra).match(/★/g) || []).length;
    return stars || 0;
  };

  const getYearValue = (r) => {
    if (!r.extra) return 0;
    const match = String(r.extra).match(/\b(19\d\d|20\d\d)\b/);
    return match ? parseInt(match[1], 10) : 0;
  };

  const stats = useMemo(() => {
    let fiveStars = 0;
    let totalScore = 0;
    let ratedCount = 0;

    items.forEach((r) => {
      const val = getRatingValue(r);
      if (val > 0) {
        totalScore += val;
        ratedCount++;
        if (val >= 4.8) fiveStars++;
      }
    });

    const avg = ratedCount > 0 ? (totalScore / ratedCount).toFixed(1) : '―';
    return { total: items.length, fiveStars, avg };
  }, [items]);

  const filteredAndSorted = useMemo(() => {
    let list = [...items];

    // Search
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (r) =>
          r.title?.toLowerCase().includes(q) ||
          r.body?.toLowerCase().includes(q) ||
          r.extra?.toLowerCase().includes(q)
      );
    }

    // Filter by stars
    if (starFilter === '5') {
      list = list.filter((r) => getRatingValue(r) >= 4.8);
    } else if (starFilter === '4plus') {
      list = list.filter((r) => getRatingValue(r) >= 3.8);
    }

    // Sort
    if (sortBy === 'rating') {
      list.sort((a, b) => getRatingValue(b) - getRatingValue(a));
    } else if (sortBy === 'year') {
      list.sort((a, b) => getYearValue(b) - getYearValue(a));
    } else {
      list.sort((a, b) => (b.date?.seconds || 0) - (a.date?.seconds || 0));
    }

    return list;
  }, [items, search, starFilter, sortBy]);

  return (
    <div className="movie-section-wrap">
      {/* Cinema Banner */}
      <div className="section-header-banner movie-banner">
        <div className="section-banner-title-box">
          <span className="section-banner-icon">▶</span>
          <div>
            <h2 className="section-banner-heading">PARADISO CINEMA DIARY</h2>
            <p className="section-banner-sub">Ticket stubs, personal star ratings, and film reflections.</p>
          </div>
        </div>

        <div className="section-stat-badges">
          <div className="stat-badge">
            <span className="stat-num">{stats.total}</span>
            <span className="stat-lbl">FILMS</span>
          </div>
          <div className="stat-badge">
            <span className="stat-num">{stats.fiveStars}</span>
            <span className="stat-lbl">5-STAR</span>
          </div>
          <div className="stat-badge">
            <span className="stat-num">{stats.avg}</span>
            <span className="stat-lbl">AVG / 5</span>
          </div>
        </div>
      </div>

      {/* Filter and Sorting Toolbar */}
      <div className="section-filter-bar">
        <div className="filter-group">
          <span className="filter-label">FILTER:</span>
          <button
            type="button"
            className={`filter-btn ${starFilter === 'all' ? 'active' : ''}`}
            onClick={() => {
              playPaperTear();
              setStarFilter('all');
            }}
          >
            ALL ({items.length})
          </button>
          <button
            type="button"
            className={`filter-btn ${starFilter === '5' ? 'active' : ''}`}
            onClick={() => {
              playPaperTear();
              setStarFilter('5');
            }}
          >
            ★★★★★ (5 STARS)
          </button>
          <button
            type="button"
            className={`filter-btn ${starFilter === '4plus' ? 'active' : ''}`}
            onClick={() => {
              playPaperTear();
              setStarFilter('4plus');
            }}
          >
            ★★★★+ (4+ STARS)
          </button>
        </div>

        <div className="filter-group right-controls">
          <input
            type="search"
            placeholder="Search film or year..."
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
            <option value="newest">Latest Added</option>
            <option value="rating">Highest Rated ★</option>
            <option value="year">Release Year 📅</option>
          </select>
        </div>
      </div>

      {/* Ticket List */}
      <div className="movie-tickets-container">
        {filteredAndSorted.length === 0 ? (
          <p className="empty-state">No movie reviews match this filter.</p>
        ) : (
          filteredAndSorted.map((r, i) => (
            <MovieTicket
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
