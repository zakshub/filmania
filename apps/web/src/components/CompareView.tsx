import { useEffect, useState } from 'react';
import type {
  ContentDomain,
  ContentRecord,
  DimensionDefinition,
  FilmComparisonResult,
} from '@filmania/engine';
import { Plus, Search, X } from 'lucide-react';
import { api } from '../api.js';
import { FilmFingerprint } from './FilmFingerprint.js';

const SERIES_COLORS = ['#e48e58', '#6e9fb8', '#74ba9d', '#dcb062'];

interface CompareViewProps {
  readonly domain: ContentDomain;
  readonly dimensions: readonly DimensionDefinition[];
  readonly compareIds: readonly string[];
  readonly onAddCompare: (id: string) => void;
  readonly onRemoveCompare: (id: string) => void;
  readonly onOpenDetail: (id: string) => void;
}

export function CompareView({
  domain,
  dimensions,
  compareIds,
  onAddCompare,
  onRemoveCompare,
  onOpenDetail,
}: CompareViewProps) {
  const [comparison, setComparison] = useState<FilmComparisonResult | null>(null);
  const [sortBy, setSortBy] = useState<'contrast' | 'agreement' | 'order'>('contrast');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [searchHits, setSearchHits] = useState<ContentRecord[]>([]);

  useEffect(() => {
    let cancelled = false;
    if (!query.trim()) {
      setSearchHits([]);
      return;
    }
    const t = window.setTimeout(async () => {
      try {
        const res = await api.search(query.trim(), domain, 8);
        if (!cancelled) {
          setSearchHits(res.items.filter((i) => !compareIds.includes(i.id)));
        }
      } catch {
        // ignore
      }
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [query, domain, compareIds]);

  useEffect(() => {
    let cancelled = false;
    if (compareIds.length < 2) {
      setComparison(null);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    api
      .compare([...compareIds])
      .then((res) => {
        if (!cancelled) setComparison(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to compare titles.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [compareIds]);

  const sortedRows = comparison
    ? [...comparison.dimensions].sort((a, b) => {
        if (sortBy === 'contrast') return (b.spread ?? -1) - (a.spread ?? -1);
        if (sortBy === 'agreement') return (a.spread ?? 99) - (b.spread ?? 99);
        return 0;
      })
    : [];

  return (
    <section aria-label="Visual film comparison">
      <div className="section-head" style={{ flexWrap: 'wrap', marginBottom: 24 }}>
        <div>
          <span className="eyebrow">Multidimensional Comparison</span>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', marginTop: 4 }}>
            Compare cinematic profiles
          </h1>
          <p style={{ color: 'var(--ink-secondary)', marginTop: 6 }}>
            Overlay 2 to 4 {domain}s across all twelve verified dimensions to see exact agreements, contrasts, and missing data.
          </p>
        </div>
      </div>

      {/* Add title selector */}
      <div className="editorial-panel" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          {comparison?.items.map((item, idx) => (
            <span
              key={item.id}
              className="ev-pill"
              style={{
                borderColor: SERIES_COLORS[idx % SERIES_COLORS.length],
                color: 'var(--ink-primary)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 10px',
                fontSize: '0.84rem',
              }}
            >
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: SERIES_COLORS[idx % SERIES_COLORS.length],
                }}
              />
              <button
                type="button"
                onClick={() => onOpenDetail(item.id)}
                style={{ background: 'none', border: 0, padding: 0, fontWeight: 600 }}
              >
                {item.displayTitle}
              </button>
              <button
                type="button"
                aria-label={`Remove ${item.displayTitle} from comparison`}
                onClick={() => onRemoveCompare(item.id)}
                style={{ background: 'none', border: 0, padding: 2, display: 'inline-flex' }}
              >
                <X size={14} />
              </button>
            </span>
          ))}
        </div>

        {compareIds.length < 4 && (
          <div className="search-box" style={{ maxWidth: 460 }}>
            <div style={{ position: 'relative' }}>
              <input
                type="search"
                aria-label={`Add a ${domain} to compare`}
                className="text-input"
                placeholder={`Search to add a ${domain} (${compareIds.length}/4 selected)…`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <Search
                size={16}
                style={{ position: 'absolute', right: 12, top: 15, color: 'var(--ink-muted)', pointerEvents: 'none' }}
              />
            </div>
            {searchHits.length > 0 && (
              <div className="search-dropdown">
                {searchHits.map((hit) => (
                  <button
                    key={hit.id}
                    type="button"
                    className="search-option"
                    onClick={() => {
                      onAddCompare(hit.id);
                      setQuery('');
                      setSearchHits([]);
                    }}
                  >
                    <span>
                      {hit.displayTitle} {hit.releaseYear ? `(${hit.releaseYear})` : ''}
                    </span>
                    <Plus size={15} />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {error && <div className="notice-box">{error}</div>}

      {compareIds.length < 2 ? (
        <div className="empty-state">
          <p>Select at least two {domain}s above — or click "Compare" on any discovery result or graph film.</p>
        </div>
      ) : loading ? (
        <div className="empty-state">
          <p>Computing multidimensional comparison…</p>
        </div>
      ) : comparison ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          {/* Top split: Overlaid Fingerprint + Pairwise Similarity */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
            <div className="editorial-panel" style={{ alignItems: 'center' }}>
              <span className="eyebrow" style={{ alignSelf: 'flex-start' }}>
                Overlaid 12-Dimension Signatures
              </span>
              <FilmFingerprint
                title="Comparison overlay"
                dimensions={dimensions}
                scores={{}}
                size={310}
                showLabels
                compareSeries={comparison.items.map((item, idx) => ({
                  id: item.id,
                  label: item.displayTitle,
                  scores: item.scores,
                  color: SERIES_COLORS[idx % SERIES_COLORS.length]!,
                }))}
              />
            </div>

            <div className="editorial-panel">
              <span className="eyebrow">Pairwise Profile Closeness</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {comparison.pairwise.map((p) => {
                  const a = comparison.items.find((i) => i.id === p.sourceId);
                  const b = comparison.items.find((i) => i.id === p.targetId);
                  if (!a || !b) return null;
                  return (
                    <div
                      key={`${p.sourceId}-${p.targetId}`}
                      style={{
                        padding: 12,
                        background: 'var(--surface-3)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-xs)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <strong>
                          {a.displayTitle} ↔ {b.displayTitle}
                        </strong>
                        <span className="fit-badge">{p.fitScore}% closeness</span>
                      </div>
                      <p style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', marginTop: 6 }}>
                        Closest on: <strong>{p.closestKeys.join(', ')}</strong>
                      </p>
                      <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                        Diverges most on: {p.mostDifferentKeys.join(', ')} ({p.sharedDimensions}/12 compared)
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Aligned 12-dimension contrast rails */}
          <div className="editorial-panel">
            <div className="section-head" style={{ flexWrap: 'wrap' }}>
              <div>
                <span className="eyebrow">Aligned Dimension Matrix</span>
                <h2 className="section-title">Similarities & contrasts across −4 to +4</h2>
              </div>
              <div className="domain-toggle" role="group" aria-label="Sort comparison rows">
                <button type="button" aria-pressed={sortBy === 'contrast'} onClick={() => setSortBy('contrast')}>
                  Biggest Contrasts
                </button>
                <button type="button" aria-pressed={sortBy === 'agreement'} onClick={() => setSortBy('agreement')}>
                  Closest Matches
                </button>
                <button type="button" aria-pressed={sortBy === 'order'} onClick={() => setSortBy('order')}>
                  Standard Order
                </button>
              </div>
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Dimension</th>
                    <th style={{ minWidth: 210 }}>Position (−4 ↔ +4)</th>
                    {comparison.items.map((item, idx) => (
                      <th key={item.id} style={{ color: SERIES_COLORS[idx % SERIES_COLORS.length] }}>
                        {item.displayTitle}
                      </th>
                    ))}
                    <th>Spread</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedRows.map((row) => (
                    <tr key={row.key}>
                      <td>
                        <strong>{row.label}</strong>
                        <div className="mono" style={{ fontSize: '0.68rem', color: 'var(--ink-muted)' }}>
                          {row.lowLabel} ↔ {row.highLabel}
                        </div>
                      </td>
                      <td>
                        <div className="compare-bar-rail">
                          <div className="bipolar-mid" />
                          {comparison.items.map((item, idx) => {
                            const val = row.values[item.id];
                            if (typeof val !== 'number') return null;
                            const pct = ((val + 4) / 8) * 100;
                            return (
                              <span
                                key={item.id}
                                className="compare-dot"
                                title={`${item.displayTitle}: ${val >= 0 ? '+' : ''}${val.toFixed(1)}`}
                                style={{
                                  left: `${pct}%`,
                                  background: SERIES_COLORS[idx % SERIES_COLORS.length],
                                }}
                              />
                            );
                          })}
                        </div>
                      </td>
                      {comparison.items.map((item) => {
                        const val = row.values[item.id];
                        return (
                          <td key={item.id} className="mono">
                            {typeof val === 'number' ? (
                              `${val >= 0 ? '+' : ''}${val.toFixed(2)}`
                            ) : (
                              <span style={{ color: 'var(--warning)' }}>Unknown</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="mono" style={{ color: 'var(--ink-secondary)' }}>
                        {row.spread !== null ? row.spread.toFixed(2) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
