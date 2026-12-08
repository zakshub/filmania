import { useState } from 'react';
import type { DimensionDefinition, TasteEventType } from '@filmania/engine';
import {
  Bookmark,
  CheckCircle2,
  FolderPlus,
  Network,
  Pencil,
  Play,
  RotateCcw,
  Star,
  Trash2,
} from 'lucide-react';
import type { CollectionDto, LibraryResponse, SavedDiscoveryDto } from '../api.js';
import { FilmFingerprint } from './FilmFingerprint.js';

interface LibraryViewProps {
  readonly library: LibraryResponse | null;
  readonly dimensions: readonly DimensionDefinition[];
  readonly onRecordEvent: (contentId: string, eventType: TasteEventType, value?: number | null) => Promise<void>;
  readonly onCreateCollection: (name: string, description: string) => Promise<void>;
  readonly onRenameCollection: (collectionId: string, name: string, description: string) => Promise<void>;
  readonly onDeleteCollection: (collectionId: string) => Promise<void>;
  readonly onRemoveFromCollection: (collectionId: string, contentId: string) => Promise<void>;
  readonly onRestoreDiscovery: (saved: SavedDiscoveryDto) => void;
  readonly onDeleteDiscovery: (id: string) => Promise<void>;
  readonly onOpenDetail: (contentId: string) => void;
  readonly onOpenGraph: (contentId: string) => void;
}

type LibraryTab = 'watchlist' | 'watched' | 'feedback' | 'discoveries' | 'collections' | 'dismissed';

export function LibraryView({
  library,
  dimensions,
  onRecordEvent,
  onCreateCollection,
  onRenameCollection,
  onDeleteCollection,
  onRemoveFromCollection,
  onRestoreDiscovery,
  onDeleteDiscovery,
  onOpenDetail,
  onOpenGraph,
}: LibraryViewProps) {
  const [tab, setTab] = useState<LibraryTab>('watchlist');
  const [newColName, setNewColName] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [confirmDeleteCol, setConfirmDeleteCol] = useState<string | null>(null);
  const [editingColId, setEditingColId] = useState<string | null>(null);
  const [editColName, setEditColName] = useState('');
  const [editColDesc, setEditColDesc] = useState('');

  const items = library?.items ?? [];
  const watchlist = items.filter((i) => i.inWatchlist && !i.dismissed);
  const watched = items.filter((i) => i.watched);
  const feedback = items.filter((i) => i.rating !== null || i.reaction !== null);
  const dismissed = items.filter((i) => i.dismissed);
  const collections = library?.collections ?? [];
  const discoveries = library?.savedDiscoveries ?? [];

  const renderItemCards = (list: typeof items, emptyMsg: string) => {
    if (list.length === 0) {
      return (
        <div className="empty-state">
          <p>{emptyMsg}</p>
        </div>
      );
    }

    return (
      <div className="panel-grid">
        {list.map((entry) => {
          const title = entry.content?.displayTitle ?? entry.contentId;
          return (
            <article key={entry.contentId} className="editorial-panel">
              <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                {entry.content && (
                  <FilmFingerprint
                    title={title}
                    dimensions={dimensions}
                    scores={entry.content.scores}
                    size={56}
                  />
                )}
                <div>
                  <button
                    type="button"
                    className="result-title-btn"
                    style={{ fontSize: '1.18rem' }}
                    onClick={() => onOpenDetail(entry.contentId)}
                  >
                    {title}
                  </button>
                  <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                    {entry.content?.releaseYear ?? ''} · Updated {entry.updatedAt.slice(0, 10)}
                  </div>
                </div>
              </div>

              <div className="evidence-pills" style={{ marginTop: 0 }}>
                {entry.inWatchlist && <span className="ev-pill">Watchlist</span>}
                {entry.watched && <span className="ev-pill match">Watched</span>}
                {entry.rating !== null && (
                  <span className="ev-pill">
                    <Star size={11} style={{ verticalAlign: '-1px', marginRight: 3 }} />
                    {entry.rating}/5
                  </span>
                )}
                {entry.reaction === 'liked' && <span className="ev-pill match">Liked</span>}
                {entry.reaction === 'disliked' && <span className="ev-pill diff">Disliked</span>}
                {entry.dismissed && <span className="ev-pill diff">Dismissed</span>}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 'auto' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onOpenGraph(entry.contentId)}
                >
                  <Network size={13} /> Graph
                </button>
                {entry.inWatchlist && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onRecordEvent(entry.contentId, 'watchlist_remove')}
                  >
                    <Bookmark size={13} /> Remove
                  </button>
                )}
                {!entry.watched && !entry.dismissed && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onRecordEvent(entry.contentId, 'watched')}
                  >
                    <CheckCircle2 size={13} /> Mark Watched
                  </button>
                )}
                {entry.dismissed && (
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => onRecordEvent(entry.contentId, 'undismissed')}
                  >
                    <RotateCcw size={13} /> Restore
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  return (
    <section aria-label="Personal cinematic library">
      <div style={{ marginBottom: 24 }}>
        <span className="eyebrow">Private Personal Archive</span>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', marginTop: 4 }}>
          My Library
        </h1>
        <p style={{ color: 'var(--ink-secondary)', marginTop: 6 }}>
          Watch status, ratings, likes, watchlist saves, collections, and dismissals are stored independently with
          timestamps so your taste history stays clear and editable.
        </p>
      </div>

      <div className="tabs-row" role="tablist" aria-label="Library sections">
        {(
          [
            { id: 'watchlist', label: `Watchlist (${watchlist.length})` },
            { id: 'watched', label: `Watched (${watched.length})` },
            { id: 'feedback', label: `Ratings & Feedback (${feedback.length})` },
            { id: 'discoveries', label: `Saved Discoveries (${discoveries.length})` },
            { id: 'collections', label: `Collections (${collections.length})` },
            { id: 'dismissed', label: `Dismissed (${dismissed.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className="tab-btn"
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'watchlist' &&
        renderItemCards(watchlist, 'Your watchlist is empty. Save films from Discover or the Graph.')}
      {tab === 'watched' &&
        renderItemCards(watched, 'No films marked watched yet. Marking a film watched is separate from liking it.')}
      {tab === 'feedback' &&
        renderItemCards(feedback, 'Rate, like, or dislike films to build an inspectable personal taste signal.')}
      {tab === 'dismissed' &&
        renderItemCards(dismissed, 'No dismissed recommendations. Dismissed titles are excluded from future matches.')}

      {tab === 'discoveries' && (
        discoveries.length === 0 ? (
          <div className="empty-state">
            <p>No saved discoveries yet. Save any preference profile or reference set from the Discover tab.</p>
          </div>
        ) : (
          <div className="panel-grid">
            {discoveries.map((d) => (
              <article key={d.id} className="editorial-panel">
                <span className="eyebrow">
                  {d.mode === 'preferences' ? 'Describe Profile' : 'Reference Set'} · {d.domain}
                </span>
                <h2 className="section-title">{d.title}</h2>
                <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                  Saved {d.createdAt.slice(0, 10)}
                </span>
                <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onRestoreDiscovery(d)}
                  >
                    <Play size={13} /> Open in Discover
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => onDeleteDiscovery(d.id)}
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )
      )}

      {tab === 'collections' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <form
            className="editorial-panel"
            style={{ maxWidth: 560 }}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newColName.trim()) return;
              await onCreateCollection(newColName.trim(), newColDesc.trim());
              setNewColName('');
              setNewColDesc('');
            }}
          >
            <span className="eyebrow">Create Personal Collection</span>
            <input
              type="text"
              className="text-input"
              placeholder="Collection name (e.g. Rainy Sunday Slow Burns)"
              aria-label="Collection name"
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
            />
            <input
              type="text"
              className="text-input"
              placeholder="Optional note or curatorial intent"
              aria-label="Collection description"
              value={newColDesc}
              onChange={(e) => setNewColDesc(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }}>
              <FolderPlus size={14} /> Create Collection
            </button>
          </form>

          {collections.length === 0 ? (
            <div className="empty-state">
              <p>Create your first personal collection above, then add films from any Film Dossier.</p>
            </div>
          ) : (
            <div className="panel-grid">
              {collections.map((col: CollectionDto) => (
                <article key={col.id} className="editorial-panel">
                  {editingColId === col.id ? (
                    <form
                      style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!editColName.trim()) return;
                        await onRenameCollection(col.id, editColName.trim(), editColDesc.trim());
                        setEditingColId(null);
                      }}
                    >
                      <input
                        type="text"
                        className="text-input"
                        aria-label="New collection name"
                        value={editColName}
                        onChange={(e) => setEditColName(e.target.value)}
                      />
                      <input
                        type="text"
                        className="text-input"
                        aria-label="New collection description"
                        value={editColDesc}
                        onChange={(e) => setEditColDesc(e.target.value)}
                      />
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button type="submit" className="btn btn-primary btn-sm">
                          Save Name
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setEditingColId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div>
                        <h2 className="section-title">{col.name}</h2>
                        {col.description && (
                          <p style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: 4 }}>
                            {col.description}
                          </p>
                        )}
                      </div>
                      <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                        {col.itemIds.length} title{col.itemIds.length === 1 ? '' : 's'}
                      </span>
                    </div>
                  )}

                  {col.items && col.items.length > 0 ? (
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>
                      {col.items.map((film) => (
                        <li
                          key={film.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '6px 10px',
                            background: 'var(--surface-3)',
                            borderRadius: 'var(--radius-xs)',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => onOpenDetail(film.id)}
                            style={{ background: 'none', border: 0, padding: 0, textAlign: 'left', fontWeight: 500 }}
                          >
                            {film.displayTitle}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost"
                            onClick={() => onRemoveFromCollection(col.id, film.id)}
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                      Open any film dossier to add titles here.
                    </p>
                  )}

                  <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                    {confirmDeleteCol === col.id ? (
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <span style={{ fontSize: '0.78rem', color: 'var(--contrast)' }}>Delete collection?</span>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={async () => {
                            await onDeleteCollection(col.id);
                            setConfirmDeleteCol(null);
                          }}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setConfirmDeleteCol(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          aria-label={`Rename collection ${col.name}`}
                          onClick={() => {
                            setEditingColId(col.id);
                            setEditColName(col.name);
                            setEditColDesc(col.description);
                          }}
                        >
                          <Pencil size={13} /> Rename
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          onClick={() => setConfirmDeleteCol(col.id)}
                        >
                          <Trash2 size={13} /> Delete Collection
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
