# FILMANIA — Post-Implementation Repository Audit & PR #45 Comprehensive Review

- **Audit Date:** 2026-12-08
- **Repository:** `https://github.com/zakshub/filmania`
- **Branches Audited:** `main` (documentation & initial concept baseline) vs. `feat/1-foundation` (PR `#45`: `https://github.com/zakshub/filmania/pull/45`)
- **GitHub Project Board Audited:** Project `#3` (`https://github.com/users/zakshub/projects/3`)
- **PR #45 Merge Policy:** **DO NOT MERGE AUTOMATICALLY.** All High/Medium engineering defects identified during this review have been remediated and verified on `feat/1-foundation`; merge awaits explicit owner review and approval, followed by clean-checkout verification of `main`.

---

## 1. Verified Actual State Classification (Evidence-Checked, Not Taken on Trust)

Every capability below was verified directly against source files, test execution, live catalogue cache inspection, GitHub API metadata, and benchmarks on 2026-12-08.

### 1.1 Implemented & Independently Verified
- **Pure 12-Dimension Engine (`packages/engine`):** Deterministic Mode A (weighted RMS on enabled axes only; disabled axes contribute `0`; missing scores never treated as `0`), Mode B (`mean-similarity`, `centroid`, `max-similarity`), bounded focal & result-constellation graph builder, 2–4 film comparison, 16-bin histograms & percentiles, and evolving taste profile (`180d` enduring vs. `21d` recent drift + monthly timeline + context isolation). Verified by `15/15` Vitest unit & evaluation harness tests and `N = 12,926` full-scale latency benchmarks (`48.7ms` Mode A / `101.8ms` Mode B 10-ref / `51.5ms` Graph).
- **Hardened Fastify 5 API (`apps/server`):** Strict Zod validation, Helmet CSP, rate limiting (`FILMANIA_TRUST_PROXY` aware), strict `FILMANIA_CORS_ORIGIN` allowlist (default same-origin), cross-site CSRF `preHandler` guard (`403 CSRF_BLOCKED`), SHA-256 hashed `HttpOnly` sessions with server-side `expires_at` 180-day TTL & DB pruning (Migration v2), verified cross-user IDOR isolation, JSON export, individual signal deletion, and full data erasure. Verified by `7/7` server integration & security tests.
- **Full Editorial Web Application (`apps/web`):** Mode A + Mode B Discover, real 60fps HTML5 Canvas 2D Velocity-Verlet Physics Graph (`58.9 fps` desktop / `58.6 fps` mobile, `129–159px` verified drag displacement) + Reduced Motion + roving arrow-key keyboard rail + Accessible Table twin, Film Fingerprint Glyph, 2–4 film Compare, Film Detail dossier, Personal Library (Watchlist, Watched, Ratings, Likes/Dislikes, Dismissed, Saved Discoveries, Collections with inline rename), Taste Profile (enduring vs. drift + Monthly Taste Timeline + Saved Contexts + Signal Ledger + privacy controls), URL query-parameter persistence across reloads, Films/Series toggle, and dual WCAG 2.2 AA themes (`0` critical/serious axe-core violations across `8/8` desktop+mobile Playwright E2E tests).
- **Reproducible Offline Recommendation Evaluation Harness (`packages/engine/eval/`):** `npm run eval:recommend` comparing 12D vs. Genre-Only Baseline, Mode B strategies, missing-data degradation (`0/25/50/75%`), contradictory preferences, confidence calibration, and `100.00%` explanation factual grounding (`1,256/1,256` claims verified).
- **Data Hygiene & Build Toolchain:** `git ls-files data/` verified empty (`0` restricted records committed), `npm audit --omit=dev` verified `0` production vulnerabilities, multi-stage non-root `Dockerfile`, and `.github/workflows/ci.yml`.
- **GitHub Project #3 Governance:** Existing board (`PVT_kwHOBZeaaM4BvHNS`) verified linked to `zakshub/filmania` with 9 fields, 7 views, existing 44 issues + 35 sub-issue links, extended with post-implementation validation & readiness issues.

### 1.2 Partially Implemented
- **Real Catalogue Metadata Completeness:** Local gitignored dev caches (`data/cache/moviedive-snapshot.json`: `1,500 / 12,926` films; `showdive-snapshot.json`: `500 / 9,903` series) have `0` missing scores and `99.8%` `wikipediaUrl` coverage, and remake `(YYYY version)` parsing is now fixed — **but** non-remake MovieDive `/items` lack `releaseYear`, directors, synopses, and artwork until Wikidata CC0 enrichment and licensed artwork integration land.
- **Authentication & Multi-Device Continuity:** Secure opaque `HttpOnly` anonymous session cookies work cleanly on a single browser; cross-device account upgrade (email magic link / OAuth) is not yet built.
- **Television Series & Episodes:** Schema (`kind: 'film' | 'series' | 'episode'`, `parentId`, `seasonNumber`, `episodeNumber`) and ShowDive 12D discovery work end-to-end; dedicated season/episode UI drill-down remains deferred (`#11`, v0.3.0).
- **Observability:** Structured Fastify logs and `/api/health` exist; external log aggregation, Prometheus/OTel metrics, and P95/5xx alerting are not yet wired.
- **Database Layer:** Clean `LibraryRepository` abstraction implemented over experimental `node:sqlite`; PostgreSQL production adapter is not yet implemented.

### 1.3 Unimplemented (Required Before Staging/Beta/Launch)
- PostgreSQL `LibraryRepository` adapter, expand-and-contract migrations, and automated backups/restore drill.
- Live HTTPS staging environment, secrets vault integration, Redis-backed distributed rate limiting, load testing (`50 req/sec`), and verified rollback drill.
- Wikidata CC0 batch enrichment adapter (`wikipediaUrl` -> QID -> year/director/runtime/IDs).
- React top-level `<ErrorBoundary>` UI fallback.
- Dev-dependency `vitest@3` -> `vitest@5.x` major upgrade (3 dev-only test-runner advisories; zero production exposure).

### 1.4 Unverified (Must Not Be Claimed Complete)
- **Blinded Human Relevance Evaluation:** `0` human judgements collected (`packages/engine/eval/human-judgements.template.json` ready; blocked on cleared real-film corpus).
- **10–15 Participant Real User Validation Study:** `0 / 10–15` sessions conducted ([`docs/USER_VALIDATION_PLAN.md`](./USER_VALIDATION_PLAN.md), [`docs/USER_VALIDATION_FINDINGS.md`](./USER_VALIDATION_FINDINGS.md)).
- **Manual Assistive-Technology Screen-Reader Audit:** NVDA (Windows/Firefox), VoiceOver (macOS & iOS), TalkBack (Android), 200% zoom, and Forced Colors have **not** been manually executed yet (automated axe-core alone is insufficient).
- **Real Physical Mobile Hardware QA:** Touch-drag vs. viewport-scroll ergonomics verified only in Playwright mobile emulation (`393×852`), not yet on physical iOS Safari / Android Chrome devices.
- **Clean `main` Branch Verification:** Pending owner approval & merge of PR #45.

### 1.5 Blocked (Requires Owner / Legal Action)
- **Commercial Data Licensing / Independence Decision (Issue `#14`):** MooreMetrics prohibits commercial use & caching without prior written permission; TMDB requires a bilateral commercial license for commercial apps. Owner must select **Route A** (Licensed), **Route B** (Independent CC0 + calibrated scoring pipeline), or **Hybrid** ([`docs/LICENSING_AND_DATA_STRATEGY.md`](./LICENSING_AND_DATA_STRATEGY.md)).
- **Terms of Service & Privacy Policy:** Counsel-reviewed legal documents required before Closed Beta.
- **PR #45 Merge Approval:** Explicitly held for owner sign-off.

---

## 2. Comprehensive PR #45 Review (All 14 Audit Domains)

Audited complete PR #45 diff (`feat/1-foundation` baseline commit `096b9aa` vs. `main`) across all 14 domains required by Section 2 of the programme brief:

| # | Review Domain | Pre-Hardening Findings (`096b9aa`) | Post-Hardening Status (Current `feat/1-foundation`) |
| :---: | --- | --- | --- |
| 1 | **Product Requirements Coverage** | Core Mode A, Mode B, Physics Graph, Compare, Library, Taste, and Series implemented; 4 acceptance-criteria gaps found (graph arrow-key nav `#31`, collection rename UI `#34`, URL state persistence `#37`, monthly taste timeline rendering). | **All 4 AC gaps fixed & E2E-verified.** Saved Viewing Contexts flagged for empirical Scenario 7 validation gate. |
| 2 | **Recommendation Engine Correctness** | Weighted RMS & Mode B aggregation math sound; **Medium defect** found in `deriveConfidence()` — contradictory preferences with `46/100` fit falsely returned `high` confidence because only coverage was checked. | **Fixed & Verified:** `deriveConfidence()` incorporates similarity; contradictory compromises emit tension notice and `0/20` High confidence; `1,256/1,256` explanation claims grounded (`100.00%`). |
| 3 | **Twelve-Dimensional Model Integrity** | Exact 12 MovieDive film keys and 12 ShowDive series keys verified directly against API v2.0.0; domains never mixed; disabled dims contribute `0`; `null` never imputed as `0`. | **Verified Intact.** |
| 4 | **Data Provenance** | Transparent provenance banner (`SYNTHETIC FIXTURE MODE` vs. verified source), zero copied scores in Git; **Medium defect** found in `mooremetrics.ts` year regex failing to parse real remake suffix `(2018 version)`. | **Remake parser fixed & tested.** Non-remake missing years documented for Wikidata CC0 enrichment; commercial licensing remains **Critical Blocker `#14`**. |
| 5 | **API Security** | **High defect (CWE-942):** `@fastify/cors` configured `{ origin: true, credentials: true }` reflecting arbitrary cross-site origins with session cookies; missing CSRF origin guard on `/api/v1/me/*` mutations; missing `trustProxy` for reverse-proxy rate limiting. | **All 3 Remediated & Regression-Tested:** Strict `FILMANIA_CORS_ORIGIN` allowlist (default `false` same-origin), `403 CSRF_BLOCKED` guard on cross-site mutations, `FILMANIA_TRUST_PROXY` support. |
| 6 | **Database Ownership Isolation** | Every `/api/v1/me/*` query strictly scopes `WHERE id = ? AND user_id = ?`; verified IDOR test passes (`404` on cross-user access). | **Verified Intact** (SQLite; must re-verify on PostgreSQL migration). |
| 7 | **Session Handling** | **Medium defect:** Session cookie had 180-day `Max-Age`, but SQLite `sessions` table lacked `expires_at` and never invalidated expired tokens server-side. | **Fixed & Regression-Tested:** Schema Migration `v2` adds `expires_at`, `resolveSession()` rejects & prunes expired sessions (`401` on tampered/expired). |
| 8 | **Frontend Behaviour** | Clean React 19 state architecture; missing collection rename UI, URL state persistence across reloads, and `profile.timeline` display; one minor E2E debounce race on preset switch. | **All Fixed & E2E-Verified (`8/8` passing).** Remaining UX hypotheses logged in [`docs/USER_VALIDATION_FINDINGS.md`](./USER_VALIDATION_FINDINGS.md). |
| 9 | **Physics Simulation** | Genuine Velocity-Verlet Canvas 2D force physics (Hooke springs, repulsion, collision separation, drag fling inertia, damping, zoom/pan, Reduced Motion equilibrium, Accessible Table); missing roving arrow-key navigation on `.graph-kbd-rail`. | **Fixed & Verified:** Roving `Arrow`/`Home`/`End` focus added & E2E-tested; measured `58.9 fps` desktop / `58.6 fps` mobile. |
| 10 | **Accessibility** | `0` axe-core WCAG 2.2 AA violations across both themes & graph; added descriptive `aria-label` on collection Rename buttons and roving arrow-key nav. | **Automated PASS / Manual AT UNVERIFIED:** NVDA/VoiceOver/TalkBack manual audit remains a mandatory pre-beta blocker. |
| 11 | **Performance** | **High defect:** At full `12,926`-film catalogue scale, `recommendByPreferences` took `459.7ms`, `recommendFromReferences` (10 refs) took `3,981.9ms`, and `buildFocalGraph` took `427.6ms` due to per-candidate string formatting & object allocation before slicing. | **Fixed & Verified (8.3×–39.1× faster):** Two-phase numeric-first scoring reduced latencies to `48.7ms` Mode A, `101.8ms` Mode B (10 refs), and `51.5ms` Graph at `N = 12,926`. |
| 12 | **Test Coverage** | 22 unit/integration/physics tests + 6 E2E tests initially. | **Expanded to 25 unit/integration/eval tests + 8 E2E tests (desktop & mobile)** + `npm run eval:recommend`. |
| 13 | **Dependency Security** | `npm audit --omit=dev` = `0` vulnerabilities; full `npm audit` flags 3 dev-only `vitest@3` advisories (`@vitest/mocker`, `tinypool`). | **Prod Clean (`0` vulns);** dev-only `vitest` major upgrade tracked post-PR-#45 merge. |
| 14 | **Deployment Readiness** | Multi-stage `Dockerfile` + CI green; **Critical/High production gaps**: experimental `node:sqlite`, no PostgreSQL adapter, no staging host/TLS/backups/monitoring, no legal ToS/Privacy/Data license. | **Explicitly Classified NOT PRODUCTION READY** — full remediation roadmap in [`docs/PRODUCTION_READINESS.md`](./PRODUCTION_READINESS.md) & [`docs/BETA_RELEASE_PLAN.md`](./BETA_RELEASE_PLAN.md). |

---

## 3. Complete PR #45 Defect Register (Classified by Severity)

| ID | Severity | Area | Defect Description | Status |
| :---: | :---: | --- | --- | --- |
| **DEF-01** | **Critical** | Licensing / Legal | MooreMetrics & TMDB commercial usage/caching permissions not obtained; cannot deploy real data publicly. | **OPEN BLOCKER** (`#14`, [`docs/LICENSING_AND_DATA_STRATEGY.md`](./LICENSING_AND_DATA_STRATEGY.md)) |
| **DEF-02** | **Critical** | Production Persistence | Server relies on experimental `node:sqlite` single-file DB with no PostgreSQL adapter or automated backups. | **OPEN PRE-PROD BLOCKER** (Tracked in Project #3) |
| **DEF-03** | **High** | API Security (CWE-942) | Credentialed CORS reflected arbitrary origins (`origin: true, credentials: true`) with no CSRF origin guard on `/api/v1/me/*` and no `trustProxy` toggle. | **FIXED & VERIFIED** (`apps/server/src/app.ts`, `server.test.ts`) |
| **DEF-04** | **High** | Full-Catalogue Perf | `recommendFromReferences` (10 refs) took `3,981.9ms` and Mode A took `459.7ms` at `N = 12,926` due to inner-loop string/object allocations. | **FIXED & VERIFIED** (`48.7ms` / `101.8ms` / `51.5ms` at `N = 12,926`) |
| **DEF-05** | **High** | Accessibility / Validation | Manual screen-reader testing (NVDA/VoiceOver/TalkBack), human relevance evaluation, and 10–15 user usability study not yet executed. | **OPEN PRE-BETA BLOCKER** (Protocols ready; tracked in Project #3) |
| **DEF-06** | **High** | Legal Docs | No counsel-reviewed Terms of Service or Privacy Policy published in app. | **OPEN PRE-BETA BLOCKER** (Tracked in Project #3) |
| **DEF-07** | **Medium** | Session Security | `sessions` table had no server-side `expires_at` enforcement or pruning. | **FIXED & VERIFIED** (Migration `v2` in `repository.ts`, `server.test.ts`) |
| **DEF-08** | **Medium** | Confidence Calibration | `deriveConfidence()` ignored match similarity, marking `46/100` contradictory-preference compromises as `high` confidence. | **FIXED & VERIFIED** (`packages/engine/src/recommend.ts`, `evaluation.test.ts`) |
| **DEF-09** | **Medium** | Real Data Parsing | `YEAR_SUFFIX_RE` failed to parse real MovieDive remake titles (`Suspiria (2018 version)`); non-remakes lack release year upstream. | **REMAKE FIXED** (`mooremetrics.ts`); non-remakes require Wikidata CC0 enrichment |
| **DEF-10** | **Medium** | UX / Acceptance Criteria | Missing roving arrow-key navigation in `.graph-kbd-rail` (`#31`), inline collection rename UI (`#34`), URL query state persistence (`#37`), and `profile.timeline` UI rendering. | **ALL 4 FIXED & E2E-VERIFIED** (`8/8` Playwright tests passing) |
| **DEF-11** | **Low** | Dev Dependencies | `vitest@3.2.7` carries 3 dev-only advisories (`tinypool`, `@vitest/mocker`; `0` production runtime impact). | **DEFERRED** (Dedicated post-merge maintenance PR to `vitest@5.x`) |
| **DEF-12** | **Low** | Mobile / Compare UX | 12 stacked sliders create long mobile scroll before results; identical comparison scores overlap slightly on spectrum rail; missing `<ErrorBoundary>`. | **BACKLOGGED** (Prioritized for Stage 1 Alpha polish) |

---

## 4. Product & UX Review Summary (`zakshub/designer` & `zakshub/studio`)

Detailed heuristic assessment and prioritized UX backlog are documented in [`docs/USER_VALIDATION_FINDINGS.md`](./USER_VALIDATION_FINDINGS.md) §2–3. Key conclusions:
- **Design Integrity (`zakshub/designer`):** FILMANIA achieves a genuinely original cinema-editorial voice (*Projection Room* dark & *Archival Programme* light, Playfair Display + Inter + JetBrains Mono, Film Fingerprint Glyph) with zero generic SaaS/AI clichés, transparent provenance, and calibrated uncertainty disclosure.
- **Visual Production & Source Authority (`zakshub/studio`):** Correctly refuses to scrape or fabricate movie posters; uses data-true geometric fingerprint plates cleanly until legally cleared artwork is licensed, and preserves clear attribution contracts (`posterAttribution`, `DataProvenance`).
- **Top UX Hypotheses Requiring Real-User Testing (Not Assumptions):** (1) Mobile scroll depth before results on `393px`, (2) unprompted comprehension of `-4..+4` bipolar scale and radial Fingerprint Glyph, (3) genuine added discovery utility of the Physics Graph vs. ranked list, and (4) whether Saved Viewing Contexts merit prominent UI real estate (`>= 35%` reuse gate).

---

## 5. Recommendation on PR #45

**Recommendation:** **APPROVE & MERGE PR #45 to `main` as Milestone 1 Foundation (`v0.1.0-alpha`)**, **strictly NOT as a production launch**, subject to:
1. Confirming GitHub Actions CI (`FILMANIA CI`) passes green on the final hardened commit on `feat/1-foundation`.
2. Explicit owner approval of PR #45.
3. Immediate post-merge clean-checkout verification of `main` (`git checkout main && npm ci && npm run lint && npm run typecheck && npm run test && npm run build && npm run test:e2e && npm run eval:recommend`).
4. Resolving Critical Blockers (`DEF-01` Licensing Route A/B, `DEF-02` PostgreSQL + Staging, `DEF-05` Human Eval + User Study + Manual AT, `DEF-06` ToS/Privacy) before Stage 2 Closed Beta.
