import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AggregationStrategy,
  ContentDomain,
  DataProvenance,
  DerivedLibraryItem,
  DimensionDefinition,
  DimensionHistogram,
  RecommendationItem,
  TasteEventType,
} from '@filmania/engine';
import {
  Activity,
  Bookmark,
  Compass,
  GitCompare,
  Moon,
  Network,
  Sun,
} from 'lucide-react';
import {
  api,
  type LibraryResponse,
  type SavedDiscoveryDto,
  type TasteResponse,
} from './api.js';
import { CompareView } from './components/CompareView.js';
import { DiscoverView, type DiscoverStateSnapshot } from './components/DiscoverView.js';
import { ExploreView } from './components/ExploreView.js';
import { FilmDetailDrawer } from './components/FilmDetailDrawer.js';
import { LibraryView } from './components/LibraryView.js';
import { TasteProfileView } from './components/TasteProfileView.js';

type ActiveRoute = 'discover' | 'explore' | 'compare' | 'library' | 'taste';

const VALID_ROUTES: readonly ActiveRoute[] = ['discover', 'explore', 'compare', 'library', 'taste'];
const VALID_STRATEGIES: readonly AggregationStrategy[] = ['mean-similarity', 'centroid', 'max-similarity'];

interface ParsedUrlState {
  route: ActiveRoute;
  domain: ContentDomain;
  mode: 'preferences' | 'references';
  strategy: AggregationStrategy;
  focalId: string | null;
  compareIds: string[];
  dims: Record<string, { target: number; weight: number }> | null;
  refIds: string[];
}

function parseUrlState(): ParsedUrlState {
  if (typeof window === 'undefined') {
    return {
      route: 'discover',
      domain: 'film',
      mode: 'preferences',
      strategy: 'mean-similarity',
      focalId: null,
      compareIds: [],
      dims: null,
      refIds: [],
    };
  }
  const params = new URLSearchParams(window.location.search);
  const rawView = params.get('view');
  const route: ActiveRoute = VALID_ROUTES.includes(rawView as ActiveRoute)
    ? (rawView as ActiveRoute)
    : 'discover';
  const domain: ContentDomain = params.get('domain') === 'series' ? 'series' : 'film';
  const mode: 'preferences' | 'references' = params.get('mode') === 'references' ? 'references' : 'preferences';
  const rawStrategy = params.get('strategy');
  const strategy: AggregationStrategy = VALID_STRATEGIES.includes(rawStrategy as AggregationStrategy)
    ? (rawStrategy as AggregationStrategy)
    : 'mean-similarity';
  const focalId = params.get('focal')?.trim() || null;
  const compareIds = (params.get('compare') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);
  const refIds = (params.get('refs') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10);

  let dims: Record<string, { target: number; weight: number }> | null = null;
  const rawDims = params.get('dims');
  if (rawDims) {
    const parsed: Record<string, { target: number; weight: number }> = {};
    for (const token of rawDims.split(',')) {
      const [key, tStr, wStr] = token.split(':');
      if (!key) continue;
      const target = Number(tStr);
      const weight = wStr !== undefined ? Number(wStr) : 1;
      if (Number.isFinite(target) && target >= -4 && target <= 4) {
        parsed[key] = {
          target: Math.round(target * 10) / 10,
          weight: Number.isFinite(weight) && weight > 0 && weight <= 3 ? Math.round(weight * 10) / 10 : 1,
        };
      }
    }
    if (Object.keys(parsed).length > 0) dims = parsed;
  }

  return { route, domain, mode, strategy, focalId, compareIds, dims, refIds };
}

export function App() {
  const initialUrlRef = useRef<ParsedUrlState | null>(null);
  if (initialUrlRef.current === null) {
    initialUrlRef.current = parseUrlState();
  }
  const initialUrl = initialUrlRef.current;
  const urlHydratedRef = useRef(false);

  const [route, setRoute] = useState<ActiveRoute>(initialUrl.route);
  const [domain, setDomain] = useState<ContentDomain>(initialUrl.domain);
  const [theme, setTheme] = useState<'projection' | 'programme'>('projection');
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );

  // Dimensions & catalogue metadata
  const [dimensions, setDimensions] = useState<DimensionDefinition[]>([]);
  const [histograms, setHistograms] = useState<DimensionHistogram[]>([]);
  const [catalogueCount, setCatalogueCount] = useState(0);
  const [provenance, setProvenance] = useState<DataProvenance | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);

  // Persistent Discovery state (survives navigation between Discover, Graph, Library, Compare)
  const [discoverState, setDiscoverState] = useState<DiscoverStateSnapshot>({
    mode: initialUrl.mode,
    preferences: [],
    references: [],
    strategy: initialUrl.strategy,
    excludeDismissed: true,
    excludeWatched: false,
    contextId: '',
  });

  // Graph & Comparison state
  const [graphFocalId, setGraphFocalId] = useState<string | null>(initialUrl.focalId);
  const [resultConstellationIds, setResultConstellationIds] = useState<string[]>([]);
  const [lastRefIds, setLastRefIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>(initialUrl.compareIds);
  const [detailContentId, setDetailContentId] = useState<string | null>(null);

  // Personal library & taste state
  const [library, setLibrary] = useState<LibraryResponse | null>(null);
  const [taste, setTaste] = useState<TasteResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; undoEventId?: string } | null>(null);

  // Apply companion theme attribute to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const showToast = useCallback((message: string, undoEventId?: string) => {
    setToast({ message, undoEventId });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const refreshPersonalState = useCallback(async (targetDomain: ContentDomain) => {
    try {
      const [libRes, tasteRes] = await Promise.all([api.getLibrary(), api.getTaste(targetDomain)]);
      setLibrary(libRes);
      setTaste(tasteRes);
    } catch {
      // keep UI functional even if personal state fails temporarily
    }
  }, []);

  // Load verified dimensions + histograms whenever domain switches
  useEffect(() => {
    let cancelled = false;
    setBootError(null);
    const shouldHydrateFromUrl = !urlHydratedRef.current;

    api
      .dimensions(domain)
      .then(async (res) => {
        if (cancelled) return;
        setDimensions(res.dimensions);
        setHistograms(res.histograms);
        setCatalogueCount(res.catalogueCount);
        setProvenance(res.provenance);

        if (shouldHydrateFromUrl) {
          urlHydratedRef.current = true;
          const urlDims = initialUrl.dims;
          const hydratedRefs =
            initialUrl.refIds.length > 0
              ? (
                  await Promise.all(
                    initialUrl.refIds.map((id) =>
                      api
                        .contentDetail(id)
                        .then((d) => d.content)
                        .catch(() => null),
                    ),
                  )
                ).filter((x): x is NonNullable<typeof x> => Boolean(x))
              : [];

          if (cancelled) return;
          setDiscoverState({
            mode: initialUrl.mode,
            preferences: res.dimensions.map((d) => {
              if (urlDims) {
                const match = urlDims[d.key];
                return match
                  ? { key: d.key, enabled: true, target: match.target, weight: match.weight }
                  : { key: d.key, enabled: false, target: 0, weight: 1 };
              }
              return {
                key: d.key,
                enabled: d.defaultOn,
                target: d.key === 'intellectual' ? 1.8 : 0,
                weight: 1,
              };
            }),
            references: hydratedRefs,
            strategy: initialUrl.strategy,
            excludeDismissed: true,
            excludeWatched: false,
            contextId: '',
          });
        } else {
          setDiscoverState({
            mode: 'preferences',
            preferences: res.dimensions.map((d) => ({
              key: d.key,
              enabled: d.defaultOn,
              target: d.key === 'intellectual' ? 1.8 : 0,
              weight: 1,
            })),
            references: [],
            strategy: 'mean-similarity',
            excludeDismissed: true,
            excludeWatched: false,
            contextId: '',
          });
          setGraphFocalId(null);
          setCompareIds([]);
          setResultConstellationIds([]);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setBootError(err instanceof Error ? err.message : 'Unable to reach FILMANIA API.');
        }
      });

    refreshPersonalState(domain);
    return () => {
      cancelled = true;
    };
  }, [domain, initialUrl, refreshPersonalState]);

  // Synchronize shareable/reload-resilient state to URL query parameters
  useEffect(() => {
    if (typeof window === 'undefined' || !urlHydratedRef.current) return;
    const params = new URLSearchParams();
    if (route !== 'discover') params.set('view', route);
    if (domain !== 'film') params.set('domain', domain);
    if (discoverState.mode !== 'preferences') params.set('mode', discoverState.mode);
    if (discoverState.mode === 'preferences') {
      const activeDims = discoverState.preferences
        .filter((p) => p.enabled)
        .map((p) => `${p.key}:${Math.round(p.target * 10) / 10}${p.weight && p.weight !== 1 ? `:${p.weight}` : ''}`);
      if (activeDims.length > 0) params.set('dims', activeDims.join(','));
    } else if (discoverState.references.length > 0) {
      params.set('refs', discoverState.references.map((r) => r.id).join(','));
      if (discoverState.strategy !== 'mean-similarity') params.set('strategy', discoverState.strategy);
    }
    if (graphFocalId) params.set('focal', graphFocalId);
    if (compareIds.length > 0) params.set('compare', compareIds.join(','));

    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [route, domain, discoverState, graphFocalId, compareIds]);

  const libraryById = useMemo(() => {
    const map = new Map<string, DerivedLibraryItem>();
    for (const item of library?.items ?? []) {
      map.set(item.contentId, item);
    }
    return map;
  }, [library]);

  const handleRecordEvent = useCallback(
    async (contentId: string, eventType: TasteEventType, value: number | null = null) => {
      const res = await api.recordEvent({ contentId, eventType, value });
      await refreshPersonalState(domain);
      const labelMap: Record<TasteEventType, string> = {
        watchlist_add: 'Added to Watchlist',
        watchlist_remove: 'Removed from Watchlist',
        watched: 'Marked as Watched',
        unwatched: 'Removed Watched status',
        rated: `Rated ${value}/5`,
        liked: 'Recorded Like signal',
        disliked: 'Recorded Dislike signal',
        reaction_clear: 'Cleared reaction',
        dismissed: 'Dismissed recommendation',
        undismissed: 'Restored recommendation',
      };
      showToast(labelMap[eventType], res.event.id);
    },
    [domain, refreshPersonalState, showToast],
  );

  const handleUndoEvent = async (eventId: string) => {
    await api.deleteEvent(eventId);
    await refreshPersonalState(domain);
    setToast(null);
  };

  const handleToggleCompare = useCallback(
    (id: string) => {
      setCompareIds((prev) => {
        if (prev.includes(id)) return prev.filter((x) => x !== id);
        if (prev.length >= 4) {
          showToast('Comparison holds up to 4 titles. Remove one first.');
          return prev;
        }
        return [...prev, id];
      });
    },
    [showToast],
  );

  const handleResultsUpdated = useCallback(
    (items: readonly RecommendationItem[], refIds: readonly string[]) => {
      setResultConstellationIds(items.slice(0, 18).map((i) => i.content.id));
      setLastRefIds([...refIds]);
      if (!graphFocalId && items[0]) {
        setGraphFocalId(items[0].content.id);
      }
    },
    [graphFocalId],
  );

  const handleSaveDiscovery = async (title: string) => {
    await api.saveDiscovery({
      title,
      mode: discoverState.mode,
      domain,
      payload:
        discoverState.mode === 'preferences'
          ? { preferences: discoverState.preferences }
          : {
              referenceIds: discoverState.references.map((r) => r.id),
              strategy: discoverState.strategy,
            },
    });
    await refreshPersonalState(domain);
    showToast(`Saved discovery "${title}"`);
  };

  const handleRestoreDiscovery = async (saved: SavedDiscoveryDto) => {
    if (saved.domain !== domain) {
      setDomain(saved.domain);
    }
    if (saved.mode === 'preferences' && Array.isArray(saved.payload['preferences'])) {
      setDiscoverState((prev) => ({
        ...prev,
        mode: 'preferences',
        preferences: saved.payload['preferences'] as DiscoverStateSnapshot['preferences'],
      }));
    } else if (saved.mode === 'references' && Array.isArray(saved.payload['referenceIds'])) {
      const ids = saved.payload['referenceIds'] as string[];
      const details = await Promise.all(
        ids.map((id) => api.contentDetail(id).then((d) => d.content).catch(() => null)),
      );
      setDiscoverState((prev) => ({
        ...prev,
        mode: 'references',
        references: details.filter((x): x is NonNullable<typeof x> => Boolean(x)),
        strategy: (saved.payload['strategy'] as DiscoverStateSnapshot['strategy']) ?? 'mean-similarity',
      }));
    }
    setRoute('discover');
    showToast(`Restored "${saved.title}"`);
  };

  const handleExportData = async () => {
    const data = await api.exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `filmania-personal-archive-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported your personal archive as JSON');
  };

  const libraryCount = library?.items.filter((i) => i.inWatchlist || i.watched).length ?? 0;

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      {/* Editorial Global Navigation */}
      <header className="site-header">
        <div className="header-inner">
          <button type="button" className="brand-lockup" onClick={() => setRoute('discover')}>
            <span className="brand-wordmark">FILMANIA</span>
            <span className="brand-tagline">Cinematic Discovery Engine</span>
          </button>

          <nav className="primary-nav" aria-label="Primary navigation">
            <button
              type="button"
              className="nav-btn"
              aria-current={route === 'discover' ? 'page' : undefined}
              onClick={() => setRoute('discover')}
            >
              Discover
            </button>
            <button
              type="button"
              className="nav-btn"
              aria-current={route === 'explore' ? 'page' : undefined}
              onClick={() => setRoute('explore')}
            >
              Explore Graph
            </button>
            <button
              type="button"
              className="nav-btn"
              aria-current={route === 'compare' ? 'page' : undefined}
              onClick={() => setRoute('compare')}
            >
              Compare
              {compareIds.length > 0 && <span className="nav-count">{compareIds.length}</span>}
            </button>
            <button
              type="button"
              className="nav-btn"
              aria-current={route === 'library' ? 'page' : undefined}
              onClick={() => setRoute('library')}
            >
              My Library
              {libraryCount > 0 && <span className="nav-count">{libraryCount}</span>}
            </button>
            <button
              type="button"
              className="nav-btn"
              aria-current={route === 'taste' ? 'page' : undefined}
              onClick={() => setRoute('taste')}
            >
              Taste Profile
            </button>
          </nav>

          <div className="header-tools">
            <div className="domain-toggle" role="group" aria-label="Content format">
              <button
                type="button"
                aria-pressed={domain === 'film'}
                onClick={() => setDomain('film')}
              >
                Films
              </button>
              <button
                type="button"
                aria-pressed={domain === 'series'}
                onClick={() => setDomain('series')}
              >
                Series
              </button>
            </div>

            <button
              type="button"
              className="icon-btn"
              aria-label={`Switch to ${theme === 'projection' ? 'Archival Programme light' : 'Projection Room dark'} theme`}
              title={`Theme: ${theme === 'projection' ? 'Projection Room (Dark)' : 'Archival Programme (Light)'}`}
              onClick={() => setTheme((t) => (t === 'projection' ? 'programme' : 'projection'))}
            >
              {theme === 'projection' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
      </header>

      {/* Transparent Data Provenance Banner */}
      {provenance && (
        <div className={`provenance-strip ${provenance.synthetic ? 'is-synthetic' : ''}`} role="note">
          <div className="provenance-inner">
            <span>
              {provenance.synthetic
                ? 'SYNTHETIC FIXTURE MODE — Displaying clearly marked test titles for offline development & CI, not real films.'
                : `${provenance.provider} (${catalogueCount.toLocaleString()} ${domain}s · ${provenance.datasetVersion}) — Model-generated dimension estimates, not reviews.`}
            </span>
            <span className="provenance-pill">
              {provenance.synthetic ? 'Test Fixtures' : 'Verified Dimensions'}
            </span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main id="main-content" className={`main-shell ${route === 'explore' ? 'full-bleed' : ''}`}>
        {bootError ? (
          <div className="empty-state" style={{ margin: 32 }}>
            <h2>Unable to reach FILMANIA API</h2>
            <p>{bootError}</p>
          </div>
        ) : route === 'discover' ? (
          <DiscoverView
            domain={domain}
            dimensions={dimensions}
            histograms={histograms}
            catalogueCount={catalogueCount}
            provenance={provenance}
            state={discoverState}
            libraryById={libraryById}
            savedContexts={taste?.contexts ?? []}
            compareIds={compareIds}
            onUpdateState={setDiscoverState}
            onResultsUpdated={handleResultsUpdated}
            onOpenDetail={(id) => setDetailContentId(id)}
            onOpenGraph={(id) => {
              setGraphFocalId(id);
              setRoute('explore');
            }}
            onOpenResultsGraph={() => setRoute('explore')}
            onToggleCompare={handleToggleCompare}
            onRecordEvent={handleRecordEvent}
            onSaveDiscovery={handleSaveDiscovery}
          />
        ) : route === 'explore' ? (
          <ExploreView
            domain={domain}
            dimensions={dimensions}
            focalId={graphFocalId}
            resultConstellationIds={resultConstellationIds}
            referenceIds={lastRefIds}
            reducedMotion={reducedMotion}
            theme={theme}
            compareIds={compareIds}
            onChangeFocal={(id) => setGraphFocalId(id)}
            onOpenDetail={(id) => setDetailContentId(id)}
            onToggleCompare={handleToggleCompare}
            onToggleReducedMotion={() => setReducedMotion((v) => !v)}
          />
        ) : route === 'compare' ? (
          <CompareView
            domain={domain}
            dimensions={dimensions}
            compareIds={compareIds}
            onAddCompare={(id) => handleToggleCompare(id)}
            onRemoveCompare={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
            onOpenDetail={(id) => setDetailContentId(id)}
          />
        ) : route === 'library' ? (
          <LibraryView
            library={library}
            dimensions={dimensions}
            onRecordEvent={handleRecordEvent}
            onCreateCollection={async (name, desc) => {
              await api.createCollection(name, desc);
              await refreshPersonalState(domain);
              showToast(`Created collection "${name}"`);
            }}
            onRenameCollection={async (id, name, desc) => {
              await api.renameCollection(id, name, desc);
              await refreshPersonalState(domain);
              showToast(`Renamed collection to "${name}"`);
            }}
            onDeleteCollection={async (id) => {
              await api.deleteCollection(id);
              await refreshPersonalState(domain);
              showToast('Deleted collection');
            }}
            onRemoveFromCollection={async (colId, contentId) => {
              await api.removeCollectionItem(colId, contentId);
              await refreshPersonalState(domain);
            }}
            onRestoreDiscovery={handleRestoreDiscovery}
            onDeleteDiscovery={async (id) => {
              await api.deleteDiscovery(id);
              await refreshPersonalState(domain);
              showToast('Deleted saved discovery');
            }}
            onOpenDetail={(id) => setDetailContentId(id)}
            onOpenGraph={(id) => {
              setGraphFocalId(id);
              setRoute('explore');
            }}
          />
        ) : (
          <TasteProfileView
            domain={domain}
            dimensions={dimensions}
            taste={taste}
            onApplyTasteToDiscover={(targets) => {
              setDiscoverState((prev) => ({
                ...prev,
                mode: 'preferences',
                preferences: dimensions.map((d) => {
                  const t = targets[d.key];
                  return t !== undefined
                    ? { key: d.key, enabled: true, target: t, weight: 1 }
                    : { key: d.key, enabled: false, target: 0, weight: 1 };
                }),
              }));
              setRoute('discover');
              showToast('Loaded enduring taste into Discover');
            }}
            onCreateContext={async (name, description, targets) => {
              await api.createContext({ name, description, targets });
              await refreshPersonalState(domain);
              showToast(`Saved viewing context "${name}"`);
            }}
            onDeleteContext={async (id) => {
              await api.deleteContext(id);
              await refreshPersonalState(domain);
              showToast('Removed viewing context');
            }}
            onDeleteEvent={async (eventId) => {
              await api.deleteEvent(eventId);
              await refreshPersonalState(domain);
              showToast('Removed signal from taste history');
            }}
            onExportData={handleExportData}
            onDeleteAllData={async () => {
              await api.deleteAllData();
              await refreshPersonalState(domain);
              showToast('Erased all personal library & taste data');
            }}
          />
        )}
      </main>

      {/* Slide-over Film Detail Dossier */}
      {detailContentId && (
        <FilmDetailDrawer
          contentId={detailContentId}
          libraryState={libraryById.get(detailContentId)}
          collections={library?.collections ?? []}
          compareIds={compareIds}
          onClose={() => setDetailContentId(null)}
          onRecordEvent={handleRecordEvent}
          onAddToCollection={async (colId, contentId) => {
            await api.addCollectionItem(colId, contentId);
            await refreshPersonalState(domain);
            showToast('Added to collection');
          }}
          onOpenGraph={(id) => {
            setGraphFocalId(id);
            setRoute('explore');
          }}
          onToggleCompare={handleToggleCompare}
          onSelectOther={(id) => setDetailContentId(id)}
        />
      )}

      {/* Mobile Bottom Thumb-Zone Navigation (44px+ targets) */}
      <nav className="mobile-nav" aria-label="Mobile navigation">
        <button
          type="button"
          aria-current={route === 'discover' ? 'page' : undefined}
          onClick={() => setRoute('discover')}
        >
          <Compass size={19} /> Discover
        </button>
        <button
          type="button"
          aria-current={route === 'explore' ? 'page' : undefined}
          onClick={() => setRoute('explore')}
        >
          <Network size={19} /> Graph
        </button>
        <button
          type="button"
          aria-current={route === 'compare' ? 'page' : undefined}
          onClick={() => setRoute('compare')}
        >
          <GitCompare size={19} /> Compare
        </button>
        <button
          type="button"
          aria-current={route === 'library' ? 'page' : undefined}
          onClick={() => setRoute('library')}
        >
          <Bookmark size={19} /> Library
        </button>
        <button
          type="button"
          aria-current={route === 'taste' ? 'page' : undefined}
          onClick={() => setRoute('taste')}
        >
          <Activity size={19} /> Taste
        </button>
      </nav>

      {/* Undoable Toast Feedback */}
      {toast && (
        <div className="toast-bar" role="status" aria-live="polite">
          <span>{toast.message}</span>
          {toast.undoEventId && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => handleUndoEvent(toast.undoEventId!)}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </>
  );
}
