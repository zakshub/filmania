import { useEffect, useMemo, useState } from 'react';
import type {
  AggregationStrategy,
  ContentDomain,
  ContentRecord,
  DataProvenance,
  DerivedLibraryItem,
  DimensionDefinition,
  DimensionHistogram,
  DimensionPreferenceInput,
  DiscoveryResponse,
  RecommendationItem,
  SavedContextProfile,
  TasteEventType,
} from '@filmania/engine';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Film,
  GitCompare,
  Network,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
  XCircle,
} from 'lucide-react';
import { api } from '../api.js';
import { FilmFingerprint } from './FilmFingerprint.js';

export interface DiscoverStateSnapshot {
  mode: 'preferences' | 'references';
  preferences: DimensionPreferenceInput[];
  references: ContentRecord[];
  strategy: AggregationStrategy;
  excludeDismissed: boolean;
  excludeWatched: boolean;
  contextId: string;
}

interface DiscoverViewProps {
  readonly domain: ContentDomain;
  readonly dimensions: readonly DimensionDefinition[];
  readonly histograms: readonly DimensionHistogram[];
  readonly catalogueCount: number;
  readonly provenance: DataProvenance | null;
  readonly state: DiscoverStateSnapshot;
  readonly libraryById: ReadonlyMap<string, DerivedLibraryItem>;
  readonly savedContexts: readonly SavedContextProfile[];
  readonly compareIds: readonly string[];
  readonly onUpdateState: (updater: (prev: DiscoverStateSnapshot) => DiscoverStateSnapshot) => void;
  readonly onResultsUpdated: (items: readonly RecommendationItem[], refIds: readonly string[]) => void;
  readonly onOpenDetail: (contentId: string) => void;
  readonly onOpenGraph: (contentId: string) => void;
  readonly onOpenResultsGraph: () => void;
  readonly onToggleCompare: (contentId: string) => void;
  readonly onRecordEvent: (contentId: string, eventType: TasteEventType, value?: number | null) => Promise<void>;
  readonly onSaveDiscovery: (title: string) => Promise<void>;
}

const EDITORIAL_LENSES: Record<
  ContentDomain,
  readonly { label: string; targets: Record<string, number> }[]
> = {
  film: [
    { label: 'Cerebral Sci-Fi', targets: { scifi: 3.2, intellectual: 3.0, action_and_battle: -1.5 } },
    { label: 'Atmospheric Dread', targets: { horror: 3.2, intellectual: 2.2, child_suitability: -3.2 } },
    { label: 'Scenic & Reflective', targets: { water_and_scenery_focus: 3.1, intellectual: 2.0, action_and_battle: -2.0 } },
    { label: 'Underworld Heist', targets: { criminal_intrigue: 3.4, intellectual: 1.5, romance: -1.2 } },
    { label: 'All-Ages Musical', targets: { child_suitability: 3.4, music_focus: 3.0, horror: -3.5 } },
  ],
  series: [
    { label: 'Prestige Crime', targets: { critical_acclaim: 3.4, crime_focus: 3.5, child_suitability: -3.0 } },
    { label: 'Speculative Sci-Fi', targets: { sci_fi_elements: 3.4, critical_acclaim: 2.8 } },
    { label: 'Animated Fantasy', targets: { animation_and_cgi: 3.5, fantasy_elements: 3.0 } },
  ],
};

export function DiscoverView({
  domain,
  dimensions,
  histograms,
  catalogueCount,
  provenance,
  state,
  libraryById,
  savedContexts,
  compareIds,
  onUpdateState,
  onResultsUpdated,
  onOpenDetail,
  onOpenGraph,
  onOpenResultsGraph,
  onToggleCompare,
  onRecordEvent,
  onSaveDiscovery,
}: DiscoverViewProps) {
  const [response, setResponse] = useState<(DiscoveryResponse & { provenance?: DataProvenance }) | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedWhy, setExpandedWhy] = useState<Set<string>>(new Set());

  // Mode B search state
  const [refQuery, setRefQuery] = useState('');
  const [refSearchResults, setRefSearchResults] = useState<ContentRecord[]>([]);
  const [refSearching, setRefSearching] = useState(false);

  // Save discovery UI
  const [savingOpen, setSavingOpen] = useState(false);
  const [saveTitle, setSaveTitle] = useState('');

  const histogramMap = useMemo(() => new Map(histograms.map((h) => [h.key, h])), [histograms]);
  const prefMap = useMemo(() => new Map(state.preferences.map((p) => [p.key, p])), [state.preferences]);
  const activeCount = state.preferences.filter((p) => p.enabled).length;

  // Debounced reference search for Mode B
  useEffect(() => {
    let cancelled = false;
    if (state.mode !== 'references') return;
    const timer = window.setTimeout(async () => {
      setRefSearching(true);
      try {
        const res = await api.search(refQuery.trim(), domain, 12);
        if (!cancelled) {
          const selectedSet = new Set(state.references.map((r) => r.id));
          setRefSearchResults(res.items.filter((i) => !selectedSet.has(i.id)));
        }
      } catch {
        // ignore transient search failures
      } finally {
        if (!cancelled) setRefSearching(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [refQuery, domain, state.mode, state.references]);

  // Execute live recommendations whenever discovery inputs change (debounced gently for slider responsiveness)
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      if (state.mode === 'preferences') {
        if (activeCount === 0 && !state.contextId) {
          setResponse(null);
          setError(null);
          return;
        }
        setLoading(true);
        setError(null);
        try {
          const res = await api.discoverByPreferences({
            domain,
            preferences: state.preferences,
            excludeDismissed: state.excludeDismissed,
            excludeWatched: state.excludeWatched,
            contextId: state.contextId || undefined,
            contextStrength: 0.45,
            limit: 20,
          });
          if (!cancelled) {
            setResponse(res);
            onResultsUpdated(res.results, []);
          }
        } catch (err) {
          if (!cancelled) setError(err instanceof Error ? err.message : 'Discovery failed.');
        } finally {
          if (!cancelled) setLoading(false);
        }
      } else {
        if (state.references.length === 0) {
          setResponse(null);
          setError(null);
          return;
        }
        setLoading(true);
        setError(null);
        try {
          const refIds = state.references.map((r) => r.id);
          const res = await api.discoverFromReferences({
            domain,
            referenceIds: refIds,
            strategy: state.strategy,
            excludeDismissed: state.excludeDismissed,
            excludeWatched: state.excludeWatched,
            limit: 20,
          });
          if (!cancelled) {
            setResponse(res);
            onResultsUpdated(res.results, refIds);
          }
        } catch (err) {
          if (!cancelled) setError(err instanceof Error ? err.message : 'Reference matching failed.');
        } finally {
          if (!cancelled) setLoading(false);
        }
      }
    }, 140);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    domain,
    state.mode,
    state.preferences,
    state.references,
    state.strategy,
    state.excludeDismissed,
    state.excludeWatched,
    state.contextId,
    activeCount,
    onResultsUpdated,
  ]);

  const updateDimensionPref = (key: string, patch: Partial<DimensionPreferenceInput>) => {
    onUpdateState((prev) => ({
      ...prev,
      preferences: prev.preferences.map((p) => (p.key === key ? { ...p, ...patch } : p)),
    }));
  };

  const applyEditorialLens = (targets: Record<string, number>) => {
    onUpdateState((prev) => ({
      ...prev,
      mode: 'preferences',
      preferences: prev.preferences.map((p) => {
        const val = targets[p.key];
        return val !== undefined
          ? { ...p, enabled: true, target: val, weight: 1 }
          : { ...p, enabled: false, target: 0, weight: 1 };
      }),
    }));
  };

  const resetPreferences = () => {
    onUpdateState((prev) => ({
      ...prev,
      contextId: '',
      preferences: dimensions.map((d) => ({
        key: d.key,
        enabled: d.defaultOn,
        target: 0,
        weight: 1,
      })),
    }));
  };

  const toggleWhy = (id: string) => {
    setExpandedWhy((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <section aria-label="Discover films">
      {/* Editorial Hero */}
      <header className="discover-hero">
        <div>
          <span className="eyebrow">Twelve Verified Cinematic Dimensions · Explainable Matching</span>
          <h1 className="hero-headline">
            Find your kind <em>of cinema.</em>
          </h1>
          <p className="hero-lede">
            Explore {domain === 'series' ? 'television series' : 'films'} by their underlying craft, atmosphere, and
            narrative demand — never opaque popularity feeds. Every match shows what aligns, what differs, and how the
            web connects.
          </p>

          <div className="mode-switch-bar" role="tablist" aria-label="Discovery mode">
            <button
              type="button"
              role="tab"
              aria-selected={state.mode === 'preferences'}
              className="mode-tab"
              onClick={() => onUpdateState((s) => ({ ...s, mode: 'preferences' }))}
            >
              <Compass size={17} /> Describe what you want
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={state.mode === 'references'}
              className="mode-tab"
              onClick={() => onUpdateState((s) => ({ ...s, mode: 'references' }))}
            >
              <Film size={17} /> Start from {domain === 'series' ? 'series' : 'films'} you like
            </button>
          </div>
        </div>

        <div className="hero-telemetry">
          <dl className="hero-telemetry-grid" style={{ margin: 0 }}>
            <div className="stat-block">
              <dt>Indexed {domain === 'series' ? 'Series' : 'Films'}</dt>
              <dd className="mono">{catalogueCount.toLocaleString()}</dd>
            </div>
            <div className="stat-block">
              <dt>Verified Scales</dt>
              <dd className="mono">
                {dimensions.length} <span style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}>(−4 to +4)</span>
              </dd>
            </div>
          </dl>
          <p style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
            {provenance?.estimateDisclosure ??
              'Scores sit on a −4 to +4 scale where 0.00 is the scale midpoint, not the catalogue mean.'}
          </p>
        </div>
      </header>

      {/* Main Two-Column Discovery Workbench */}
      <div className="discover-layout">
        {/* Left Column: Discovery Instrument */}
        <div className="controls-column">
          {state.mode === 'preferences' ? (
            <>
              <div className="section-head">
                <div>
                  <span className="eyebrow">Mode A · Profile Instrument</span>
                  <h2 className="section-title">Tune the experience</h2>
                </div>
                <button type="button" className="btn btn-sm btn-ghost" onClick={resetPreferences}>
                  <RotateCcw size={14} /> Reset
                </button>
              </div>

              <p style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginBottom: 14 }}>
                Enable only the qualities that matter right now. Histogram bars behind each slider show how the{' '}
                {catalogueCount.toLocaleString()} indexed titles actually distribute along −4 to +4 (zero is not the mean).
              </p>

              {/* Editorial quick starting lenses */}
              <div className="preset-strip" aria-label="Editable starting lenses">
                {EDITORIAL_LENSES[domain].map((lens) => (
                  <button
                    key={lens.label}
                    type="button"
                    className="preset-chip"
                    onClick={() => applyEditorialLens(lens.targets)}
                  >
                    {lens.label}
                  </button>
                ))}
              </div>

              {/* Optional Saved Viewing Context blend */}
              {savedContexts.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <label htmlFor="context-blend-select" className="eyebrow" style={{ display: 'block', marginBottom: 6 }}>
                    Temporary Viewing Context (does not alter enduring taste)
                  </label>
                  <select
                    id="context-blend-select"
                    className="text-input"
                    style={{ minHeight: 40, padding: '6px 10px', fontSize: '0.85rem' }}
                    value={state.contextId}
                    onChange={(e) => onUpdateState((s) => ({ ...s, contextId: e.target.value }))}
                  >
                    <option value="">No temporary context</option>
                    {savedContexts.map((ctx) => (
                      <option key={ctx.id} value={ctx.id}>
                        {ctx.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Twelve Verified Dimension Controls */}
              <div className="dimension-list">
                {dimensions.map((dim) => {
                  const pref = prefMap.get(dim.key) ?? {
                    key: dim.key,
                    enabled: dim.defaultOn,
                    target: 0,
                    weight: 1,
                  };
                  const hist = histogramMap.get(dim.key);
                  const maxBin = hist ? Math.max(1, ...hist.bins) : 1;
                  const weightVal = pref.weight ?? 1;

                  return (
                    <div
                      key={dim.key}
                      className={`dim-control ${pref.enabled ? 'is-active' : ''}`}
                      data-testid={`dim-control-${dim.key}`}
                    >
                      <div className="dim-control-top">
                        <label className="dim-toggle-label">
                          <input
                            type="checkbox"
                            checked={pref.enabled}
                            onChange={(e) => updateDimensionPref(dim.key, { enabled: e.target.checked })}
                          />
                          <span>{dim.label}</span>
                        </label>
                        <span className={`dim-value-readout ${pref.enabled ? '' : 'is-off'}`}>
                          {pref.enabled ? `${pref.target >= 0 ? '+' : ''}${pref.target.toFixed(1)}` : 'off'}
                        </span>
                      </div>
                      <p className="dim-description">{dim.description}</p>

                      <div className="slider-stage">
                        {hist && (
                          <div className="hist-bars" aria-hidden="true">
                            {hist.bins.map((cnt, idx) => (
                              <span
                                key={idx}
                                className="hist-bar"
                                style={{ height: `${Math.max(8, Math.round((cnt / maxBin) * 100))}%` }}
                              />
                            ))}
                          </div>
                        )}
                        <input
                          type="range"
                          className="dim-range"
                          aria-label={`${dim.label} target (${dim.lowLabel} to ${dim.highLabel})`}
                          min={-4}
                          max={4}
                          step={0.1}
                          value={pref.target}
                          onChange={(e) =>
                            updateDimensionPref(dim.key, {
                              enabled: true,
                              target: Number(e.target.value),
                            })
                          }
                        />
                      </div>

                      <div className="dim-poles">
                        <span>{dim.lowLabel} (−4)</span>
                        {hist?.median !== null && hist?.median !== undefined && (
                          <span>med {hist.median >= 0 ? '+' : ''}{hist.median.toFixed(1)}</span>
                        )}
                        <span>{dim.highLabel} (+4)</span>
                      </div>

                      {pref.enabled && (
                        <div className="dim-weight-row">
                          <span className="mono" style={{ fontSize: '0.68rem', color: 'var(--ink-muted)' }}>
                            Importance
                          </span>
                          <div className="weight-pills" role="group" aria-label={`${dim.label} importance`}>
                            {[
                              { label: 'Normal', w: 1 },
                              { label: 'High', w: 2 },
                              { label: 'Essential', w: 3 },
                            ].map((opt) => (
                              <button
                                key={opt.label}
                                type="button"
                                className="weight-pill"
                                aria-pressed={weightVal === opt.w}
                                onClick={() => updateDimensionPref(dim.key, { weight: opt.w })}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            className="weight-pill"
                            title="Set target to 0.0 (midpoint)"
                            onClick={() => updateDimensionPref(dim.key, { target: 0 })}
                          >
                            0.0
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            /* Mode B — Start from films you like */
            <>
              <div className="section-head">
                <div>
                  <span className="eyebrow">Mode B · Reference Constellations</span>
                  <h2 className="section-title">Start from {domain === 'series' ? 'series' : 'films'} you love</h2>
                </div>
                {state.references.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => onUpdateState((s) => ({ ...s, references: [] }))}
                  >
                    Clear all
                  </button>
                )}
              </div>

              <p style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginBottom: 14 }}>
                Pick up to 10 titles you already admire. FILMANIA analyzes their shared 12-dimension signatures and
                shows how each reference drives the recommendations.
              </p>

              <div className="search-box">
                <label htmlFor="ref-search-input" className="sr-only">
                  Search reference titles
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="ref-search-input"
                    type="search"
                    className="text-input"
                    placeholder={`Search ${domain}s by title or year…`}
                    value={refQuery}
                    onChange={(e) => setRefQuery(e.target.value)}
                  />
                  <Search
                    size={16}
                    style={{ position: 'absolute', right: 12, top: 15, color: 'var(--ink-muted)', pointerEvents: 'none' }}
                  />
                </div>

                {refSearching && (
                  <p className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: 6 }}>
                    Searching catalogue…
                  </p>
                )}

                {refSearchResults.length > 0 && (
                  <div className="search-dropdown" role="listbox" aria-label="Matching titles to add as reference">
                    {refSearchResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="search-option"
                        disabled={state.references.length >= 10}
                        onClick={() => {
                          onUpdateState((prev) => ({
                            ...prev,
                            references:
                              prev.references.length >= 10 || prev.references.some((r) => r.id === item.id)
                                ? prev.references
                                : [...prev.references, item],
                          }));
                          setRefQuery('');
                        }}
                      >
                        <div>
                          <strong>{item.displayTitle}</strong>
                          {item.releaseYear && (
                            <span className="mono" style={{ marginLeft: 8, fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                              {item.releaseYear}
                            </span>
                          )}
                        </div>
                        <Plus size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected reference chips */}
              <div className="ref-chips" aria-label="Selected reference titles">
                {state.references.length === 0 ? (
                  <div className="empty-state" style={{ padding: '24px 16px' }}>
                    <p style={{ fontSize: '0.86rem' }}>
                      No reference titles selected yet. Search above and pick 1 to 10 titles.
                    </p>
                  </div>
                ) : (
                  state.references.map((ref) => (
                    <div key={ref.id} className="ref-chip">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <FilmFingerprint
                          title={ref.displayTitle}
                          dimensions={dimensions}
                          scores={ref.scores}
                          size={40}
                        />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{ref.displayTitle}</div>
                          <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                            {ref.releaseYear ?? 'Year unrecorded'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Remove ${ref.displayTitle}`}
                        onClick={() =>
                          onUpdateState((prev) => ({
                            ...prev,
                            references: prev.references.filter((r) => r.id !== ref.id),
                          }))
                        }
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Aggregation Strategy Selector */}
              <div>
                <span className="eyebrow">Multi-reference blending strategy</span>
                <div className="strategy-group" role="group" aria-label="Reference aggregation strategy">
                  {(
                    [
                      { id: 'mean-similarity', label: 'Balanced Mean' },
                      { id: 'centroid', label: 'Shared Core' },
                      { id: 'max-similarity', label: 'Broad Union' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className="strategy-btn"
                      aria-pressed={state.strategy === opt.id}
                      onClick={() => onUpdateState((s) => ({ ...s, strategy: opt.id }))}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Shared Exclusion & Save Footer */}
          <div className="controls-footer">
            <div className="filter-checks">
              <label>
                <input
                  type="checkbox"
                  checked={state.excludeDismissed}
                  onChange={(e) => onUpdateState((s) => ({ ...s, excludeDismissed: e.target.checked }))}
                />
                Hide dismissed
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={state.excludeWatched}
                  onChange={(e) => onUpdateState((s) => ({ ...s, excludeWatched: e.target.checked }))}
                />
                Hide watched
              </label>
            </div>

            {!savingOpen ? (
              <button
                type="button"
                className="btn btn-sm"
                disabled={!response || response.results.length === 0}
                onClick={() => setSavingOpen(true)}
              >
                <Save size={14} /> Save this discovery to My Library
              </button>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!saveTitle.trim()) return;
                  await onSaveDiscovery(saveTitle.trim());
                  setSaveTitle('');
                  setSavingOpen(false);
                }}
                style={{ display: 'flex', gap: 8 }}
              >
                <input
                  type="text"
                  className="text-input"
                  style={{ minHeight: 38, fontSize: '0.86rem' }}
                  placeholder="Name this discovery…"
                  value={saveTitle}
                  onChange={(e) => setSaveTitle(e.target.value)}
                  autoFocus
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  Save
                </button>
                <button type="button" className="btn btn-sm" onClick={() => setSavingOpen(false)}>
                  Cancel
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right Column: Explainable Ranked Results */}
        <div>
          <div className="results-toolbar">
            <div>
              <span className="eyebrow">
                {state.mode === 'preferences'
                  ? `${activeCount} of ${dimensions.length} dimensions active`
                  : `${state.references.length} reference title${state.references.length === 1 ? '' : 's'} selected`}
              </span>
              <h2 className="section-title" style={{ marginTop: 2 }}>
                {loading
                  ? 'Computing matches…'
                  : response
                    ? `${response.results.length} closest matches`
                    : 'Ready to explore'}
              </h2>
            </div>

            {response && response.results.length >= 2 && (
              <button type="button" className="btn btn-primary btn-sm" onClick={onOpenResultsGraph}>
                <Network size={15} /> Explore Results in Graph
              </button>
            )}
          </div>

          {error && <div className="notice-box">{error}</div>}

          {response?.notices.map((note, idx) => (
            <div key={idx} className="notice-box">
              {note}
            </div>
          ))}

          {!loading && (!response || response.results.length === 0) ? (
            <div className="empty-state">
              <Sparkles size={24} style={{ color: 'var(--accent)' }} />
              <p>
                {state.mode === 'preferences'
                  ? 'Turn on at least one dimension on the left — or pick an editorial starting lens — to discover matching titles.'
                  : 'Select one or more titles you already enjoy to discover nearby cinematic neighbors and explanations.'}
              </p>
            </div>
          ) : (
            <ol className="result-list" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {response?.results.map((item) => {
                const lib = libraryById.get(item.content.id);
                const isExpanded = expandedWhy.has(item.content.id);
                const inCompare = compareIds.includes(item.content.id);

                return (
                  <li key={item.content.id} className="result-entry" data-testid={`result-item-${item.rank}`}>
                    <div className="result-visual">
                      <span className="rank-num">#{String(item.rank).padStart(2, '0')}</span>
                      <FilmFingerprint
                        title={item.content.displayTitle}
                        dimensions={dimensions}
                        scores={item.content.scores}
                        size={68}
                      />
                    </div>

                    <div>
                      <div className="result-header">
                        <div>
                          <button
                            type="button"
                            className="result-title-btn"
                            onClick={() => onOpenDetail(item.content.id)}
                          >
                            {item.content.displayTitle}
                          </button>
                          {item.content.releaseYear && (
                            <span className="result-year">{item.content.releaseYear}</span>
                          )}
                        </div>

                        <div className="fit-cluster">
                          <span className="fit-badge" title="Profile closeness index (0–100)">
                            {item.fitScore}% closeness
                          </span>
                          <span
                            className={`conf-badge conf-${item.explanation.confidence}`}
                            title={item.explanation.confidenceReason}
                          >
                            {item.explanation.confidence} conf.
                          </span>
                        </div>
                      </div>

                      <p className="explanation-summary">{item.explanation.summary}</p>

                      {/* Matched, differing & missing evidence pills */}
                      <div className="evidence-pills">
                        {item.explanation.matchedDimensions.slice(0, 3).map((m) => (
                          <span key={`m-${m.key}`} className="ev-pill match">
                            ✓ {m.label}: {m.candidateValue >= 0 ? '+' : ''}
                            {m.candidateValue.toFixed(1)}
                          </span>
                        ))}
                        {item.explanation.differingDimensions.slice(0, 2).map((d) => (
                          <span key={`d-${d.key}`} className="ev-pill diff">
                            ≠ {d.label}: {d.delta >= 0 ? '+' : ''}
                            {d.delta.toFixed(1)}
                          </span>
                        ))}
                        {item.explanation.missingDimensions.length > 0 && (
                          <span className="ev-pill missing">
                            ? {item.explanation.missingDimensions.length} unrated
                          </span>
                        )}
                      </div>

                      {/* Expandable full transparent explanation */}
                      {isExpanded && (
                        <div className="explanation-drawer">
                          <div>
                            <strong className="eyebrow">Influencing preferences</strong>
                            <p style={{ marginTop: 4, color: 'var(--ink-secondary)' }}>
                              {item.explanation.influencingPreferences.join(' · ')}
                            </p>
                          </div>
                          {item.explanation.referenceContributions.length > 0 && (
                            <div>
                              <strong className="eyebrow">Reference film contributions</strong>
                              <ul style={{ margin: '4px 0 0', paddingLeft: 18, color: 'var(--ink-secondary)' }}>
                                {item.explanation.referenceContributions.map((rc) => (
                                  <li key={rc.referenceId}>
                                    <strong>{rc.referenceTitle}</strong>: {Math.round(rc.similarity * 100)}% closeness (
                                    {rc.strongestSharedKeys.join(', ')})
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          <div>
                            <strong className="eyebrow">Evidence & confidence</strong>
                            <p style={{ marginTop: 4, color: 'var(--ink-secondary)' }}>
                              {item.explanation.confidenceReason} Coverage: {item.explanation.coverage.compared}/
                              {item.explanation.coverage.requested} dimensions.
                            </p>
                            <p style={{ marginTop: 4, color: 'var(--ink-muted)', fontSize: '0.75rem' }}>
                              {item.explanation.provenanceNote}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Action bar */}
                      <div className="result-actions">
                        <button
                          type="button"
                          className="action-chip"
                          aria-expanded={isExpanded}
                          onClick={() => toggleWhy(item.content.id)}
                        >
                          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          Why it matches
                        </button>
                        <button
                          type="button"
                          className="action-chip"
                          onClick={() => onOpenGraph(item.content.id)}
                        >
                          <Network size={14} /> Graph
                        </button>
                        <button
                          type="button"
                          className={`action-chip ${inCompare ? 'is-on' : ''}`}
                          onClick={() => onToggleCompare(item.content.id)}
                        >
                          <GitCompare size={14} /> {inCompare ? 'Comparing' : 'Compare'}
                        </button>
                        <button
                          type="button"
                          className={`action-chip ${lib?.inWatchlist ? 'is-on' : ''}`}
                          onClick={() =>
                            onRecordEvent(
                              item.content.id,
                              lib?.inWatchlist ? 'watchlist_remove' : 'watchlist_add',
                            )
                          }
                        >
                          <Bookmark size={14} /> {lib?.inWatchlist ? 'Saved' : 'Watchlist'}
                        </button>
                        <button
                          type="button"
                          className={`action-chip ${lib?.watched ? 'is-match' : ''}`}
                          onClick={() =>
                            onRecordEvent(item.content.id, lib?.watched ? 'unwatched' : 'watched')
                          }
                        >
                          <CheckCircle2 size={14} /> {lib?.watched ? 'Watched' : 'Watched?'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Like ${item.content.displayTitle}`}
                          className={`action-chip ${lib?.reaction === 'liked' ? 'is-match' : ''}`}
                          onClick={() =>
                            onRecordEvent(
                              item.content.id,
                              lib?.reaction === 'liked' ? 'reaction_clear' : 'liked',
                            )
                          }
                        >
                          <ThumbsUp size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Dislike ${item.content.displayTitle}`}
                          className={`action-chip ${lib?.reaction === 'disliked' ? 'is-on' : ''}`}
                          onClick={() =>
                            onRecordEvent(
                              item.content.id,
                              lib?.reaction === 'disliked' ? 'reaction_clear' : 'disliked',
                            )
                          }
                        >
                          <ThumbsDown size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Dismiss ${item.content.displayTitle}`}
                          className="action-chip"
                          onClick={() => onRecordEvent(item.content.id, 'dismissed')}
                        >
                          <XCircle size={14} />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
