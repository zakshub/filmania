# FILMANIA — Controlled Beta & Launch Release Plan

- **Version:** 1.0.0 (`2026-12-08`)
- **Current Stage:** **Pre-Stage 1 (PR #45 Review & Hardening — Not Yet Deployed)**
- **Companion Gates:** [`docs/PRODUCTION_READINESS.md`](./PRODUCTION_READINESS.md), [`docs/LAUNCH_CHECKLIST.md`](./LAUNCH_CHECKLIST.md), [`docs/LICENSING_AND_DATA_STRATEGY.md`](./LICENSING_AND_DATA_STRATEGY.md)

---

## 1. Rollout Philosophy

FILMANIA will **not** jump straight from a local/CI repository to a public launch. Every promotion across four controlled stages requires **verified quantitative exit gates**, legal/licensing clearance appropriate to audience scope, and a tested rollback path.

```mermaid
flowchart LR
    S0["Pre-Stage 1: PR #45 Merge & Clean Main Verification"] --> S1["Stage 1: Internal Alpha (5-10 Internal Testers)"]
    S1 --> S2["Stage 2: Closed Beta (20-30 Invited Users)"]
    S2 --> S3["Stage 3: Expanded Beta (~100 Users)"]
    S3 --> S4["Stage 4: Public Launch"]
```

---

## 2. Stage-by-Stage Plan & Measurable Entry / Exit Gates

### Stage 1 — Internal Alpha (5–10 Internal / Team Testers, 1–2 Weeks)
- **Environment:** Private access-controlled Staging environment (HTTPS, PostgreSQL `LibraryRepository`, structured logs, synthetic fixtures or internal-only developer preview). **Zero public access; zero unauthorized third-party data distribution.**
- **Entry Criteria:**
  1. PR #45 reviewed, approved by owner, merged to `main`, and verified on a clean checkout.
  2. PostgreSQL repository implementation live in staging with automated daily backups & verified restore drill.
  3. Staging HTTPS reverse proxy (`FILMANIA_TRUST_PROXY=true`, strict `FILMANIA_CORS_ORIGIN`, `Secure` cookies, CSRF protection verified live).
  4. All CI checks green (`lint`, `typecheck`, `test`, `build`, `test:e2e`, `eval:recommend`, `npm audit --omit=dev`).
- **Objectives:** Exercise deployment pipeline, staging telemetry, backup/restore drill, manual assistive-technology screen-reader audit (NVDA, VoiceOver, TalkBack), and pilot-test the usability moderation script.
- **Exit Criteria (Gate to Stage 2):**
  - `0` Sev-0 / Sev-1 defects open.
  - Manual screen-reader audit completed with `0` critical navigation/comprehension blockers.
  - Staging P95 API latency `< 200ms` across full `12,926`-film catalogue load simulation.
  - **Hard Legal Gate:** Either **Route A** (signed MooreMetrics + TMDB commercial/beta licenses) OR **Route B** (legally audited independent FILMANIA scoring pipeline) live in staging, PLUS published **Terms of Service** and **Privacy Policy**.

---

### Stage 2 — Closed Beta (20–30 Invited Participants, 3–4 Weeks)
- **Environment:** Staging / Beta host behind invite-only access token or allowlisted accounts; real legally cleared film catalogue (`12,926+` films with verified release years & attribution).
- **Entry Criteria:**
  1. All Stage 1 exit gates passed.
  2. Data licensing cleared (Route A or Route B) and legally reviewed ToS + Privacy Policy published in app footer & onboarding.
  3. Blinded Human Relevance Evaluation (`docs/RECOMMENDATION_EVALUATION_PLAN.md`) executed with Cohen's $\kappa \ge 0.60$ and FILMANIA 12D outperforming Genre-Only Baseline (`NDCG@10` lift $\ge +0.08$, acceptance $\ge 55\%$).
  4. Real User Validation usability study (`10–15` participants, [`docs/USER_VALIDATION_PLAN.md`](./USER_VALIDATION_PLAN.md)) completed with `0` unresolved Severity-1 UX blockers.
- **Objectives:** Observe authentic multi-week repeat usage, personal library growth, longitudinal taste drift (`180-day` vs. `21-day`), mobile graph performance on real hardware, and support/feedback workflows.
- **Exit Criteria (Gate to Stage 3):**
  - Weekly active return rate across invited cohort $\ge 30\%$ over weeks 2–3 (or documented product pivot if lower).
  - Observed recommendation save/watchlist/like acceptance rate $\ge 45\%$ of actively evaluated sessions; dismissal-without-engagement spikes investigated.
  - Zero cross-user data leakage / security incidents (`0` IDOR/CSRF/session defects).
  - Error rate (`5xx`) `< 0.5%` of API requests; uptime $\ge 99.5\%$.
  - Account/multi-device persistence decision finalized (anonymous cookie session vs. optional email/OAuth sign-in based on beta user feedback).

---

### Stage 3 — Expanded Beta (~100 Invited Users, 4 Weeks)
- **Environment:** Production-equivalent infrastructure (managed PostgreSQL with point-in-time recovery, CDN/edge caching for static assets, automated alerting, uptime monitors, rate-limit dashboards).
- **Entry Criteria:**
  1. All Stage 2 exit gates passed.
  2. Top P1 usability and recommendation findings from Closed Beta remediated and regression-tested.
  3. Optional authenticated account migration path (if required by Closed Beta findings) tested cleanly with zero data loss when upgrading an anonymous session.
  4. Load test verified at `10×` expected Expanded Beta concurrency (`50 req/sec` sustained mixed Mode A / Mode B / Graph / Library workload with P95 `< 250ms` and `0%` error rate).
- **Objectives:** Stress-test catalogue refresh jobs (Wikidata/TMDB TTL compliance), longitudinal taste computations across larger event histories (`500+` events/user), moderation/abuse controls, and operational runbooks.
- **Exit Criteria (Gate to Stage 4 Public Launch):**
  - 30 consecutive days with `0` Sev-0/Sev-1 incidents, `< 0.2%` 5xx rate, P95 latency `< 200ms`.
  - Automated backup + restore drill verified within last 14 days (RPO $\le 24\text{h}$, RTO $\le 1\text{h}$).
  - All binary checks in [`docs/LAUNCH_CHECKLIST.md`](./LAUNCH_CHECKLIST.md) marked `PASS` with linked evidence.
  - Explicit written owner Go/No-Go sign-off.

---

### Stage 4 — Public Launch
- Open public access with staged capacity scaling, active monitoring, published status/feedback channel, and scheduled quarterly recommendation quality re-evaluations (`npm run eval:recommend` + periodic human spot audits).

---

## 3. Privacy-Preserving Beta Telemetry Specification

FILMANIA collects **minimum necessary operational and product telemetry** — no third-party ad trackers, no cross-site fingerprinting, no sale of viewing taste data.

| Category | Metrics Collected | Privacy Safeguard |
| --- | --- | --- |
| **Operational Health** | Route latency (`P50/P95/P99`), HTTP status distribution (`2xx/4xx/5xx`), DB query time, catalogue sync freshness, rate-limit triggers | Structured server logs redact cookies, auth headers, and raw IPs (hashed ephemeral rate-limit keys only). |
| **Discovery Effectiveness (Aggregate)** | Mode A vs. Mode B query counts, active dimension count distribution, Mode B strategy switches, Graph vs. Accessible Table usage ratio, `Why it matches` expansion rate | Aggregated counters only; never linked to external identity; respects user data deletion (`DELETE /api/v1/me/data`). |
| **Recommendation Outcomes** | Watchlist/Like/Watched/Dismiss rates per discovery mode & confidence tier (`high`/`medium`/`low`), undo rate | Stored strictly inside the user's own event ledger (exportable via `GET /api/v1/me/export` and erasable at will). |
| **Client Stability** | Unhandled JS exceptions, physics canvas frame-budget drops (`> 33ms` sustained), API network errors | Opt-out toggle in beta settings; zero PII or film collection titles sent in error payloads. |

---

## 4. Defect Severity SLAs & Triage Policy

| Severity | Definition | Response SLA | Resolution / Mitigation Target |
| :---: | --- | --- | --- |
| **Sev-0 (Critical Security / Legal / Data Loss)** | Cross-user data exposure, unauthorized restricted-data leak, persistent data corruption, auth/CSRF bypass | Immediate (`< 1h`) | Immediate feature kill-switch or service pause + hotfix within `24h` |
| **Sev-1 (Core Flow Outage)** | Mode A/B discovery, Graph, Library persistence, or Data Erase broken for >= 10% of users | `< 4h` | Rollback or fix within `24–48h` |
| **Sev-2 (Degraded UX / A11y / Perf)** | Mobile overflow, keyboard trap, slow query (`> 500ms`), broken non-core view | `< 2 business days` | Fix in next weekly beta release |
| **Sev-3 (Minor Polish)** | Copy refinement, visual micro-alignment, non-blocking enhancement | Weekly triage | Prioritized backlog |

---

## 5. Rollback & Kill-Switch Triggers

Trigger an **immediate rollback** to the last known-good immutable container image and DB snapshot if any of the following occur during Stages 1–4:
1. Any **Sev-0** security, ownership-isolation, or licensing-compliance breach.
2. Sustained `5xx` error rate `> 2%` over 5 minutes after a release.
3. Database migration failure or elevated session validation errors (`401` spike `> 5%`).
4. P95 discovery/graph API latency `> 1,000ms` sustained for `> 10 minutes`.

**Rollback Mechanics:**
- Stateless application containers are pinned by immutable git SHA digest (`ghcr.io/zakshub/filmania:<sha>`); rolling back takes `< 2 minutes` via orchestrator revision revert.
- All PostgreSQL schema migrations must be **expand-and-contract** (backward-compatible with previous app revision for >= 1 release) so application rollbacks never require destructive down-migrations.
- Catalogue snapshots are versioned (`datasetVersion`); reverting a bad sync swaps the active dataset pointer atomically without downtime.
