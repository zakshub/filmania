# Technical Architecture (Implemented Baseline — v0.1.0)

**Status:** Implemented and verified (`feat/1-foundation`). See `docs/DECISIONS.md` (D-004, D-007, D-008, D-011).

## Workspace Topology

```text
filmania/
├── packages/engine/         # @filmania/engine — pure domain & recommendation math (zero DOM/HTTP/DB)
│   ├── src/dimensions.ts    # 12 verified film dims (MovieDive) + 12 verified series dims (ShowDive)
│   ├── src/recommend.ts     # Mode A weighted RMS distance + Mode B (mean/centroid/max) + explanations
│   ├── src/graph.ts         # Bounded focal neighborhood & result-constellation builder
│   ├── src/compare.ts       # 2–4 title comparison & pairwise similarity
│   ├── src/taste.ts         # Append-only library derivation + 180d enduring vs 21d recent drift
│   └── src/stats.ts         # 16-bin catalogue histograms & per-title percentiles
├── apps/server/             # @filmania/server — Fastify 5 HTTP API, SQLite persistence, provider adapters
│   ├── src/providers/       # CatalogProvider, MooreMetricsSnapshotProvider, SyntheticFixtureProvider, TmdbMetadataAdapter
│   ├── src/db/repository.ts # LibraryRepository interface + Node 22 node:sqlite implementation + migrations
│   ├── src/app.ts           # Zod-validated /api/v1/* routes, Helmet CSP, rate limiting, httpOnly sessions
│   └── scripts/sync-catalog.ts # Polite rate-limited local snapshot sync (writes to gitignored data/cache/)
└── apps/web/                # @filmania/web — React 19 + Vite 6 + TypeScript + Vanilla CSS design system
    ├── src/styles/          # tokens.css (Projection Room dark + Archival Programme light) & global.css
    ├── src/graph/physics.ts # Pure Verlet/velocity-spring physics simulation (springs, repulsion, collision, fling)
    └── src/components/      # DiscoverView, ExploreView, PhysicsGraph, FilmFingerprint, CompareView, LibraryView, TasteProfileView, FilmDetailDrawer
```

## Architectural Boundaries Enforced

1. **Recommendation purity:** `@filmania/engine` imports zero network, filesystem, database, or React code and is unit-tested independently.
2. **Provider isolation:** External provider payloads are normalized inside `apps/server/src/providers/` and never leak past the adapter boundary. Provenance metadata (`provider`, `datasetVersion`, `retrievedAt`, `synthetic`, `estimateDisclosure`) accompanies every API response.
3. **Simulation isolation:** `GraphPhysicsSimulation` runs inside `requestAnimationFrame` on a high-DPI HTML5 Canvas 2D context without triggering React state renders per tick.
4. **Repository abstraction:** All personal data persistence (`users`, `sessions`, `taste_events`, `collections`, `collection_items`, `saved_discoveries`, `saved_contexts`) goes through `LibraryRepository` so PostgreSQL can replace SQLite cleanly when scaling beyond single-node deployment.
5. **Security & privacy:** Random 256-bit session tokens are SHA-256 hashed in SQLite, issued via `HttpOnly; SameSite=Lax` cookies, checked server-side on every `/api/v1/me/*` route (`WHERE user_id = ?`), and paired with JSON export + full data erasure endpoints.
