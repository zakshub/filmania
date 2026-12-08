# FILMANIA

**An interactive, multidimensional cinematic discovery platform.**

FILMANIA helps people discover films through twelve verified cinematic dimensions, explainable recommendations, a tactile physics-based relationship graph, visual multi-film comparison, and an evolving personal taste archive.

## What Is Built & Verified

- **`packages/engine` (`@filmania/engine`):** Pure, zero-DOM, zero-provider-coupled recommendation, explanation, bounded graph neighborhood, comparison, histogram, and evolving-taste engine (12 verified film dimensions + 12 verified TV series dimensions).
- **`apps/server` (`@filmania/server`):** Fastify 5 API with Zod validation, Helmet CSP, rate limiting, SQLite persistence (`node:sqlite` + PostgreSQL-ready `LibraryRepository`), SHA-256 hashed `HttpOnly` anonymous sessions with strict cross-user ownership checks, provider adapters (`MooreMetricsSnapshotProvider`, `SyntheticFixtureProvider`, optional `TmdbMetadataAdapter`), and polite local catalog sync CLI.
- **`apps/web` (`@filmania/web`):** Editorial React 19 + Vite 6 + TypeScript + Vanilla CSS design system featuring:
  - **Mode A (*Describe what you want*):** 12 verified scales (`-4..+4`) with live 16-bin distribution histograms, importance weights, neutral vs. off clarity, and optional temporary viewing contexts.
  - **Mode B (*Start from films you like*):** Debounced search with year disambiguation, up to 10 references, 3 selectable blending strategies (`Balanced Mean`, `Shared Core`, `Broad Union`), and per-reference contribution explanations.
  - **Physics-Based Cinematic Graph:** High-DPI Canvas 2D force simulation (Hooke link springs, Coulomb repulsion, circle collision separation, drag velocity + fling momentum, damping, zoom/pan, physics tuning, reduced-motion equilibrium) paired with a full keyboard + WCAG 2.2 AA Accessible Table twin.
  - **12-Axis Film Fingerprint Glyph:** Data-true radial visual signature replacing fabricated posters, with missing (`null`) scores drawn as explicit gaps.
  - **Visual Comparison (2–4 films):** Overlaid fingerprints, pairwise closeness, and sortable 12-dimension contrast matrix.
  - **Personal Library & Evolving Taste Profile:** Independent Watchlist, Watched, Ratings (1–5), Likes/Dislikes, Dismissed, Saved Discoveries, Collections, Enduring (180d) vs. Recent Drift (21d) taste profile, opt-in saved viewing contexts, JSON export, and full data erasure.
  - **Companion Themes & Mobile Ergonomics:** *Projection Room* (dark) and *Archival Programme* (light) WCAG 2.2 AA themes + mobile bottom thumb-zone navigation (`>= 44px` targets).

## Quick Start

```bash
npm install
npm run build
npm run test

# Run locally with clearly labelled synthetic test fixtures (zero network needed):
FILMANIA_DATA_MODE=synthetic node apps/server/dist/index.js
# Open http://127.0.0.1:4100
```

To sync a local evaluation snapshot of real verified dimension records into gitignored `data/cache/` (subject to MooreMetrics Terms — see [Data Sources](./docs/DATA_SOURCES.md)):
```bash
npm run sync:catalog -- --domain film --max 1500
node apps/server/dist/index.js
```

## Project Tracking & Governance

- **GitHub Project Board (verified):** https://github.com/users/zakshub/projects/3 (55 linked issues, 46 sub-issue links, 7 views)
- **GitHub Issues Backlog:** https://github.com/zakshub/filmania/issues
- **Production Licensing Gate:** Issue [#14](https://github.com/zakshub/filmania/issues/14) tracks written commercial/caching permission from MooreMetrics before any public production deployment using their dimension data.

## Documentation Map

| Document | Purpose |
|---|---|
| [ANTIGRAVITY.md](./ANTIGRAVITY.md) | Operating invariants and execution rules |
| [Repository Audit](./docs/REPOSITORY_AUDIT.md) | Verified initial state, risks, and execution sequence |
| [Data Sources & Verified Dimensions](./docs/DATA_SOURCES.md) | All 12 film + 12 series dimensions and provider licensing audit |
| [Competitive Research](./docs/COMPETITIVE_RESEARCH.md) | Sourced audit of MovieDive, Letterboxd, TMDB, IMDb, JustWatch |
| [Design System](./docs/DESIGN_SYSTEM.md) | 9-section visual brief, tokens, Film Fingerprint Glyph, anti-monotony audit |
| [Decisions Log](./docs/DECISIONS.md) | Architectural and product ADRs (D-001 to D-011) |
| [Deployment Guide](./docs/DEPLOYMENT.md) | Local dev, catalog sync, Docker, health check, DB backup |
| [QA Report](./docs/QA_REPORT.md) | Exact test commands, E2E, graph perf, and WCAG 2.2 AA axe-core outcomes |
| [Post-Implementation Audit & PR #45 Review](./docs/POST_IMPLEMENTATION_AUDIT.md) | Independent state verification, 14-domain PR #45 review, severity defect register |
| [Licensing & Data Independence Strategy](./docs/LICENSING_AND_DATA_STRATEGY.md) | 10-attribute legal audit across 11 providers + Route A & Route B execution plans |
| [Recommendation Evaluation Plan](./docs/RECOMMENDATION_EVALUATION_PLAN.md) | Mode A & Mode B evaluation framework, genre baseline, and blinded human judging protocol |
| [Recommendation Evaluation Results](./docs/RECOMMENDATION_EVALUATION_RESULTS.md) | Reproducible `npm run eval:recommend` metrics separated from pending human/user evaluation |
| [User Validation Plan](./docs/USER_VALIDATION_PLAN.md) | 10–15 participant usability & discovery validation protocol, consent, scenarios, template |
| [User Validation Findings & UX Review](./docs/USER_VALIDATION_FINDINGS.md) | Pre-fieldwork ledger (`0/10–15`), `zakshub/designer` & `zakshub/studio` review, prioritized backlog |
| [Production Readiness Assessment](./docs/PRODUCTION_READINESS.md) | 16-domain ops/security/a11y readiness, `N=12,926` benchmarks, manual AT testing protocol |
| [Controlled Beta Release Plan](./docs/BETA_RELEASE_PLAN.md) | 4-stage rollout (Internal Alpha → Closed Beta → Expanded Beta → Public Launch) |
| [Launch Checklist](./docs/LAUNCH_CHECKLIST.md) | Binary evidence-gated Go/No-Go checklist |
| [GitHub Project Plan](./docs/PROJECT_PLAN.md) | Verified Project #3 structure, views, and backlog summary |
| [Progress Report](./docs/PROGRESS_REPORT.md) | Synchronized milestone status, verified work, blockers, and next steps |

