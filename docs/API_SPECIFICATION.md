# API Specification — Implemented v1 Contracts

**Base path:** `/api/v1` (plus `/api/health`)  
**Validation:** Strict `zod` schemas on all payloads.  
**Error envelope:** `{ "error": { "code": "VALIDATION_ERROR | NOT_FOUND | UNAUTHORIZED | DOMAIN_MISMATCH | INSUFFICIENT_DATA", "message": "...", "details?": {} } }`

## System & Catalogue Endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Service status, `modelVersion`, per-domain item counts, and full dataset provenance |
| `GET` | `/api/v1/dimensions?domain=film\|series` | Verified 12 dimensions + 16-bin live catalogue distribution histograms & medians |
| `GET` | `/api/v1/content/search?q=&type=film\|series&limit=20` | Accent/case-insensitive search with canonical titles and release years |
| `GET` | `/api/v1/content/:contentId` | Full title profile, 12 scores, catalogue percentiles, top related titles, provenance |

## Discovery, Graph & Comparison Endpoints

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/v1/discover/preferences` | Mode A weighted RMS ranking across enabled dimensions, exclusions, optional saved context blend, structured explanations |
| `POST` | `/api/v1/discover/references` | Mode B ranking from 1–10 reference titles (`mean-similarity`, `centroid`, `max-similarity`) with per-reference contributions |
| `GET` | `/api/v1/graph/:contentId?limit=14&minCross=0.78` | Bounded focal relationship neighborhood with explained weighted edges |
| `POST` | `/api/v1/graph/from-results` | Constellation graph connecting a set of discovery results |
| `POST` | `/api/v1/compare` | Compare 2–4 same-domain titles across all 12 dimensions (rejects cross-domain with `400 DOMAIN_MISMATCH`) |

## Personal Library, Taste & Privacy Endpoints (Session-Scoped, Ownership-Checked)

All `/api/v1/me/*` routes authenticate via `HttpOnly; SameSite=Lax` cookie `filmania_sid` (SHA-256 hashed in SQLite):

- `GET /api/v1/me/library` — Derived independent states (watchlist, watched, rating, like/dislike, dismissed), collections, saved discoveries, recent events
- `POST /api/v1/me/library/events` — Append timestamped event (`watchlist_add/remove`, `watched/unwatched`, `rated`, `liked/disliked/reaction_clear`, `dismissed/undismissed`)
- `DELETE /api/v1/me/library/events/:eventId` — Remove a specific event (undo / taste correction)
- `GET/POST /api/v1/me/collections`, `PATCH/DELETE /api/v1/me/collections/:id`, `POST/DELETE /api/v1/me/collections/:id/items`
- `GET/POST /api/v1/me/discoveries`, `DELETE /api/v1/me/discoveries/:id`
- `GET /api/v1/me/taste?domain=film|series` — Derived enduring taste (180d half-life), recent drift (21d), monthly timeline, saved contexts, recent events
- `POST/DELETE /api/v1/me/contexts` — Opt-in user-defined temporary viewing contexts
- `GET /api/v1/me/export` — Full JSON archive download
- `DELETE /api/v1/me/data` — Complete erasure of all personal events, collections, saved discoveries, and contexts
