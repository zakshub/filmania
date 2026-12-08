import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { SavedContextProfile, TasteEvent, TasteEventType } from '@filmania/engine';

export interface CollectionRecord {
  readonly id: string;
  readonly userId: string;
  readonly name: string;
  readonly description: string;
  readonly itemIds: readonly string[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface SavedDiscoveryRecord {
  readonly id: string;
  readonly userId: string;
  readonly title: string;
  readonly mode: 'preferences' | 'references';
  readonly domain: 'film' | 'series';
  readonly payload: Record<string, unknown>;
  readonly createdAt: string;
}

export interface UserExportBundle {
  readonly exportedAt: string;
  readonly userId: string;
  readonly events: readonly TasteEvent[];
  readonly collections: readonly CollectionRecord[];
  readonly savedDiscoveries: readonly SavedDiscoveryRecord[];
  readonly contexts: readonly SavedContextProfile[];
}

export interface LibraryRepository {
  createSession(ttlMs?: number): { userId: string; rawToken: string; expiresAt: string };
  resolveSession(rawToken: string): { userId: string } | null;

  listEvents(userId: string): TasteEvent[];
  addEvent(
    userId: string,
    input: {
      contentId: string;
      eventType: TasteEventType;
      value?: number | null;
      contextId?: string | null;
      note?: string | null;
      createdAt?: string;
    },
  ): TasteEvent;
  deleteEvent(userId: string, eventId: string): boolean;

  listCollections(userId: string): CollectionRecord[];
  createCollection(userId: string, name: string, description?: string): CollectionRecord;
  renameCollection(userId: string, collectionId: string, name: string, description?: string): CollectionRecord | null;
  deleteCollection(userId: string, collectionId: string): boolean;
  addCollectionItem(userId: string, collectionId: string, contentId: string): boolean;
  removeCollectionItem(userId: string, collectionId: string, contentId: string): boolean;

  listSavedDiscoveries(userId: string): SavedDiscoveryRecord[];
  createSavedDiscovery(
    userId: string,
    input: { title: string; mode: 'preferences' | 'references'; domain: 'film' | 'series'; payload: Record<string, unknown> },
  ): SavedDiscoveryRecord;
  deleteSavedDiscovery(userId: string, id: string): boolean;

  listContexts(userId: string): SavedContextProfile[];
  createContext(
    userId: string,
    input: { name: string; description?: string; targets: Record<string, number> },
  ): SavedContextProfile;
  deleteContext(userId: string, id: string): boolean;

  exportUserData(userId: string): UserExportBundle;
  deleteAllUserData(userId: string): void;
  close(): void;
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export class SqliteLibraryRepository implements LibraryRepository {
  private readonly db: DatabaseSync;

  constructor(dbPath: string) {
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA foreign_keys = ON;');
    if (dbPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;');
    }
    this.runMigrations();
  }

  private runMigrations(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        applied_at TEXT NOT NULL
      );
    `);

    const applied = new Set<number>(
      (this.db.prepare('SELECT version FROM schema_migrations').all() as { version: number }[]).map(
        (r) => r.version,
      ),
    );

    if (!applied.has(1)) {
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sessions (
          token_hash TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at TEXT NOT NULL,
          last_seen_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS taste_events (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          content_id TEXT NOT NULL,
          event_type TEXT NOT NULL,
          value REAL,
          context_id TEXT,
          note TEXT,
          created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_taste_events_user_time ON taste_events(user_id, created_at);

        CREATE TABLE IF NOT EXISTS collections (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          name TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS collection_items (
          collection_id TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
          content_id TEXT NOT NULL,
          added_at TEXT NOT NULL,
          PRIMARY KEY (collection_id, content_id)
        );

        CREATE TABLE IF NOT EXISTS saved_discoveries (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          title TEXT NOT NULL,
          mode TEXT NOT NULL,
          domain TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS saved_contexts (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          name TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          targets_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
      `);
      this.db
        .prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)')
        .run(1, new Date().toISOString());
    }
    if (!applied.has(2)) {
      const cols = (
        this.db.prepare("PRAGMA table_info('sessions')").all() as { name: string }[]
      ).map((c) => c.name);
      if (!cols.includes('expires_at')) {
        this.db.exec('ALTER TABLE sessions ADD COLUMN expires_at TEXT;');
      }
      const fallbackExpiry = new Date(Date.now() + 180 * 86_400_000).toISOString();
      this.db
        .prepare('UPDATE sessions SET expires_at = ? WHERE expires_at IS NULL')
        .run(fallbackExpiry);
      this.db
        .prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)')
        .run(2, new Date().toISOString());
    }
  }

  createSession(ttlMs = 180 * 86_400_000): { userId: string; rawToken: string; expiresAt: string } {
    const userId = `usr_${crypto.randomUUID()}`;
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const nowMs = Date.now();
    const now = new Date(nowMs).toISOString();
    const expiresAt = new Date(nowMs + ttlMs).toISOString();

    this.db.prepare('INSERT INTO users (id, created_at) VALUES (?, ?)').run(userId, now);
    this.db
      .prepare(
        'INSERT INTO sessions (token_hash, user_id, created_at, last_seen_at, expires_at) VALUES (?, ?, ?, ?, ?)',
      )
      .run(tokenHash, userId, now, now, expiresAt);

    return { userId, rawToken, expiresAt };
  }

  resolveSession(rawToken: string): { userId: string } | null {
    if (!rawToken || rawToken.length < 32) return null;
    const tokenHash = hashToken(rawToken);
    const row = this.db
      .prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?')
      .get(tokenHash) as { user_id: string; expires_at: string | null } | undefined;
    if (!row) return null;
    const nowIso = new Date().toISOString();
    if (row.expires_at && row.expires_at <= nowIso) {
      this.db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
      return null;
    }
    this.db
      .prepare('UPDATE sessions SET last_seen_at = ? WHERE token_hash = ?')
      .run(nowIso, tokenHash);
    return { userId: row.user_id };
  }

  listEvents(userId: string): TasteEvent[] {
    const rows = this.db
      .prepare(
        `SELECT id, user_id, content_id, event_type, value, context_id, note, created_at
         FROM taste_events WHERE user_id = ? ORDER BY created_at DESC, id DESC`,
      )
      .all(userId) as {
      id: string;
      user_id: string;
      content_id: string;
      event_type: TasteEventType;
      value: number | null;
      context_id: string | null;
      note: string | null;
      created_at: string;
    }[];

    return rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      contentId: r.content_id,
      eventType: r.event_type,
      value: r.value,
      contextId: r.context_id,
      note: r.note,
      createdAt: r.created_at,
    }));
  }

  addEvent(
    userId: string,
    input: {
      contentId: string;
      eventType: TasteEventType;
      value?: number | null;
      contextId?: string | null;
      note?: string | null;
      createdAt?: string;
    },
  ): TasteEvent {
    const id = `evt_${crypto.randomUUID()}`;
    const createdAt = input.createdAt ?? new Date().toISOString();
    const value = input.value ?? null;
    const contextId = input.contextId ?? null;
    const note = input.note ?? null;

    this.db
      .prepare(
        `INSERT INTO taste_events (id, user_id, content_id, event_type, value, context_id, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(id, userId, input.contentId, input.eventType, value, contextId, note, createdAt);

    return {
      id,
      userId,
      contentId: input.contentId,
      eventType: input.eventType,
      value,
      contextId,
      note,
      createdAt,
    };
  }

  deleteEvent(userId: string, eventId: string): boolean {
    const res = this.db
      .prepare('DELETE FROM taste_events WHERE id = ? AND user_id = ?')
      .run(eventId, userId);
    return Number(res.changes) > 0;
  }

  listCollections(userId: string): CollectionRecord[] {
    const rows = this.db
      .prepare(
        `SELECT id, user_id, name, description, created_at, updated_at
         FROM collections WHERE user_id = ? ORDER BY updated_at DESC`,
      )
      .all(userId) as {
      id: string;
      user_id: string;
      name: string;
      description: string;
      created_at: string;
      updated_at: string;
    }[];

    const itemsStmt = this.db.prepare(
      'SELECT content_id FROM collection_items WHERE collection_id = ? ORDER BY added_at DESC',
    );

    return rows.map((r) => {
      const items = (itemsStmt.all(r.id) as { content_id: string }[]).map((x) => x.content_id);
      return {
        id: r.id,
        userId: r.user_id,
        name: r.name,
        description: r.description,
        itemIds: items,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
    });
  }

  createCollection(userId: string, name: string, description = ''): CollectionRecord {
    const id = `col_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO collections (id, user_id, name, description, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(id, userId, name.trim(), description.trim(), now, now);
    return {
      id,
      userId,
      name: name.trim(),
      description: description.trim(),
      itemIds: [],
      createdAt: now,
      updatedAt: now,
    };
  }

  renameCollection(
    userId: string,
    collectionId: string,
    name: string,
    description?: string,
  ): CollectionRecord | null {
    const existing = this.db
      .prepare('SELECT id, description, created_at FROM collections WHERE id = ? AND user_id = ?')
      .get(collectionId, userId) as { id: string; description: string; created_at: string } | undefined;
    if (!existing) return null;
    const now = new Date().toISOString();
    const nextDesc = description !== undefined ? description.trim() : existing.description;
    this.db
      .prepare('UPDATE collections SET name = ?, description = ?, updated_at = ? WHERE id = ? AND user_id = ?')
      .run(name.trim(), nextDesc, now, collectionId, userId);

    const items = (
      this.db
        .prepare('SELECT content_id FROM collection_items WHERE collection_id = ? ORDER BY added_at DESC')
        .all(collectionId) as { content_id: string }[]
    ).map((x) => x.content_id);

    return {
      id: collectionId,
      userId,
      name: name.trim(),
      description: nextDesc,
      itemIds: items,
      createdAt: existing.created_at,
      updatedAt: now,
    };
  }

  deleteCollection(userId: string, collectionId: string): boolean {
    const res = this.db
      .prepare('DELETE FROM collections WHERE id = ? AND user_id = ?')
      .run(collectionId, userId);
    return Number(res.changes) > 0;
  }

  addCollectionItem(userId: string, collectionId: string, contentId: string): boolean {
    const owns = this.db
      .prepare('SELECT id FROM collections WHERE id = ? AND user_id = ?')
      .get(collectionId, userId);
    if (!owns) return false;
    const now = new Date().toISOString();
    this.db
      .prepare('INSERT OR IGNORE INTO collection_items (collection_id, content_id, added_at) VALUES (?, ?, ?)')
      .run(collectionId, contentId, now);
    this.db.prepare('UPDATE collections SET updated_at = ? WHERE id = ?').run(now, collectionId);
    return true;
  }

  removeCollectionItem(userId: string, collectionId: string, contentId: string): boolean {
    const owns = this.db
      .prepare('SELECT id FROM collections WHERE id = ? AND user_id = ?')
      .get(collectionId, userId);
    if (!owns) return false;
    const res = this.db
      .prepare('DELETE FROM collection_items WHERE collection_id = ? AND content_id = ?')
      .run(collectionId, contentId);
    this.db
      .prepare('UPDATE collections SET updated_at = ? WHERE id = ?')
      .run(new Date().toISOString(), collectionId);
    return Number(res.changes) > 0;
  }

  listSavedDiscoveries(userId: string): SavedDiscoveryRecord[] {
    const rows = this.db
      .prepare(
        `SELECT id, user_id, title, mode, domain, payload_json, created_at
         FROM saved_discoveries WHERE user_id = ? ORDER BY created_at DESC`,
      )
      .all(userId) as {
      id: string;
      user_id: string;
      title: string;
      mode: 'preferences' | 'references';
      domain: 'film' | 'series';
      payload_json: string;
      created_at: string;
    }[];

    return rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      title: r.title,
      mode: r.mode,
      domain: r.domain,
      payload: JSON.parse(r.payload_json) as Record<string, unknown>,
      createdAt: r.created_at,
    }));
  }

  createSavedDiscovery(
    userId: string,
    input: {
      title: string;
      mode: 'preferences' | 'references';
      domain: 'film' | 'series';
      payload: Record<string, unknown>;
    },
  ): SavedDiscoveryRecord {
    const id = `dsc_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO saved_discoveries (id, user_id, title, mode, domain, payload_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(id, userId, input.title.trim(), input.mode, input.domain, JSON.stringify(input.payload), now);
    return {
      id,
      userId,
      title: input.title.trim(),
      mode: input.mode,
      domain: input.domain,
      payload: input.payload,
      createdAt: now,
    };
  }

  deleteSavedDiscovery(userId: string, id: string): boolean {
    const res = this.db
      .prepare('DELETE FROM saved_discoveries WHERE id = ? AND user_id = ?')
      .run(id, userId);
    return Number(res.changes) > 0;
  }

  listContexts(userId: string): SavedContextProfile[] {
    const rows = this.db
      .prepare(
        `SELECT id, name, description, targets_json, created_at
         FROM saved_contexts WHERE user_id = ? ORDER BY created_at DESC`,
      )
      .all(userId) as {
      id: string;
      name: string;
      description: string;
      targets_json: string;
      created_at: string;
    }[];

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      targets: JSON.parse(r.targets_json) as Record<string, number>,
      createdAt: r.created_at,
    }));
  }

  createContext(
    userId: string,
    input: { name: string; description?: string; targets: Record<string, number> },
  ): SavedContextProfile {
    const id = `ctx_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO saved_contexts (id, user_id, name, description, targets_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(id, userId, input.name.trim(), (input.description ?? '').trim(), JSON.stringify(input.targets), now);
    return {
      id,
      name: input.name.trim(),
      description: (input.description ?? '').trim(),
      targets: input.targets,
      createdAt: now,
    };
  }

  deleteContext(userId: string, id: string): boolean {
    const res = this.db
      .prepare('DELETE FROM saved_contexts WHERE id = ? AND user_id = ?')
      .run(id, userId);
    return Number(res.changes) > 0;
  }

  exportUserData(userId: string): UserExportBundle {
    return {
      exportedAt: new Date().toISOString(),
      userId,
      events: this.listEvents(userId),
      collections: this.listCollections(userId),
      savedDiscoveries: this.listSavedDiscoveries(userId),
      contexts: this.listContexts(userId),
    };
  }

  deleteAllUserData(userId: string): void {
    this.db.prepare('DELETE FROM taste_events WHERE user_id = ?').run(userId);
    this.db.prepare('DELETE FROM collections WHERE user_id = ?').run(userId);
    this.db.prepare('DELETE FROM saved_discoveries WHERE user_id = ?').run(userId);
    this.db.prepare('DELETE FROM saved_contexts WHERE user_id = ?').run(userId);
  }

  close(): void {
    this.db.close();
  }
}
