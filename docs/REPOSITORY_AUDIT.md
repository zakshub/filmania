# FILMANIA Repository Audit

**Audit date:** 2026-12-08  
**Repository:** https://github.com/zakshub/filmania  
**Branch audited at start:** `main` (commit `e0d06b1`)  
**Audited intelligence repositories:** `zakshub/designer`, `zakshub/studio`, `zakshub/project-os`

## 1. Existing Assets at Initial Inspection

At commit `e0d06b1`, the repository contained **planning documentation and one static SVG concept only — zero application code, dependencies, tests, CI workflows, or runtime configuration**:

- **Root guidance:** `README.md`, `ANTIGRAVITY.md` (strict source-of-truth hierarchy, invariants, reporting rules).
- **Documentation (`docs/`, 24 markdown files, 1,522 lines):** Vision, requirements, competitive framework, UX architecture, user flows, design system direction, design review, interaction design, motion spec, graph spec, recommendation engine math candidate, cinematic data model, optional temporal taste model, technical architecture candidates, initial API contracts, security/privacy, accessibility, QA strategy, acceptance criteria, decision log, risk register, implementation roadmap, GitHub project plan, and progress report.
- **Visual concept (`design/filmania-discovery-concept.svg`):** 1440×1000 static exploration establishing an editorial serif + dark mineral-slate + warm amber palette, a node-and-edge graph field, and a right-hand preference panel. Marked explicitly in `docs/DESIGN_REVIEW.md` as illustrative placeholder data only.
- **GitHub backlog at start:** 9 open issues (#1–#9, 0 comments, no custom labels); **no FILMANIA GitHub Project board existed yet** (tracked by #8).
- **Connected design & project intelligence repos verified:**
  - `zakshub/designer` — 12-Step Visual Decision Protocol, semantic color roles, companion theme rebalancing, 3-origin reference triangulation, and 6-axis anti-monotony audit.
  - `zakshub/studio` — physical causality and provenance-first discipline (zero fabricated artwork).
  - `zakshub/project-os` — GitHub Projects v2 field/view architecture, issue prefixes, branching/PR standards, and verified GraphQL API capabilities/limitations.

## 2. Missing Requirements Identified

1. **Verified twelve dimensions & data licensing:** All twelve MovieDive dimension names, keys, poles, descriptions, scale (`-4..+4`), and licensing constraints were unverified. *(Resolved during Phase 01/02 research — see `docs/DATA_SOURCES.md`.)*
2. **Application architecture & workspace:** No frontend, backend, database, provider adapter, recommendation engine, build tooling, or CI existed.
3. **Interactive physics graph:** Only a static SVG illustration existed; no force simulation, dragging, collision handling, momentum, zoom/pan, touch ergonomics, reduced motion, or accessible list/table twin existed.
4. **Discovery & comparison implementation:** Neither Mode A (*Describe what you want*) nor Mode B (*Start from films you like*), nor evidence-grounded explanations, film detail dossiers, nor 2–4 film comparison existed.
5. **Personal library & evolving taste:** No persistence, session/user isolation, event log, collections, saved discoveries, or longitudinal enduring-vs-recent taste computation existed.
6. **GitHub Project board & detailed breakdown:** No dedicated FILMANIA board or Feature/Story/Task/Research sub-issues existed.

## 3. Technical & Legal Risks

| Risk | Severity | Verified Evidence & Mitigation |
|---|---|---|
| MooreMetrics Terms restrict reproduction, derivative compilations, and commercial use without written permission | **Critical** | Verified at https://www.mooremetrics.com/terms/ (effective Dec 2, 2024). Mitigated by: (a) never committing MooreMetrics compilations to git; (b) isolating external calls behind `MooreMetricsSnapshotProvider` with explicit provenance; (c) shipping clearly marked synthetic fixtures for CI/tests; (d) opening blocked owner decision task #14. |
| TMDB free API prohibits commercial use & ML training; IMDb datasets are non-commercial only | **High** | Verified from official FAQ/terms. Mitigated by optional `TmdbMetadataAdapter` (disabled unless `TMDB_API_KEY` set) and iconic data-true 12-axis **Film Fingerprint Glyphs** so FILMANIA never fabricates posters. |
| Physics graph jitter or sluggish frame rates on mobile/dense graphs | **High** | Mitigated by bounded neighborhoods (6–24 neighbors), cross-edge degree caps, pure Canvas 2D renderer isolated from React re-renders, clamped timesteps, velocity caps, and an Accessible Table twin. |
| Partial/missing dimension scores treated as `0` (neutral) | **Medium** | Mitigated in `@filmania/engine`: `null` is strictly distinct from `0`, lowers coverage & confidence transparently, never appears in `matchedDimensions`, and fails minimum coverage gating when too sparse. |
| Cross-user personal library leakage | **High** | Mitigated via SHA-256 hashed `HttpOnly; SameSite=Lax` session cookies and fail-closed `WHERE user_id = ?` SQLite queries verified by cross-user integration tests. |

## 4. Product Decisions Requiring Evidence

- **Production licensing path (#14):** Owner must request written permission + API plan from Philadelphia Psychometric Matching LLC (MooreMetrics) or approve building an independent transparent scoring pipeline on Wikidata CC0 + licensed metadata.
- **Recommendation evaluation (#28):** Mode B aggregation strategies (`mean-similarity`, `centroid`, `max-similarity`) are all implemented and selectable; an empirical relevance study comparing them against a labelled evaluation set and optional MovieDive `/recommend` corroboration remains queued as #28.
- **Contextual / time-of-day discovery (#36):** User-defined saved viewing contexts are implemented as opt-in temporary query blends that never rewrite enduring taste; automated time-of-day inference remains intentionally excluded pending user validation.

## 5. Dependencies & External Services

- **Runtime:** Node.js ≥ 22 (uses built-in `node:sqlite`), Fastify 5, Zod, React 19, Vite 6, TypeScript 5.7, Vitest, Playwright + `@axe-core/playwright`.
- **Optional external APIs (all adapter-isolated, none required for CI or local synthetic runs):**
  - MooreMetrics Dive API v2.0.0 (`https://www.mooremetrics.com/wp-json/mooremetrics/v1`)
  - TMDB API v3 (`TMDB_API_KEY`, optional)

## 6. Executed Implementation Sequence

1. **Phases 01–03:** Audited repo & intelligence repos; verified all 12 film + 12 series dimensions and provider terms; stood up dedicated FILMANIA GitHub Project #3 with 44 linked issues, 35 sub-issues, and 7 views.
2. **Phases 04–05:** Authored UX architecture, two-theme Projection Room / Archival Programme design system, 6-axis anti-monotony audit, and 12-axis Film Fingerprint Glyph.
3. **Phases 06–12:** Implemented `@filmania/engine`, `apps/server` (provider adapters, SQLite persistence, sessions, full `/api/v1/*`), and `apps/web` (Mode A, Mode B, Canvas 2D physics graph + accessible table twin, Film Detail, Compare, Personal Library, Evolving Taste Profile, Series domain support).
4. **Phase 13:** Ran typecheck, ESLint, unit/integration/physics tests, live real-catalogue verification, Playwright desktop + mobile E2E, real pointer drag + FPS verification, and WCAG 2.2 AA axe-core scans.
