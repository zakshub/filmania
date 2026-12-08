# Product and Architecture Decisions

## D-001 — Product name
**Date:** Foundation | **Status:** Accepted.  
Product name is **FILMANIA**. MovieDive is a researched reference product only.

## D-002 — Foundational discovery modes
**Date:** Foundation | **Status:** Accepted.  
Retain both **Describe what you want** (Mode A) and **Start from films you like** (Mode B), sharing one verified dimensional model and leading directly to explainable recommendations and the interactive graph.

## D-003 — Twelve dimensional baseline
**Date:** 2026-12-08 | **Status:** Accepted & Verified.  
Verified all twelve film dimensions directly from `GET https://www.mooremetrics.com/wp-json/mooremetrics/v1/domains/moviedive/characteristics` (scale `-4` to `+4`, `0` ≠ mean, `null` = unknown). Separate twelve TV series dimensions verified from ShowDive and isolated by `domain: 'film' | 'series'`. See `docs/DATA_SOURCES.md`.

## D-004 — Graph rendering and physics technology
**Date:** 2026-12-08 | **Status:** Accepted & Implemented.  
**Options evaluated:**
1. *SVG + React state ticks* — crisp DOM nodes, but React reconciliation per animation frame degrades on mobile and dense drags.
2. *WebGL / Three.js* — fast for 10,000+ nodes, overkill bundle size and weaker text legibility for FILMANIA's bounded 6–28 node neighborhoods.
3. *High-DPI HTML5 Canvas 2D + pure DOM-free Verlet/velocity-spring physics simulation (`GraphPhysicsSimulation`) + accessible DOM keyboard rail & Table View twin* — zero React re-renders during drag/simulation, crisp mini 12-axis fingerprint rendering inside medallions, silky 60fps pointer/touch dragging with fling inertia, tiny bundle, deterministic unit-testable physics, and full WCAG 2.2 AA accessibility parity.
**Decision:** Option 3.

## D-005 — Personal taste over time & optional viewing contexts
**Date:** 2026-12-08 | **Status:** Accepted & Implemented.  
All library actions (`watchlist_add`, `watched`, `rated`, `liked`, `disliked`, `dismissed`, etc.) are stored as immutable timestamped events. Enduring taste uses a 180-day exponential decay half-life; recent drift uses a 21-day half-life. User-defined saved viewing contexts blend temporarily in Mode A and are strictly excluded from mutating enduring taste. Automated 24-hour time-of-day inference remains excluded pending validation (#36).

## D-006 — Content scope & television extensibility
**Date:** 2026-12-08 | **Status:** Accepted & Implemented.  
`ContentRecord` models `kind: 'film' | 'series' | 'episode'`, optional `parentId`/`seasonNumber`/`episodeNumber`, and explicit `domain: 'film' | 'series'`. Films are default; series use their own verified ShowDive dimension catalogue and cross-domain comparisons are rejected with `400 DOMAIN_MISMATCH`.

## D-007 — Technical stack & workspace boundaries
**Date:** 2026-12-08 | **Status:** Accepted & Implemented.  
TypeScript strict npm monorepo with three cleanly decoupled workspaces:
- `packages/engine` (`@filmania/engine`): pure zero-DOM, zero-UI, zero-provider-coupled recommendation, explanation, graph, comparison, histogram, and taste math.
- `apps/server` (`@filmania/server`): Fastify 5 + Zod validation + Helmet CSP + Rate Limiting + Node 22 built-in `node:sqlite` behind a PostgreSQL-ready `LibraryRepository` interface + provider adapters.
- `apps/web` (`@filmania/web`): React 19 + Vite 6 + TypeScript + pure Vanilla CSS semantic design tokens (zero CSS framework bloat).

## D-008 — Data provider & licensing boundary
**Date:** 2026-12-08 | **Status:** Accepted (Local Dev Adapter Implemented; Production Licensing Gated by #14).  
External providers are isolated behind `CatalogProvider` and `MetadataProvider`:
- `MooreMetricsSnapshotProvider` + polite CLI sync (`npm run sync:catalog`) writing only to gitignored `data/cache/`.
- `SyntheticFixtureProvider` (explicitly prefixed `"Synthetic Study ..."` with `synthetic: true` banner) for deterministic CI, unit/E2E tests, and offline development.
- `TmdbMetadataAdapter` optional (inactive unless `TMDB_API_KEY` set).
- **Hard gate:** Never commit third-party data compilations; obtain written permission from MooreMetrics (#14) before any public or commercial launch using their scores.

## D-009 — Dedicated GitHub Project board
**Date:** 2026-12-08 | **Status:** Created & Verified.  
Dedicated private FILMANIA board live at https://github.com/users/zakshub/projects/3, linked to `zakshub/filmania`, populated with 44 verified issues, 35 sub-issue links, all required fields, and all 7 required views.

## D-010 — Visual direction & artwork strategy
**Date:** 2026-12-08 | **Status:** Accepted & Implemented.  
Evaluated two directions using `zakshub/designer`'s 12-Step Visual Decision Protocol:
1. *Editorial Projection Room (dark mineral charcoal + 35mm amber) paired with Archival Programme (warm cream paper + burnt sienna) companion light theme*.
2. *High-Contrast Monochrome Print Index*.
**Decision:** Direction 1 — honors cinema atmosphere without generic dark-purple AI clichés, gives users both dark and light perceptually rebalanced themes, and introduces the data-true **12-Axis Film Fingerprint Glyph** so FILMANIA never fabricates unlicensed movie posters.

## D-011 — Authentication & personal data isolation
**Date:** 2026-12-08 | **Status:** Accepted & Implemented (v0.1/v0.2 anonymous session boundary).  
Cryptographically random 256-bit session tokens stored SHA-256 hashed in SQLite, issued via `HttpOnly; SameSite=Lax` cookie (`filmania_sid`), enforcing server-side `WHERE user_id = ?` ownership checks on every `/api/v1/me/*` endpoint, plus one-click JSON export and full data erasure. Account upgrade (email/OAuth) can attach cleanly to the existing `users` table without schema churn.
