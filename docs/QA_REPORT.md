# FILMANIA Quality Assurance, Accessibility & Performance Report

**Date verified:** 2026-12-08  
**Environment:** Ubuntu 24.04 Linux VM · Node.js `v22.23.5` · Headless Google Chrome (`--no-sandbox --disable-gpu`, software rendering) · Branch `feat/1-foundation`

## 1. Automated Verification Matrix

| Check | Exact Command | Outcome | Scope Verified |
|---|---|---|---|
| **Production Security Audit** | `npm audit --omit=dev` | **PASS — `found 0 vulnerabilities`** | Upgraded `@fastify/static@^11.0.0` & `zod@^4.6.7` to clear all 4 initial production advisories (dev-only transitive lint/tooling advisories remain outside production runtime). |
| **Static Linting** | `npm run lint` | **PASS — 0 errors, 0 warnings** | All TypeScript/TSX sources in `packages/` and `apps/`. |
| **Strict Typecheck** | `npm run typecheck` | **PASS — 0 errors** | `@filmania/engine`, `@filmania/server`, `@filmania/web` (`strict: true`, `noUncheckedIndexedAccess: true`). |
| **Engine Unit Tests** | `npm --workspace=@filmania/engine run test` | **PASS — 13 / 13** | 12 verified film + 12 series dims, Mode A disabled-dim invariance, `null` vs `0` separation, coverage gating, tie-breaking, Mode B (mean/centroid/max), graph pruning, comparison, histograms/percentiles, enduring vs recent taste & context isolation. |
| **Server Integration & Isolation Tests** | `npm --workspace=@filmania/server run test` | **PASS — 6 / 6** | `/api/health` provenance, `/api/v1/dimensions` histograms, search, Mode A/B, graph, comparison, `400 DOMAIN_MISMATCH`, `400 VALIDATION_ERROR`, **cross-user session isolation** (User B cannot delete User A's events or modify User A's collections), export, full erasure, MooreMetrics normalization. |
| **Graph Physics Unit Tests** | `npm --workspace=@filmania/web run test` | **PASS — 3 / 3** | Damped settling without chaotic oscillation, circle collision separation across all node pairs, drag velocity tracking + bounded fling momentum + spring neighbor pull, reduced-motion deterministic equilibrium. |
| **Production Build** | `npm run build` | **PASS — 0 errors** | Built engine, server, and Vite SPA (`CSS 25.31 kB / 5.65 kB gzip`, `JS 333.88 kB / 99.37 kB gzip`). |
| **Playwright E2E + Physics Perf + WCAG 2.2 AA** | `npm run test:e2e` | **PASS — 6 / 6 (Desktop 1440×900 + Mobile 393×851)** | End-to-end Mode A/B, explanations, Watchlist/Like persistence, Compare, Taste Profile, real pointer drag + settling + Reduced Motion + Accessible Table twin, mobile zero horizontal overflow (`scrollWidth <= clientWidth`), and `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag22aa`) across Projection Room dark, Archival Programme light, and Explore Graph (**0 serious/critical violations**). |

## 2. Measured Physics Graph Performance (Software-Rendered Headless Chrome)

Captured live during Playwright drag interaction tests (`e2e/filmania.spec.ts`):

| Viewport | Nodes | Explained Edges | Measured Drag Displacement | Avg Frame Time | Estimated FPS | Reduced-Motion Equilibrium (`alpha`) |
|---|---:|---:|---:|---:|---:|---:|
| Desktop `1440×900` | 15 | 26 | `133.7 px` | `17.16 ms` | **58.3 FPS** | `0` (settled) |
| Mobile Pixel 7 `393×851` | 15 | 26 | `153.7 px` | `16.90 ms` | **59.2 FPS** | `0` (settled) |

## 3. Live Verified-Catalogue Smoke Verification

- Politely synced **1,500 real verified MovieDive films** and **500 ShowDive TV series** via the official public MooreMetrics Dive API v2.0.0 into gitignored `data/cache/` (`npm run sync:catalog`).
- Verified `/api/health` reported `{"films":1500,"filmProvider":"MooreMetrics Dive API v2.0.0","synthetic":false,"series":500}`.
- Visually inspected rendered screenshots across Desktop Dark (Discover, Explore Graph, Compare), Desktop Light (Archival Programme), and Mobile Pixel 7 (`393×851`); fixed radial SVG label padding in `FilmFingerprint.tsx` and increased physics `collisionPadding` to `34` based on visual QA inspection.

## 4. Known Limitations & Remaining QA Scope

- **WCAG 2.2 AA certification claim:** Automated `axe-core` scans + keyboard focus verification pass with 0 serious/critical issues, and all contrast tokens were mathematically verified, but FILMANIA does not claim formal third-party WCAG certification without an independent manual screen-reader audit (VoiceOver / NVDA / TalkBack).
- **Recommendation quality evaluation (#28):** Engine determinism, math invariants, and explanation faithfulness are fully unit-tested; empirical relevance/diversity evaluation against a labelled user set remains queued in Backlog (#28).
- **Production licensing gate (#14):** Live public/commercial deployment with MooreMetrics dimension scores remains gated on written owner permission from MooreMetrics LLC (or independent Route B corpus — see `docs/LICENSING_AND_DATA_STRATEGY.md`).

## 5. Post-Implementation Hardening Verification Addendum (2026-12-08)

Following the 14-domain PR #45 review (`docs/POST_IMPLEMENTATION_AUDIT.md`), the suite was expanded and re-verified green on `feat/1-foundation`:

| Check | Exact Command | Post-Hardening Outcome |
|---|---|---|
| **Engine + Eval Harness Tests** | `npm --workspace=@filmania/engine run test` | **PASS — 15 / 15** (added `test/evaluation.test.ts` verifying 100% explanation grounding, confidence calibration & human Cohen's $\kappa$ scorer) |
| **Server API & Security Tests** | `npm --workspace=@filmania/server run test` | **PASS — 7 / 7** (added strict CORS non-reflection, `403 CSRF_BLOCKED`, expired-session `401`, and `(2018 version)` remake parser regression tests) |
| **Web Physics Tests** | `npm --workspace=@filmania/web run test` | **PASS — 3 / 3** |
| **Playwright E2E (Desktop + Mobile)** | `npm run test:e2e` | **PASS — 8 / 8** (`39.7s`; added URL persistence across reload, collection inline rename, monthly taste timeline, and roving arrow-key navigation on `.graph-kbd-rail`; measured `58.9 FPS` desktop / `58.6 FPS` mobile; `0` WCAG 2.2 AA critical/serious axe-core violations) |
| **Recommendation Evaluation Harness** | `npm run eval:recommend` | **PASS** — Mode A 12D `NDCG@5 = 0.9668` vs. Genre Baseline `0.7314`; `1,256/1,256` (`100.00%`) grounded claims; `0/20` contradictory High-confidence overclaims; Human evaluation explicitly `PENDING_HUMAN_COLLECTION` (`0` entries) |
| **Full-Catalogue Engine Latency (`N = 12,926`)** | Two-phase numeric benchmark | **PASS** — Mode A `48.7 ms` (9.4× faster), Mode B 10-ref `101.8 ms` (39.1× faster), Focal Graph `51.5 ms` (8.3× faster) |
| **Production Dependency Audit** | `npm audit --omit=dev` | **PASS — `0 vulnerabilities`** (3 dev-only `vitest@3` advisories tracked separately in `docs/PRODUCTION_READINESS.md`) |

