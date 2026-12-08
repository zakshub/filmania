# FILMANIA — Evidence-Gated Launch Checklist

- **Updated:** 2026-12-08
- **Launch Decision:** **NO-GO (NOT READY FOR PUBLIC LAUNCH OR EXTERNAL BETA)**
- **Rule:** Every gate is binary (`PASS`, `FAIL`, `BLOCKED`, or `PENDING`). A gate may ONLY be marked `PASS` when verifiable evidence exists in the repository, CI, or signed records. Writing a plan document never satisfies an execution gate.

---

## 1. Repository, Code Review & Main Branch Stability

| Gate ID | Requirement | Status | Evidence / Verification Command |
| :---: | --- | :---: | --- |
| **G-01** | PR #45 comprehensive security, engine, UX, a11y, and performance review completed | **PASS** | [`docs/POST_IMPLEMENTATION_AUDIT.md`](./POST_IMPLEMENTATION_AUDIT.md) |
| **G-02** | Critical/High PR #45 defects remediated (CORS, CSRF, session TTL, 12,926-film latency, confidence calibration, graph keyboard nav, collection rename, URL persistence, taste timeline) | **PASS** | Verified via unit, server security, E2E & eval suites on `feat/1-foundation` |
| **G-03** | CI green on PR #45 (`lint`, `typecheck`, `test`, `build`, `test:e2e`) | **PENDING PUSH** | Re-verified immediately after hardening commit push |
| **G-04** | Explicit owner review & approval of PR #45 | **BLOCKED (Owner)** | Awaiting owner decision on PR #45 (do NOT auto-merge) |
| **G-05** | Clean checkout verification of `main` branch after PR #45 merge | **PENDING** | Blocked on G-04 |

---

## 2. Data Licensing, Provenance & Legal Compliance

| Gate ID | Requirement | Status | Evidence / Verification Command |
| :---: | --- | :---: | --- |
| **G-06** | Zero restricted third-party data committed to Git (`git ls-files data/` empty) | **PASS** | Verified empty on `feat/1-foundation` |
| **G-07** | Licensing audit of MooreMetrics, TMDB, Wikidata, Trakt, and alternatives completed | **PASS** | [`docs/LICENSING_AND_DATA_STRATEGY.md`](./LICENSING_AND_DATA_STRATEGY.md) |
| **G-08** | Owner selection of Route A (Licensed) vs. Route B (Independent) & written commercial agreements OR audited independent corpus live | **BLOCKED (Legal/Owner)** | Issue `#14` |
| **G-09** | Non-remake release years, canonical IDs, and attribution notices live across real catalogue (Wikidata CC0 / licensed provider) | **PENDING** | Blocked on G-08 |
| **G-10** | Counsel-reviewed Terms of Service, Privacy Policy, and data retention disclosure published in app | **BLOCKED (Legal/Owner)** | Required prior to Stage 2 Closed Beta |

---

## 3. Recommendation Quality & Real User Validation

| Gate ID | Requirement | Status | Evidence / Verification Command |
| :---: | --- | :---: | --- |
| **G-11** | Reproducible offline evaluation harness passing (`12D > Genre`, `100.00%` explanation grounding, `0` contradictory High-conf overclaims) | **PASS** | `npm run eval:recommend` & [`docs/RECOMMENDATION_EVALUATION_RESULTS.md`](./RECOMMENDATION_EVALUATION_RESULTS.md) |
| **G-12** | Blinded Human Relevance Evaluation (`>= 5` raters, Cohen's $\kappa \ge 0.60$, 12D outperforms Genre baseline on `NDCG@10` & acceptance $\ge 55\%$) | **PENDING (`0` judgements)** | Issue `#28` — blocked on G-08 |
| **G-13** | Moderated Real User Validation Study (`10–15` participants across Desktop/Mobile/AT, $\ge 80\%$ core completion, `0` unresolved S1 blockers) | **PENDING (`0/10–15`)** | [`docs/USER_VALIDATION_PLAN.md`](./USER_VALIDATION_PLAN.md) — blocked on G-08 |

---

## 4. Security, Privacy & Reliability

| Gate ID | Requirement | Status | Evidence / Verification Command |
| :---: | --- | :---: | --- |
| **G-14** | Production runtime dependency audit clean (`npm audit --omit=dev` = 0 vulns) | **PASS** | Verified `0` vulnerabilities on 2026-12-08 |
| **G-15** | Dev toolchain dependency advisories (`vitest@3` -> `5.x`) upgraded or explicitly risk-accepted | **PENDING** | 3 dev-only advisories documented in [`docs/PRODUCTION_READINESS.md`](./PRODUCTION_READINESS.md) |
| **G-16** | Strict CORS allowlist, CSRF origin guard, server-side session expiry, and cross-user IDOR isolation tested | **PASS** | [`apps/server/test/server.test.ts`](../apps/server/test/server.test.ts) |
| **G-17** | PostgreSQL `LibraryRepository` migration completed & IDOR-tested (replacing experimental `node:sqlite`) | **UNIMPLEMENTED** | Required prior to Stage 1 Staging Alpha exit |
| **G-18** | Automated PostgreSQL backups + documented restore drill verified (RPO $\le 24\text{h}$, RTO $\le 1\text{h}$) | **UNIMPLEMENTED** | Required prior to Stage 2 Closed Beta |
| **G-19** | Staging environment live over HTTPS with `FILMANIA_TRUST_PROXY=true`, secrets vault, structured log sink, and 5xx/P95 alerts | **UNIMPLEMENTED** | Required prior to Stage 1 Alpha |
| **G-20** | Staging load test (`50 req/sec` mixed workload, P95 `< 250ms`, `0%` errors) & `< 2 min` rollback drill verified | **UNIMPLEMENTED** | Required prior to Stage 3 Expanded Beta |

---

## 5. Accessibility & Client Performance

| Gate ID | Requirement | Status | Evidence / Verification Command |
| :---: | --- | :---: | --- |
| **G-21** | Automated WCAG 2.2 AA (`@axe-core/playwright`) passes with `0` critical/serious violations across both themes, desktop & mobile | **PASS** | `npm run test:e2e` |
| **G-22** | Physics graph drag, momentum, settling, Reduced Motion, Accessible Table & roving keyboard rail verified | **PASS** | `npm run test:e2e` (`59.1 fps` desktop / `58.5 fps` mobile measured) |
| **G-23** | Full-catalogue (`N = 12,926`) Mode A, Mode B & Graph latency under 150ms in-memory | **PASS** | `48.7ms` Mode A / `101.8ms` Mode B (10 refs) / `51.5ms` Graph |
| **G-24** | Manual Assistive-Technology Screen-Reader Audit completed (NVDA, macOS/iOS VoiceOver, Android TalkBack, 200% zoom, Forced Colors) | **PENDING (Unverified)** | Protocol in [`docs/PRODUCTION_READINESS.md`](./PRODUCTION_READINESS.md) §3 |
| **G-25** | Real physical mobile hardware QA (iOS Safari + Android Chrome touch-drag & scroll ergonomics) | **PENDING (Unverified)** | Scheduled in Stage 1 Alpha |

---

## 6. Controlled Rollout & Go/No-Go Sign-Off

| Gate ID | Requirement | Status | Evidence |
| :---: | --- | :---: | --- |
| **G-26** | Stage 1 Internal Alpha completed & exit gates met | **PENDING** | [`docs/BETA_RELEASE_PLAN.md`](./BETA_RELEASE_PLAN.md) |
| **G-27** | Stage 2 Closed Beta (20–30 users) completed & exit gates met | **PENDING** | [`docs/BETA_RELEASE_PLAN.md`](./BETA_RELEASE_PLAN.md) |
| **G-28** | Stage 3 Expanded Beta (~100 users, 30-day stability window) completed | **PENDING** | [`docs/BETA_RELEASE_PLAN.md`](./BETA_RELEASE_PLAN.md) |
| **G-29** | Explicit Owner Go-Live Sign-Off | **BLOCKED (Owner)** | Cannot be signed until G-01 through G-28 are `PASS` |

### Summary Scoreboard (2026-12-08)
- **PASS:** 10 / 29
- **PENDING / UNIMPLEMENTED:** 15 / 29
- **BLOCKED (Owner / Legal):** 4 / 29
- **Launch Eligibility:** **NOT ELIGIBLE — Continue through PR #45 owner approval, Licensing Route A/B decision, and Stage 1 Alpha build-out.**
