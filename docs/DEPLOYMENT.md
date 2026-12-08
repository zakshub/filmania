# FILMANIA Deployment & Operations Guide

## 1. Local Development

### Prerequisites
- Node.js `>= 22.0.0` (uses built-in `node:sqlite`, zero native C++ compilation required)
- npm `>= 10`

### Install, Build & Verify
```bash
npm install
npm run typecheck
npm run lint
npm run test
npm run build
```

### Run Locally (Synthetic Test Fixtures — Zero Network Required)
```bash
FILMANIA_DATA_MODE=synthetic npm --workspace=@filmania/server run dev
# In a second terminal (optional Vite HMR dev server proxying /api -> 4100):
npm --workspace=@filmania/web run dev
```
Or serve the compiled SPA + API from a single process on `http://127.0.0.1:4100`:
```bash
FILMANIA_DATA_MODE=synthetic node apps/server/dist/index.js
```

### Optional: Sync Verified Local Catalogue Snapshot (Development / Evaluation Only)
> **Licensing reminder:** Per https://www.mooremetrics.com/terms/ (effective Dec 2, 2024), MooreMetrics services are personal, non-commercial unless otherwise specified, and written permission is required before reproducing or deploying cached compilations in production (tracked in Issue #14). Snapshots are written strictly under gitignored `data/cache/`.

```bash
# Sync a polite 1,500-film local snapshot (~3 requests, 1.25s spacing):
npm run sync:catalog -- --domain film --max 1500

# Sync a 500-series ShowDive snapshot:
npm run sync:catalog -- --domain series --max 500
```
Once synced, starting the server with `FILMANIA_DATA_MODE=auto` automatically loads the local snapshot and updates the provenance banner to report the exact provider, count, dataset version, and model-estimate disclosure.

## 2. Environment Variables

Copy `.env.example` to `.env` (never commit `.env`):

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `4100` | HTTP server listen port |
| `HOST` | `127.0.0.1` | Bind host (`0.0.0.0` in Docker) |
| `FILMANIA_DATA_MODE` | `auto` | `auto` (local snapshot if present, else synthetic fixtures), `snapshot` (strict), or `synthetic` |
| `FILMANIA_DB_PATH` | `./data/filmania.sqlite` | SQLite database file path (or `:memory:` for ephemeral tests) |
| `FILMANIA_SNAPSHOT_PATH` | `./data/cache/moviedive-snapshot.json` | Film snapshot path (gitignored) |
| `FILMANIA_SERIES_SNAPSHOT_PATH` | `./data/cache/showdive-snapshot.json` | Series snapshot path (gitignored) |
| `MOOREMETRICS_API_KEY` | *(empty)* | Optional keyed MooreMetrics Dive API secret |
| `TMDB_API_KEY` | *(empty)* | Optional TMDB API v3 read token (enables licensed metadata/posters with mandatory TMDB attribution) |

## 3. Container Deployment (Docker)

```bash
docker build -t filmania:0.1.0 .
docker run --rm -p 4100:4100 \
  -e FILMANIA_DATA_MODE=auto \
  -v "$(pwd)/data:/app/data" \
  filmania:0.1.0
```

### Health Check & Verification
```bash
curl -s http://127.0.0.1:4100/api/health | jq .
```
Returns HTTP `200`, `modelVersion`, per-domain item counts, and full provenance metadata.

## 4. Database, Backups & PostgreSQL Migration Path

- Personal library events, collections, saved discoveries, viewing contexts, and hashed sessions are stored in SQLite (`WAL` mode, foreign keys enforced, `schema_migrations` version table).
- **Backup:** Use SQLite online backup (`sqlite3 data/filmania.sqlite ".backup backup.sqlite"`) while running.
- **User privacy operations:** Users can export their full JSON archive via `GET /api/v1/me/export` and erase all personal records via `DELETE /api/v1/me/data`.
- **PostgreSQL path:** All persistence calls go strictly through the `LibraryRepository` interface (`apps/server/src/db/repository.ts`); swapping SQLite for PostgreSQL requires implementing `LibraryRepository` with zero changes to Fastify routes or `@filmania/engine`.
