# FILMANIA — Production Readiness Assessment

- **Assessment Date:** 2026-12-08
- **Target Branch Audited:** `feat/1-foundation` (PR #45 + Post-Implementation Hardening Pass)
- **Overall Verdict:** **NOT PRODUCTION READY**
- **Reason:** Core engine math, security posture (CORS/CSRF/session TTL/ownership isolation), performance at full `12,926`-film scale, and automated WCAG 2.2 AA accessibility have been hardened and independently verified; **however**, six mandatory pre-production blockers remain unresolved: (1) commercial data licensing / independent data pipeline, (2) SQLite -> PostgreSQL persistence migration + automated backups, (3) staging environment with TLS & observability/alerting, (4) manual assistive-technology screen-reader verification, (5) blinded human recommendation evaluation & 10–15 participant usability study, and (6) Terms of Service & Privacy Policy legal review.

---

## 1. 16-Domain Readiness Matrix

| # | Production Domain | Status | Evidence & Verified State | Blocking Gap / Next Action |
| :---: | --- | :---: | --- | --- |
| 1 | **Authentication & Identity** | **PARTIAL (Alpha-only)** | Cryptographically signed opaque httpOnly session cookie (`scrypt`/CSPRNG random 32-byte token hashed via SHA-256 in DB). Suitable for single-device anonymous alpha, **not** multi-device retention. | Decide before Expanded Beta whether to add optional email magic-link / OAuth sign-in with lossless anonymous-session upgrade. |
| 2 | **Database Architecture (SQLite -> PostgreSQL)** | **BLOCKED FOR PROD** | Current persistence uses Node built-in `node:sqlite` (`ExperimentalWarning`, single-writer file lock). Schema migrations (`v1`, `v2`) are clean and isolated behind [`LibraryRepository`](../apps/server/src/db/repository.ts). | Implement `PostgresLibraryRepository` + expand-and-contract migrations (`node-pg-migrate` / Drizzle) before staging multi-replica hosting. |
| 3 | **Database Ownership Isolation (IDOR)** | **PASS (Verified)** | Every `/api/v1/me/*` query scopes `WHERE id = ? AND user_id = ?`. Verified in [`apps/server/test/server.test.ts`](../apps/server/test/server.test.ts) (User B receives `404` / cannot delete or modify User A's events, collections, contexts, or discoveries). | Repeat IDOR integration test suite against PostgreSQL adapter once implemented. |
| 4 | **Session Security, CORS & CSRF** | **PASS (Hardened in PR #45)** | Remediated CWE-942 permissive CORS (`origin: true` -> strict allowlist `FILMANIA_CORS_ORIGIN`, same-origin default `origin: false`); added cross-site CSRF `preHandler` (`403 CSRF_BLOCKED` on untrusted `Origin` / `Sec-Fetch-Site: cross-site`); added server-side `expires_at` 180-day session expiration & DB pruning (Migration `v2`); added `FILMANIA_TRUST_PROXY`. All regression-tested. | Verify `Secure` cookie flag and HSTS header behind staging TLS reverse proxy. |
| 5 | **Privacy, Data Retention & Minimization** | **PARTIAL** | Zero third-party analytics trackers, zero PII required, explicit provenance disclosure, inspectable taste signal ledger. | Implement scheduled PostgreSQL retention sweep (prune expired sessions > 180d & inactive anonymous accounts per Privacy Policy). |
| 6 | **Export & Deletion Controls** | **PASS (Verified)** | `GET /api/v1/me/export` returns complete JSON archive; `DELETE /api/v1/me/library/events/:id` removes individual signals; `DELETE /api/v1/me/data` wipes all user tables transactionally. Verified in API tests & UI. | Verify deletion cascades to PostgreSQL backups/retention policy disclosure in Privacy Policy. |
| 7 | **Input Validation & Error Boundaries** | **PASS (Verified)** | Strict `zod` validation on all request bodies & query params (`400 VALIDATION_ERROR`), clamped scores `[-4, 4]`, bounded pagination/limits (`<= 100`), clean structured JSON errors without stack traces. | Add React top-level `<ErrorBoundary>` fallback component in `apps/web` before Closed Beta. |
| 8 | **Rate Limiting & Abuse Controls** | **PARTIAL** | `@fastify/rate-limit` (`180 req/min` global, `60 req/min` on search/discover/graph) + `FILMANIA_TRUST_PROXY` support. | Move rate-limit store from in-memory to Redis before multi-instance production deployment. |
| 9 | **Dependency Security** | **PASS (Prod) / MONITOR (Dev)** | `npm audit --omit=dev`: **0 production vulnerabilities**. Full `npm audit` flags 3 **dev-only** test-runner advisories (`vitest <= 4.1.10`, `@vitest/mocker`, `tinypool`, fixed in major `vitest@5.1.2`) that never ship in runtime Docker image (`npm ci --omit=dev`). | Upgrade `vitest` major version in a dedicated maintenance PR after PR #45 merge; enforce weekly Dependabot + `npm audit --omit=dev` gate in CI. |
| 10 | **Backups, Restore & DR** | **UNIMPLEMENTED** | Local SQLite file only; no automated backup job or tested restore drill. | Provision managed PostgreSQL with daily snapshots + WAL point-in-time recovery (RPO $\le 24\text{h}$, RTO $\le 1\text{h}$) and run documented restore drill before Stage 1 exit. |
| 11 | **Observability, Logging & Alerting** | **PARTIAL** | Fastify structured JSON logs + `/api/health` readiness endpoint returning domain counts & provenance. No external log sink, metrics exporter, or P95/5xx alerting yet. | Add OpenTelemetry / Prometheus metrics (`/metrics` private port), request-ID tracing, uptime probe, and 5xx / P95 latency alerting in staging. |
| 12 | **Full-Catalogue Performance (`N = 12,926`)** | **PASS (Optimized & Verified)** | Two-phase numeric-first scoring in [`packages/engine/src/recommend.ts`](../packages/engine/src/recommend.ts) & [`graph.ts`](../packages/engine/src/graph.ts) cut Mode A latency **9.4×** (`459.7ms -> 48.7ms`), Mode B (10 refs) **39.1×** (`3,981.9ms -> 101.8ms`), and Focal Graph **8.3×** (`427.6ms -> 51.5ms`) at full `12,926`-film scale. | Run `50 req/sec` k6/Artillery load test against staging PostgreSQL container prior to Stage 3 Expanded Beta. |
| 13 | **Mobile Performance & Ergonomics (`393px`)** | **PASS (Automated) / PENDING (Real Device)** | Playwright mobile (`393×852`) E2E passes with `0px` horizontal overflow, `44px+` thumb-zone nav targets, and measured physics canvas performance of `17.1ms/frame` (`58.5 fps`, `158.1px` drag displacement). | Test on real physical iOS Safari & Android Chrome mid-tier phones during Stage 1 Alpha. |
| 14 | **Accessibility (Automated + Manual AT)** | **PARTIAL (Manual AT Pending)** | Automated `@axe-core/playwright` WCAG 2.2 AA scan records **`0` critical/serious violations** across both themes (`Projection Room` & `Archival Programme`) and `Explore Graph` (desktop & mobile); roving arrow-key navigation added to graph rail; Accessible Table + Reduced Motion verified. | **BLOCKER:** Execute Manual Assistive-Technology Screen-Reader Audit (Section 3 below) on NVDA, VoiceOver, and TalkBack — **never claim full accessibility from axe-core alone**. |
| 15 | **Staging Deployment & Rollback Plan** | **UNIMPLEMENTED (Docker Built Locally)** | Multi-stage [`Dockerfile`](../Dockerfile) (non-root user, prod deps only) + GitHub Actions CI green. No live staging environment provisioned yet. | Provision staging host with TLS, secrets manager, immutable SHA container tags, expand-and-contract migrations, and verified `< 2 min` rollback drill. |
| 16 | **Legal: Licensing, ToS & Privacy Policy** | **BLOCKED** | Data licensing audit completed ([`docs/LICENSING_AND_DATA_STRATEGY.md`](./LICENSING_AND_DATA_STRATEGY.md)); no signed commercial data license (Route A) or independent scored corpus (Route B) yet; no counsel-reviewed Terms of Service or Privacy Policy yet. | Owner decision on Route A vs. Route B + draft & legal review of Terms of Service, Privacy Policy, cookie notice, and attribution disclosures before Closed Beta. |

---

## 2. Verified Full-Catalogue Engine Performance Benchmarks (`N = 12,926` Films)

Measured locally on 2026-12-08 using Node.js 22 over `12,926` synthetic full-width 12-dimension film records (matching the exact full MovieDive catalogue count):

| Benchmark Operation | Before PR #45 Hardening (`096b9aa`) | After Two-Phase Optimization | Speedup | Target SLA |
| --- | ---: | ---: | ---: | ---: |
| **Mode A** (6 weighted active dimensions, top-20) | 459.66 ms | **48.65 ms** | **9.4×** | `< 150 ms` |
| **Mode B** (10 eclectic reference films, `mean-similarity`, top-20) | 3,981.89 ms | **101.83 ms** | **39.1×** | `< 200 ms` |
| **Focal Graph** (16 nearest neighbors + cross-links) | 427.61 ms | **51.52 ms** | **8.3×** | `< 150 ms` |

**Why the Optimization Worked:** The original implementation allocated `DimensionContribution` objects and ran `Number(val.toFixed(2))` string conversions inside the `O(N × D)` and `O(N × R × D)` inner loops for all `12,926` candidates before slicing the top 20. Splitting scoring into Phase 1 (pure numeric float64 scoring + deterministic tie-break sort) and Phase 2 (rich grounded explanation construction strictly on the winning `limit` items) preserved 100% deterministic output parity while slashing GC pressure and latency by up to 39×.

---

## 3. Manual Assistive-Technology & Screen-Reader Testing Protocol (**UNVERIFIED / PENDING**)

Automated axe-core checks catch ~30–40% of real accessibility barriers. Before Stage 2 Closed Beta, a qualified tester **must** execute and sign off the following manual AT matrix:

| Environment | Assistive Tech | Status |
| --- | --- | :---: |
| Windows 11 + Firefox ESR | **NVDA** (latest) | `PENDING` |
| macOS + Safari | **VoiceOver** | `PENDING` |
| iOS Safari (real iPhone) | **VoiceOver Touch** | `PENDING` |
| Android Chrome (real Pixel/Android) | **TalkBack** | `PENDING` |
| Desktop Keyboard-Only (no mouse) | Tab / Shift+Tab / Arrow / Escape / Enter | `PARTIALLY VERIFIED` (automated roving arrow test passes; full manual sweep pending) |

### Mandatory Manual AT Verification Script
1. **Landmarks & Skip Link:** Verify *Skip to content* lands cleanly on `<main id="main-content">`, headings descend cleanly (`h1 -> h2 -> h3`), and provenance banner (`role="note"`) announces without interrupting interactive inputs.
2. **Mode A Sliders & Weights:** Confirm every range slider announces its dimension label, pole meanings (`lowLabel` to `highLabel`), exact current numeric value, and enabled/disabled state; confirm weight controls announce active state.
3. **Result Announcements & Explanations:** Confirm live updates do not spam screen readers on every slider tick; confirm expanding `Why it matches` moves/exposes matched, differing, missing, and confidence details clearly.
4. **Explore Graph Non-Visual Equivalence:** Confirm switching to **Accessible Table** exposes every relationship, closeness score, shared dimensions, and *Make center* / *Inspect* actions cleanly; confirm roving arrow keys on `.graph-kbd-rail` announce each node title and similarity.
5. **Focus Management in Slide-Over Drawer & Modals:** Confirm opening `FilmDetailDrawer` moves focus into the drawer, `Escape` closes it, and focus returns cleanly to the triggering button (verify no background focus leak!).
6. **Toast & Undo Announcements:** Confirm `role="status" aria-live="polite"` announces library actions cleanly and the *Undo* button is reachable by keyboard within the 5-second window (consider extending undo toast timeout to 8–10s or pausing on focus/hover for assistive-tech users!).
7. **200% Browser Zoom & High-Contrast Mode:** Verify zero text clipping, overlapping controls, or invisible focus rings at 200% zoom and Windows Forced Colors (`forced-colors: active`).

---

## 4. Staging Deployment Architecture & Rollback Runbook

### Recommended Staging / Beta Topology
- **Compute:** Containerized Node.js 22 Fastify service ([`Dockerfile`](../Dockerfile)) deployed on managed container host (e.g., Fly.io / Railway / Render / Cloud Run) behind TLS-terminating reverse proxy.
- **Database:** Managed PostgreSQL 16 with automated daily snapshots + WAL PITR; `DATABASE_URL` injected via runtime secrets manager.
- **Environment Hardening Checklist:**
  - `NODE_ENV=production`
  - `FILMANIA_TRUST_PROXY=true`
  - `FILMANIA_CORS_ORIGIN=https://<exact-staging-or-prod-origin>` (never `*` or unset-reflected)
  - `FILMANIA_SESSION_SECRET=<32+ byte CSPRNG secret from secrets vault>`
  - `FILMANIA_DATA_MODE=licensed` (Route A) or `independent` (Route B) — never `synthetic` in external Beta, never unapproved scraped/cached data.
- **Deployment Gate:** CI builds immutable image tagged with git SHA (`ghcr.io/zakshub/filmania:<sha>`), runs migrations (`expand` step), verifies `/api/health` readiness probe returns HTTP `200` with expected `catalogueCount`, then shifts traffic.
- **Rollback Procedure (`< 2 minutes`):**
  1. Revert container service to previous pinned image digest (`<prev-sha>`).
  2. Confirm `/api/health` returns `200` and `5xx` error rate drops to `< 0.2%`.
  3. Because migrations follow expand-and-contract discipline, database remains compatible with `<prev-sha>` without data loss.
  4. If an invalid catalogue sync caused data anomalies, repoint `active_dataset_version` to the prior validated snapshot and purge edge cache.

---

## 5. Dependency Audit Record (Verified 2026-12-08)

- **Production Runtime (`npm audit --omit=dev`):** **`0` vulnerabilities** (0 low, 0 moderate, 0 high, 0 critical).
- **Development Toolchain (`npm audit` including `devDependencies`):** `3` advisories confined strictly to `vitest@3.2.7` test runner (`@vitest/mocker` `GHSA-82fw-gwwq-j7x9`, `GHSA-qxg6-89mg-rqv8`; `tinypool` `GHSA-5gmw-xhrv-c9v3`, `GHSA-85c8-ppgw-ccpr`, fixed in breaking major `vitest@5.1.2`). None of these packages are bundled into `apps/web/dist`, `apps/server/dist`, or the production Docker runtime layer. Tracked as a scheduled post-PR-#45 dev-tooling maintenance upgrade.
