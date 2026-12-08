import { useEffect, useState } from 'react';
import type { DerivedLibraryItem, TasteEventType } from '@filmania/engine';
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  FolderPlus,
  GitCompare,
  Network,
  Star,
  ThumbsDown,
  ThumbsUp,
  X,
  XCircle,
} from 'lucide-react';
import { api, type CollectionDto, type ContentDetailResponse } from '../api.js';
import { FilmFingerprint } from './FilmFingerprint.js';

interface FilmDetailDrawerProps {
  readonly contentId: string;
  readonly libraryState: DerivedLibraryItem | undefined;
  readonly collections: readonly CollectionDto[];
  readonly compareIds: readonly string[];
  readonly onClose: () => void;
  readonly onRecordEvent: (contentId: string, eventType: TasteEventType, value?: number | null) => Promise<void>;
  readonly onAddToCollection: (collectionId: string, contentId: string) => Promise<void>;
  readonly onOpenGraph: (contentId: string) => void;
  readonly onToggleCompare: (contentId: string) => void;
  readonly onSelectOther: (contentId: string) => void;
}

export function FilmDetailDrawer({
  contentId,
  libraryState,
  collections,
  compareIds,
  onClose,
  onRecordEvent,
  onAddToCollection,
  onOpenGraph,
  onToggleCompare,
  onSelectOther,
}: FilmDetailDrawerProps) {
  const [detail, setDetail] = useState<ContentDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCollectionId, setSelectedCollectionId] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .contentDetail(contentId)
      .then((res) => {
        if (!cancelled) setDetail(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load film details.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [contentId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const inWatchlist = libraryState?.inWatchlist ?? false;
  const watched = libraryState?.watched ?? false;
  const rating = libraryState?.rating ?? null;
  const reaction = libraryState?.reaction ?? null;
  const dismissed = libraryState?.dismissed ?? false;

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Film profile details"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="detail-drawer">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="eyebrow">Cinematic Dossier</span>
          <button type="button" className="icon-btn" aria-label="Close details" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {loading ? (
          <p style={{ color: 'var(--ink-secondary)' }}>Loading verified profile…</p>
        ) : error || !detail ? (
          <div className="notice-box">{error ?? 'Record not found.'}</div>
        ) : (
          <>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', lineHeight: 1.1 }}>
                {detail.content.displayTitle}
              </h2>
              <div
                className="mono"
                style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 6, display: 'flex', gap: 12, flexWrap: 'wrap' }}
              >
                {detail.content.releaseYear && <span>{detail.content.releaseYear}</span>}
                <span style={{ textTransform: 'uppercase' }}>{detail.content.kind}</span>
                {detail.content.runtimeMinutes && <span>{detail.content.runtimeMinutes} min</span>}
                {detail.content.externalIds.wikipediaUrl && (
                  <a
                    href={detail.content.externalIds.wikipediaUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    Reference <ExternalLink size={12} />
                  </a>
                )}
              </div>
              {detail.content.synopsis && (
                <p style={{ marginTop: 12, color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
                  {detail.content.synopsis}
                </p>
              )}
            </div>

            {/* Large radial Film Fingerprint */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                padding: '16px 8px',
                background: 'var(--surface-3)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-xs)',
              }}
            >
              <FilmFingerprint
                title={detail.content.displayTitle}
                dimensions={detail.dimensions}
                scores={detail.content.scores}
                size={280}
                showLabels
              />
            </div>

            {/* Personal Library & Feedback Controls (strictly independent states) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <span className="eyebrow">Your Library & Feedback</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  className={`action-chip ${inWatchlist ? 'is-on' : ''}`}
                  onClick={() =>
                    onRecordEvent(contentId, inWatchlist ? 'watchlist_remove' : 'watchlist_add')
                  }
                >
                  <Bookmark size={14} /> {inWatchlist ? 'On Watchlist' : 'Watchlist'}
                </button>
                <button
                  type="button"
                  className={`action-chip ${watched ? 'is-match' : ''}`}
                  onClick={() => onRecordEvent(contentId, watched ? 'unwatched' : 'watched')}
                >
                  <CheckCircle2 size={14} /> {watched ? 'Watched' : 'Mark Watched'}
                </button>
                <button
                  type="button"
                  className={`action-chip ${reaction === 'liked' ? 'is-match' : ''}`}
                  onClick={() =>
                    onRecordEvent(contentId, reaction === 'liked' ? 'reaction_clear' : 'liked')
                  }
                >
                  <ThumbsUp size={14} /> Like
                </button>
                <button
                  type="button"
                  className={`action-chip ${reaction === 'disliked' ? 'is-on' : ''}`}
                  onClick={() =>
                    onRecordEvent(contentId, reaction === 'disliked' ? 'reaction_clear' : 'disliked')
                  }
                >
                  <ThumbsDown size={14} /> Dislike
                </button>
                <button
                  type="button"
                  className={`action-chip ${dismissed ? 'is-on' : ''}`}
                  onClick={() => onRecordEvent(contentId, dismissed ? 'undismissed' : 'dismissed')}
                >
                  <XCircle size={14} /> {dismissed ? 'Dismissed' : 'Dismiss'}
                </button>
              </div>

              {/* Explicit 1-5 Star Rating */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginRight: 6 }}>
                  Rating:
                </span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} out of 5`}
                    aria-pressed={rating === star}
                    className={`action-chip ${rating !== null && star <= rating ? 'is-on' : ''}`}
                    style={{ minWidth: 36, justifyContent: 'center', padding: '0 8px' }}
                    onClick={() => onRecordEvent(contentId, 'rated', star)}
                  >
                    <Star size={14} fill={rating !== null && star <= rating ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>

              {/* Add to Collection */}
              {collections.length > 0 && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <select
                    aria-label="Choose collection"
                    className="text-input"
                    style={{ minHeight: 38, padding: '6px 10px', fontSize: '0.85rem' }}
                    value={selectedCollectionId}
                    onChange={(e) => setSelectedCollectionId(e.target.value)}
                  >
                    <option value="">Add to a collection…</option>
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={!selectedCollectionId}
                    onClick={async () => {
                      if (!selectedCollectionId) return;
                      await onAddToCollection(selectedCollectionId, contentId);
                      setSelectedCollectionId('');
                    }}
                  >
                    <FolderPlus size={14} /> Add
                  </button>
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    onClose();
                    onOpenGraph(contentId);
                  }}
                >
                  <Network size={14} /> Explore in Graph
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onToggleCompare(contentId)}
                >
                  <GitCompare size={14} />{' '}
                  {compareIds.includes(contentId) ? 'Remove from Compare' : 'Add to Compare'}
                </button>
              </div>
            </div>

            {/* Twelve Verified Dimension Bars + Catalogue Percentiles */}
            <div>
              <h3 className="eyebrow" style={{ marginBottom: 8 }}>
                Twelve Verified Dimensions (−4 to +4 · Catalogue Percentile)
              </h3>
              <div>
                {detail.dimensions.map((dim) => {
                  const v = detail.content.scores[dim.key];
                  const pct = detail.percentiles[dim.key];
                  const isKnown = typeof v === 'number';
                  const widthPct = isKnown ? (Math.abs(v) / 4) * 50 : 0;
                  const leftPct = isKnown ? (v >= 0 ? 50 : 50 - widthPct) : 50;

                  return (
                    <div key={dim.key} className="dim-bar-row">
                      <div>
                        <div style={{ fontSize: '0.84rem', fontWeight: 500 }}>{dim.label}</div>
                        <div className="mono" style={{ fontSize: '0.66rem', color: 'var(--ink-muted)' }}>
                          {dim.lowLabel} ↔ {dim.highLabel}
                        </div>
                      </div>
                      <div className="bipolar-track" title={isKnown ? `${v.toFixed(2)} (P${pct ?? '?'})` : 'Unknown score'}>
                        <div className="bipolar-mid" />
                        {isKnown && (
                          <div
                            className={`bipolar-fill ${v >= 0 ? 'pos' : 'neg'}`}
                            style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                          />
                        )}
                      </div>
                      <div className="mono" style={{ textAlign: 'right', fontSize: '0.76rem' }}>
                        {isKnown ? (
                          <>
                            <span style={{ color: v >= 0 ? 'var(--accent)' : 'var(--cool)' }}>
                              {v >= 0 ? '+' : ''}
                              {v.toFixed(1)}
                            </span>
                            {pct !== null && (
                              <span style={{ display: 'block', fontSize: '0.64rem', color: 'var(--ink-muted)' }}>
                                P{pct}
                              </span>
                            )}
                          </>
                        ) : (
                          <span style={{ color: 'var(--warning)' }}>Unknown</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Related Neighbors */}
            {detail.related.length > 0 && (
              <div>
                <h3 className="eyebrow" style={{ marginBottom: 8 }}>
                  Closest Cinematic Neighbors
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {detail.related.slice(0, 5).map((rel) => (
                    <button
                      key={rel.content.id}
                      type="button"
                      onClick={() => onSelectOther(rel.content.id)}
                      style={{
                        textAlign: 'left',
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-xs)',
                        padding: '10px 12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '0.9rem' }}>{rel.content.displayTitle}</strong>
                        <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)' }}>
                          {rel.explanation.summary}
                        </div>
                      </div>
                      <span className="fit-badge">{rel.fitScore}%</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Provenance Disclosure */}
            <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
              <p>{detail.provenance.estimateDisclosure}</p>
              <p style={{ marginTop: 4 }}>{detail.provenance.attribution}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
