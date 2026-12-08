import { useEffect, useState } from 'react';
import type {
  ContentDomain,
  ContentRecord,
  DimensionDefinition,
  GraphNeighborhood,
} from '@filmania/engine';
import { Crosshair, Eye, GitCompare, Search, Sparkles } from 'lucide-react';
import { api } from '../api.js';
import { FilmFingerprint } from './FilmFingerprint.js';
import { PhysicsGraph } from './PhysicsGraph.js';

interface ExploreViewProps {
  readonly domain: ContentDomain;
  readonly dimensions: readonly DimensionDefinition[];
  readonly focalId: string | null;
  readonly resultConstellationIds: readonly string[];
  readonly referenceIds: readonly string[];
  readonly reducedMotion: boolean;
  readonly theme: 'projection' | 'programme';
  readonly compareIds: readonly string[];
  readonly onChangeFocal: (id: string) => void;
  readonly onOpenDetail: (id: string) => void;
  readonly onToggleCompare: (id: string) => void;
  readonly onToggleReducedMotion: () => void;
}

export function ExploreView({
  domain,
  dimensions,
  focalId,
  resultConstellationIds,
  referenceIds,
  reducedMotion,
  theme,
  compareIds,
  onChangeFocal,
  onOpenDetail,
  onToggleCompare,
  onToggleReducedMotion,
}: ExploreViewProps) {
  const [graphMode, setGraphMode] = useState<'focal' | 'results'>('focal');
  const [neighborLimit, setNeighborLimit] = useState(14);
  const [minCross, setMinCross] = useState(0.78);
  const [graph, setGraph] = useState<GraphNeighborhood | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Quick search to jump directly to any film in the graph
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<ContentRecord[]>([]);

  useEffect(() => {
    let cancelled = false;
    if (!searchTerm.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await api.search(searchTerm.trim(), domain, 8);
        if (!cancelled) setSearchResults(res.items);
      } catch {
        // ignore transient search errors
      }
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchTerm, domain]);

  useEffect(() => {
    let cancelled = false;

    async function loadGraph() {
      setLoading(true);
      setError(null);
      try {
        if (graphMode === 'results' && resultConstellationIds.length >= 2) {
          const g = await api.graphFromResults([...resultConstellationIds], [...referenceIds]);
          if (!cancelled) {
            setGraph(g);
            setSelectedNodeId(g.focalId);
          }
          return;
        }

        let targetId = focalId;
        if (!targetId) {
          const initial = await api.search('', domain, 1);
          targetId = initial.items[0]?.id ?? null;
          if (targetId && !cancelled) onChangeFocal(targetId);
        }
        if (!targetId) {
          if (!cancelled) {
            setGraph(null);
            setError('No titles available in this catalogue.');
          }
          return;
        }

        const g = await api.graphNeighborhood(targetId, neighborLimit, minCross);
        if (!cancelled) {
          setGraph(g);
          setSelectedNodeId(g.focalId);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load relationship graph.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadGraph();
    return () => {
      cancelled = true;
    };
  }, [domain, focalId, graphMode, neighborLimit, minCross, resultConstellationIds, referenceIds, onChangeFocal]);

  const selectedNode = graph?.nodes.find((n) => n.id === selectedNodeId) ?? graph?.nodes[0] ?? null;
  const connectedEdges =
    graph && selectedNode
      ? graph.edges
          .filter((e) => e.source === selectedNode.id || e.target === selectedNode.id)
          .sort((a, b) => b.similarity - a.similarity)
      : [];

  return (
    <section className="explore-shell" aria-label="Explore cinematic relationship graph">
      <div>
        {loading && !graph ? (
          <div className="empty-state" style={{ margin: 32 }}>
            <p>Computing relationship neighborhood…</p>
          </div>
        ) : error ? (
          <div className="empty-state" style={{ margin: 32 }}>
            <p>{error}</p>
          </div>
        ) : graph ? (
          <PhysicsGraph
            graph={graph}
            dimensions={dimensions}
            selectedNodeId={selectedNodeId}
            reducedMotion={reducedMotion}
            theme={theme}
            onSelectNode={(id) => setSelectedNodeId(id)}
            onRecenterNode={(id) => {
              setGraphMode('focal');
              onChangeFocal(id);
            }}
            onToggleReducedMotion={onToggleReducedMotion}
          />
        ) : null}
      </div>

      {/* Contextual Film & Relationship Inspector */}
      <aside className="graph-inspector" aria-label="Selected film context">
        <div>
          <span className="eyebrow">Explore Neighborhood</span>
          <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${graphMode === 'focal' ? 'btn-primary' : ''}`}
              onClick={() => setGraphMode('focal')}
            >
              Single Film Web
            </button>
            <button
              type="button"
              className={`btn btn-sm ${graphMode === 'results' ? 'btn-primary' : ''}`}
              disabled={resultConstellationIds.length < 2}
              onClick={() => setGraphMode('results')}
              title={
                resultConstellationIds.length < 2
                  ? 'Run a discovery search first to inspect your result constellation'
                  : 'View how your latest discovery results connect'
              }
            >
              <Sparkles size={13} /> Results Web ({resultConstellationIds.length})
            </button>
          </div>
        </div>

        {/* Search to recenter graph */}
        <div className="search-box">
          <label htmlFor="graph-search-input" className="eyebrow" style={{ display: 'block', marginBottom: 6 }}>
            Jump to any {domain}
          </label>
          <div style={{ position: 'relative' }}>
            <input
              id="graph-search-input"
              className="text-input"
              type="search"
              placeholder={`Search ${domain}s to center graph…`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Search
              size={16}
              style={{ position: 'absolute', right: 12, top: 15, color: 'var(--ink-muted)', pointerEvents: 'none' }}
            />
          </div>
          {searchResults.length > 0 && (
            <div className="search-dropdown" role="listbox" aria-label="Graph jump results">
              {searchResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="search-option"
                  onClick={() => {
                    setGraphMode('focal');
                    onChangeFocal(item.id);
                    setSearchTerm('');
                    setSearchResults([]);
                  }}
                >
                  <span>{item.displayTitle}</span>
                  <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                    {item.releaseYear ?? ''}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Bounded graph density controls */}
        {graphMode === 'focal' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label style={{ fontSize: '0.76rem' }}>
              <span className="mono" style={{ display: 'block', color: 'var(--ink-muted)' }}>
                Neighbors: {neighborLimit}
              </span>
              <input
                type="range"
                min={6}
                max={24}
                step={2}
                value={neighborLimit}
                onChange={(e) => setNeighborLimit(Number(e.target.value))}
                style={{ width: '100%' }}
              />
            </label>
            <label style={{ fontSize: '0.76rem' }}>
              <span className="mono" style={{ display: 'block', color: 'var(--ink-muted)' }}>
                Cross-links ≥ {Math.round(minCross * 100)}%
              </span>
              <input
                type="range"
                min={0.68}
                max={0.92}
                step={0.02}
                value={minCross}
                onChange={(e) => setMinCross(Number(e.target.value))}
                style={{ width: '100%' }}
              />
            </label>
          </div>
        )}

        {/* Selected Node Details */}
        {selectedNode && (
          <div
            style={{
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              <FilmFingerprint
                title={selectedNode.content.displayTitle}
                dimensions={dimensions}
                scores={selectedNode.content.scores}
                size={76}
              />
              <div>
                <span className="eyebrow">
                  {selectedNode.role === 'focal' ? 'Center Film' : `Connected · ${Math.round(selectedNode.similarityToFocus * 100)}% Closeness`}
                </span>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', marginTop: 2 }}>
                  {selectedNode.content.displayTitle}
                </h2>
                {selectedNode.content.releaseYear && (
                  <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                    {selectedNode.content.releaseYear}
                  </span>
                )}
              </div>
            </div>

            <div className="evidence-pills" style={{ marginTop: 0 }}>
              {selectedNode.dominantDimensions.map((d) => (
                <span key={d.key} className="ev-pill">
                  {d.label}: {d.value >= 0 ? '+' : ''}
                  {d.value.toFixed(1)} ({d.poleLabel})
                </span>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {selectedNode.id !== graph?.focalId && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setGraphMode('focal');
                    onChangeFocal(selectedNode.id);
                  }}
                >
                  <Crosshair size={14} /> Center Graph Here
                </button>
              )}
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onOpenDetail(selectedNode.id)}
              >
                <Eye size={14} /> Full Profile
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onToggleCompare(selectedNode.id)}
              >
                <GitCompare size={14} />{' '}
                {compareIds.includes(selectedNode.id) ? 'In Compare' : 'Compare'}
              </button>
            </div>

            {/* Explained edges from selected node */}
            <div>
              <h3 className="eyebrow" style={{ marginBottom: 8 }}>
                Strongest Explained Links ({connectedEdges.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {connectedEdges.slice(0, 6).map((edge) => {
                  const otherId = edge.source === selectedNode.id ? edge.target : edge.source;
                  const otherNode = graph?.nodes.find((n) => n.id === otherId);
                  if (!otherNode) return null;
                  return (
                    <button
                      key={edge.id}
                      type="button"
                      onClick={() => setSelectedNodeId(otherNode.id)}
                      style={{
                        textAlign: 'left',
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-xs)',
                        padding: '10px 12px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <strong style={{ fontSize: '0.88rem' }}>{otherNode.content.displayTitle}</strong>
                        <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--accent)' }}>
                          {Math.round(edge.similarity * 100)}%
                        </span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)', marginTop: 3 }}>
                        Shares {edge.sharedDimensions.slice(0, 2).map((d) => d.label.toLowerCase()).join(' & ')}
                        {edge.divergingDimension
                          ? ` · differs on ${edge.divergingDimension.label.toLowerCase()}`
                          : ''}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </aside>
    </section>
  );
}
