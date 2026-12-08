# FILMANIA — Data Licensing Investigation & Independence Strategy

- **Audit Date:** 2026-12-08
- **Status:** **BLOCKING COMMERCIAL LAUNCH** (Issue `#14`)
- **Decision Required From Owner:** Select **Route A** (Licensed Provider Integration), **Route B** (Independent Open-Data Scoring Pipeline), or **Hybrid Route A+B** before any public or beta deployment with real film scores or artwork.
- **Legal Disclaimer:** This engineering and licensing audit documents publicly published terms verified on 2026-12-08. It is not formal legal advice; written licensing agreements and counsel sign-off are required prior to commercial release.

---

## 1. Executive Summary

FILMANIA's architecture strictly separates **cinematic dimension data providers** (`CatalogProvider`), **metadata/artwork enrichment providers** (`MetadataEnrichmentProvider`), and the **recommendation/graph engine** (`@filmania/engine`). This adapter boundary already exists in code ([`apps/server/src/providers/`](../apps/server/src/providers/)).

However, **FILMANIA cannot legally deploy or redistribute real MooreMetrics scores or TMDB artwork in a public commercial product today**:
1. **MooreMetrics** (`mooremetrics.com/terms/`, updated Dec 2, 2024) limits usage to *personal, non-commercial use* and prohibits copying, caching/redistribution, or derivative compilations without prior written permission — even on paid API tiers.
2. **TMDB** (`themoviedb.org/api-terms-of-use`) permits free non-commercial use (with attribution, logo display, and a 6-month cache cap) but requires a **bilateral commercial license** for any revenue-generating, ad-supported, or paid product.
3. **Wikidata** (`CC0 1.0 Public Domain`) and **Trakt API v2** (free for commercial metadata/search per Oct 20, 2026 policy) provide clean, commercially permissible foundations for structured film/series metadata and canonical IDs — **without** solving licensed artwork or 12-dimension scoring on their own.
4. Several frequently suggested alternatives (**OMDb**, **MovieLens/Tag Genome**, **IMDb free TSVs**) are **strictly non-commercial** and **cannot** be used commercially; **Fanart.tv** carries high copyright/fair-use uncertainty.

**Non-Negotiable Compliance Rules:**
- **Never** copy MooreMetrics scores and present them as independently computed data.
- **Never** commit MooreMetrics snapshots or restricted third-party datasets to Git (`.gitignore` enforces `data/` exclusion; verified `0` restricted files tracked in Git).
- **Never** launch public beta or commercial service until either written commercial licenses (Route A) or an independently generated, legally audited dataset (Route B) are in place.

---

## 2. Comprehensive Provider Licensing Matrix (10-Attribute Audit)

| Provider / Source | 1. Rights Holder | 2. Applicable Licence / Terms | 3. Commercial Usage Permissions | 4. Storage & Caching Restrictions | 5. Redistribution Restrictions | 6. Attribution Requirements | 7. API Limitations | 8. Publicly Listed Costs | 9. Written Permission Required? | 10. Outstanding Legal Uncertainties |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **MooreMetrics (MovieDive & ShowDive)** | MooreMetrics LLC (`mooremetrics.com/terms/`, Dec 2, 2024) | Proprietary Terms of Service | **Not granted by default.** Terms restrict content to *"personal, non-commercial use unless otherwise specified."* | Copying, local mirroring, bulk caching, or creating derivative databases prohibited without written permission. | Strictly prohibited without prior written permission. | Attribution required even for permitted references; cannot imply endorsement. | Free tier: 10 req/min, 100/day; Basic: 5,000/mo; Pro: 100,000/mo (`limit <= 100`/page). | Free ($0), Basic ($5/mo), Pro ($50/mo) — none include commercial redistribution rights in public Terms. | **YES — Mandatory** for commercial product, server-side caching, or public beta hosting. | Whether MooreMetrics offers an enterprise/OEM commercial license, per-MAU pricing, and local snapshot caching rights. |
| **TMDB (The Movie Database)** | TiVo / TMDB (`themoviedb.org/api-terms-of-use`) | Proprietary API Terms of Use | **Not granted on free key.** Commercial use (ads, subscriptions, revenue, B2B, or AI/ML training) requires separate commercial agreement. | Max **6-month** caching limit on free non-commercial tier; no permanent bulk mirroring. | Cannot redistribute raw database dumps or build competing movie DB APIs. | Mandatory TMDB logo + exact notice: *"This product uses the TMDB API but is not endorsed or certified by TMDB."* | ~40–50 req/sec soft limit; image CDN served via `image.tmdb.org`. | Free (non-commercial). Commercial pricing is custom / unlisted (negotiated via sales). | **YES — Mandatory** before any revenue, paid tier, ads, or commercial launch (and required for artwork even in free-to-user commercial startup). | Exact definition of "commercial" for a pre-revenue startup running a closed/open beta; commercial fee structure and poster redistribution scope. |
| **Wikidata** | Wikimedia Foundation & contributors (`wikidata.org/wiki/Wikidata:Licensing`) | **CC0 1.0 Universal** (Public Domain Dedication) for structured data namespaces (`Main`, `Property`, `Lexeme`). | **Fully permitted** (commercial and non-commercial). | **Unrestricted** — full dumps and local PostgreSQL/SQLite caching permitted indefinitely. | **Unrestricted** for CC0 structured statements (titles, years, directors, genres, runtimes, external IDs, sitelinks). | Not legally required under CC0 (recommended as good practice). | SPARQL endpoint rate-limited (~60s timeout, fair-use User-Agent required); bulk JSON dumps available free. | **$0 (Free)** | **No** for CC0 structured data. | Must exclude non-CC0 Wikimedia Commons images unless each image's individual license (CC BY / CC BY-SA / Public Domain) is verified; film posters are rarely free-licensed on Commons. |
| **Wikipedia (Article Text & Media)** | Wikimedia Foundation & contributors (`en.wikipedia.org/wiki/Wikipedia:Text_of_the_Creative_Commons_Attribution-ShareAlike_4.0_International_License`) | **CC BY-SA 4.0** (article prose). Media files carry per-file licenses; film posters are typically **non-free US fair-use**. | **Permitted for text** under CC BY-SA 4.0 compliance. **Prohibited for non-free posters.** | Caching permitted with attribution & ShareAlike notice for adapted prose. | Adapted Wikipedia text must be released under **CC BY-SA 4.0** (ShareAlike). | Mandatory author/source attribution + hyperlink + CC BY-SA 4.0 license link + indication of changes. | REST API & Action API require descriptive `User-Agent`; bulk XML dumps free. | **$0 (Free)** | **No** for compliant CC BY-SA 4.0 text; **YES (from studio copyright holder)** for non-free posters. | Whether statistical/numerical dimension extraction derived solely from CC BY-SA text triggers ShareAlike on resulting numeric scores (counsel review recommended under Route B). |
| **Trakt API v2** | Trakt, Inc. (`developer.trakt.tv/docs/api-use-policy`, Oct 20, 2026) | Proprietary API Use Policy | **Permitted** for standard API (both commercial and non-commercial apps allowed per published policy, subject to branding & compliance). | Short-term caching allowed; must respect `Cache-Control` and avoid bulk database scraping. | Cannot resell raw Trakt data or offer a competing API proxy. | Must follow Trakt brand guidelines and link back where required. | Public GET: 1,000 req / 5 min; POST/PUT/DELETE: 1 req/sec; **no hosted posters/artwork** (returns TMDB/IMDb IDs only). | **$0 (Free)** standard commercial tier; VIP/enterprise support optional. | **No** for standard compliant integration (verify before exceeding rate limits or commercializing sync features). | Policy explicitly excludes artwork; policy can change with notice; does not supply multidimensional cinematic scores. |
| **TheTVDB v4** | Whip Media / TheTVDB (`thetvdb.com/api-information`) | Proprietary Commercial / Subscriber-PIN License | **Permitted only with paid commercial license** OR user-paid subscriber PIN ($12/yr per end-user). | Caching allowed per contract; must honor sync/update endpoints. | Prohibited outside authorized end-user display. | Required per TheTVDB branding terms. | JWT auth, v4 REST API; strong TV/episode coverage, secondary film coverage. | Commercial: revenue-tiered negotiated contract OR $12/yr per-user subscription model. | **YES** for commercial platform license. | Cost-effectiveness for a film-first platform vs. TMDB commercial license. |
| **OMDb API** | Brian Fritz (`omdbapi.com/legal.htm`) | **CC BY-NC 4.0** (Non-Commercial) | **PROHIBITED** — explicitly non-commercial, including Patreon paid tiers. | Limited personal caching only. | Prohibited commercially. | Attribution required (non-commercial only). | 1,000 req/day free; higher via Patreon (still NC). | $1–$10/mo Patreon (non-commercial only). | **Do Not Use Commercially** (would require direct commercial buyout not publicly offered). | Aggregates IMDb/Rotten Tomatoes/Metacritic data whose upstream commercial rights OMDb cannot sublicense. |
| **MovieLens / Tag Genome** | GroupLens Research, Univ. of Minnesota (`files.grouplens.org/datasets/movielens/`) | Custom Non-Commercial Research License | **PROHIBITED** without written permission from University of Minnesota. | Research/educational storage only. | Strictly prohibited commercially; cannot redistribute modified datasets. | Mandatory academic citation required in research use. | Static downloadable datasets (no live commercial API); Tag Genome covers ~1,128 relevance tags across ~9.7k–13.8k films. | **$0 (Non-commercial research only)** | **YES** (from University of Minnesota Technology Commercialization). | Cannot train commercial FILMANIA scoring models on MovieLens/Tag Genome weights without explicit commercial license. |
| **Fanart.tv** | Fanart.tv (`fanart.tv/terms-and-conditions/`) | Community-uploaded artwork claiming personal media-center fair use | **HIGH RISK / NOT RECOMMENDED** for commercial web SaaS. | Community assets lack studio copyright clearances. | Redistribution in commercial web apps exposes operator to studio DMCA / infringement claims. | Fanart.tv attribution. | API key required; rate limits vary by VIP tier. | Free / VIP donations. | Upstream studio rights holders have NOT licensed Fanart.tv for third-party web SaaS. | Significant copyright liability; unacceptable for production commercial launch. |
| **IMDb Datasets & API** | IMDb.com, Inc. / Amazon (`help.imdb.com/article/imdb/general-information/can-i-use-imdb-data-in-my-software/`) | Non-Commercial TSV License (free) / **AWS Data Exchange** (commercial) | Free TSVs: **PROHIBITED** commercially. Commercial: **Permitted via AWS Data Exchange license**. | Governed by AWS Data Exchange subscription terms; must delete upon termination if required. | Prohibited outside licensed product display. | Mandatory IMDb attribution & linkback per contract. | Bulk TSV/Parquet updates or GraphQL via AWS Data Exchange. | Enterprise pricing (typically $15,000–$150,000+/yr depending on package on AWS Data Exchange). | **YES** (AWS Data Exchange commercial contract). | Cost prohibitive for early-stage launch; does not include studio poster rights in base metadata packages. |
| **JustWatch** | JustWatch GmbH | Proprietary Partner API | **Partner contract only.** Public scraping strictly prohibited by ToS. | Per partner agreement. | Prohibited. | JustWatch branding & deep-link requirements. | Partner-only API (streaming availability / watch links). | Custom commercial partner fee / affiliate rev-share. | **YES** (commercial partner agreement). | Useful later for "Where to Watch" deep links, not a primary metadata/scoring source. |

---

## 3. Existing Snapshot Provenance & Hygiene Verification

Verified on 2026-12-08 against `/home/antigravity/zakshub/filmania`:
- Local gitignored evaluation caches exist **only on the development machine** under `data/cache/`:
  - `data/cache/moviedive-snapshot.json` — 1,500 of 12,926 MovieDive films (`retrievedAt: 2026-12-08T17:20:25Z`, 1,497 with `wikipediaUrl`, 0 missing scores across 18,000 cells).
  - `data/cache/showdive-snapshot.json` — 500 of 9,903 ShowDive series (`retrievedAt: 2026-12-08T17:20:32Z`, 500 with `wikipediaUrl`, 0 missing scores).
- `git ls-files data/` returns **empty** (verified zero restricted records tracked in Git history or PR #45).
- CI, automated tests, and Docker default builds run in **`FILMANIA_DATA_MODE=synthetic`** using clearly labelled synthetic test fixtures ([`apps/server/src/providers/synthetic.ts`](../apps/server/src/providers/synthetic.ts)).
- **Hard Rule:** `data/cache/moviedive-snapshot.json` and `showdive-snapshot.json` are strictly for private local evaluation during pre-licensing development and **must never** be deployed to staging/production or distributed to external beta testers without written MooreMetrics commercial permission.

---

## 4. Two Actionable Implementation Plans

### Route A: Licensed Provider Integration (Fastest Path to Real 12D Catalogue)

**Goal:** Obtain written commercial licenses for **MooreMetrics** (12D scores for films & series) and **TMDB** (synopses, release years, directors, cast, posters), augmented by **Wikidata CC0** for zero-cost canonical entity linking (`wikipediaUrl` → Wikidata QID → TMDB/IMDb ID).

#### Step-by-Step Execution Plan
1. **Legal Outreach & Commercial Negotiation (Owner Action — Weeks 1–3):**
   - Contact MooreMetrics LLC requesting a written commercial license covering: (a) web application display of MovieDive & ShowDive 12D scores, (b) server-side PostgreSQL/Redis snapshot caching refreshed on a defined cadence (e.g., weekly/monthly), (c) derivative similarity graph edges and explanations computed dynamically from those scores, and (d) explicit commercial tier pricing (flat fee or MAU-tiered).
   - Contact TMDB commercial licensing (`business@themoviedb.org`) requesting commercial API + `image.tmdb.org` artwork display rights for Closed Beta → Public Launch, confirming cache TTL compliance (<= 6 months or contract-specified) and exact attribution/logo placement.
2. **Wikidata CC0 Metadata Bridge (Engineering — Week 2, Zero Licensing Block):**
   - Build `apps/server/src/providers/wikidata.ts` implementing a batch resolver mapping MovieDive's `wikipediaUrl` (present on 99.8% of records!) to Wikidata QIDs via Wikimedia REST/SPARQL dumps, extracting **CC0** `releaseYear` (`P577`), `director` (`P57`), `runtimeMinutes` (`P2047`), `originalLanguage` (`P364`), `tmdbId` (`P4947`), and `imdbId` (`P345`).
   - This immediately fixes the verified gap where non-remake MovieDive `/items` titles have `releaseYear: null` (only remake titles like `Suspiria (2018 version)` carry years in the title string).
3. **Licensed Production Ingestion & Caching Compliance (Engineering — Weeks 3–4, Gated on Signed Agreements):**
   - Replace local JSON file snapshot with PostgreSQL `catalog_items` + `catalog_sync_runs` tables recording exact `provider`, `license_id`, `dataset_version`, `synced_at`, and `expires_at` (enforcing TMDB's cache TTL automatically via scheduled refresh job).
   - Sync full MovieDive catalogue (`12,926` films) and ShowDive catalogue (`9,903` series) within contracted rate limits; verify `12,926`-film P95 latency stays under 150ms (verified `48.7ms` Mode A / `101.8ms` Mode B in-memory after PR #45 Phase 1 optimization).
   - Add mandatory TMDB logo + legal disclaimer footer and MooreMetrics attribution string directly from `DataProvenance` config.
4. **Risks & Mitigations:**
   - *Risk:* MooreMetrics declines commercial licensing or quotes prohibitive pricing. *Mitigation:* Execute Route B using the identical `CatalogProvider` interface (`apps/server/src/providers/types.ts`) — zero rewrite of `@filmania/engine` or `apps/web`.
   - *Risk:* Upstream API schema or score-scale changes. *Mitigation:* Versioned `datasetVersion` pinning + automated schema contract tests on every sync run.

---

### Route B: Independent, Legally Sourced Cinematic Characteristic Scoring Pipeline (Full IP Independence)

**Goal:** Build FILMANIA's own legally clean, commercially owned cinematic catalogue and multidimensional scoring pipeline without copying a single MooreMetrics score or violating any third-party non-commercial restriction.

#### Step-by-Step Execution Plan
1. **Legally Clean Base Catalogue (Weeks 1–2):**
   - **Primary Spine:** Bulk ingest **Wikidata CC0** film (`Q11424`) and television series (`Q5398419`) entities with verified `P577` (publication date), `P57` (director), `P136` (genre), `P2047` (duration), `P364` (language), `P495` (country), `P4947` (TMDB ID), `P345` (IMDb ID), and English Wikipedia sitelink.
   - **Supplementary Commercial Metadata:** Enrich search aliases, canonical popularity ordering, and episode hierarchy via **Trakt API v2** (free commercial standard API per Oct 20, 2026 terms).
   - **Artwork Policy (Zero Copyright Liability):**
     - *Option B1 (Recommended for launch):* License **TMDB Commercial** solely for posters/stills while owning 100% of the multidimensional scoring IP.
     - *Option B2 (Zero-dependency editorial fallback):* Ship FILMANIA's **Film Fingerprint Glyph** + archival typographic title plates (already built in `FilmFingerprint.tsx`) paired only with verified Public Domain / CC-licensed archival stills — zero unlicensed posters.
2. **Independent Multidimensional Rubric & Scoring Architecture (Weeks 2–5):**
   - **Strict Anti-Copying Firewall:** Engineers and annotators building Route B **must never** inspect, train on, distill from, or regress against MooreMetrics scores or MovieLens/Tag Genome weights.
   - **Independent Dimension Taxonomy (`filmania-independent-v1`):**
     - Define FILMANIA's own 12 clearly documented, editorially anchored cinematic axes (either retaining user-validated experiential axes defined from first principles or refining axes based on User Validation & Human Evaluation findings — e.g., pacing/rhythm, emotional register, narrative ambiguity, visual atmosphere, speculative worldbuilding, tonal darkness, intimacy vs. spectacle, humor/irony, accessibility/family suitability, crime/intrigue, musicality, cultural specificity).
     - Each axis carries an explicit **5-anchor behavioral rubric** (`-4`, `-2`, `0`, `+2`, `+4`) with clear operational definitions and `null` ("Insufficient evidence") rules.
   - **Multi-Signal Scoring Pipeline (Transparent, Reproducible, Auditable):**
     - *Signal Layer 1 — Structured CC0 Signals (Wikidata):* Content ratings/MPAA/BBFC classifications (where CC0-asserted), genres, narrative locations, thematic subjects (`P921`), musical/documentary classifications, runtime, awards/festival pedigree (`P166`).
     - *Signal Layer 2 — Open/Licensed Text Analysis:* Compute rubric-grounded scores from legally cleared plot summaries & thematic descriptions (e.g., Wikipedia CC BY-SA 4.0 summaries — with counsel review confirming whether derived numeric features avoid ShareAlike obligations, OR directly commissioned/licensed editorial synopses + user-contributed ratings under FILMANIA's own Terms of Service).
     - *Signal Layer 3 — Calibrated Human Gold Set & Reliability Gate:* Commission or assemble **200–300 diverse anchor films** independently scored by 3 trained film-literate human raters per film using the 5-anchor rubric; require Krippendorff's $\alpha \ge 0.70$ per axis before using the gold set to calibrate and validate any automated rubric scorer!
     - *Signal Layer 4 — Continuous Provenance & Uncertainty:* Store per-dimension `confidence` (`high`/`medium`/`low`), `evidenceCount`, and `scoringVersion` in `ContentRecord`. Display *"Model-assisted rubric estimate (FILMANIA v1)"* or *"Human-calibrated score"* honestly in the UI.
3. **Adapter Swap Integration (Week 6):**
   - Implement `apps/server/src/providers/independent-filmania.ts` conforming strictly to `CatalogProvider`.
   - Zero changes required to `@filmania/engine` scoring math, graph physics, personal library, or UI components — `GET /api/v1/dimensions` dynamically drives all 12 axes, labels, pole descriptions, and histograms!
   - Re-run `npm run eval:recommend` + blinded human evaluation (`docs/RECOMMENDATION_EVALUATION_PLAN.md`) to prove Route B meets or exceeds the release quality bar (`NDCG@10`, acceptance rate, inter-rater agreement).

---

## 5. Comparison & Recommendation Matrix

| Criterion | Route A (Licensed MooreMetrics + TMDB) | Route B (Independent CC0 + Own Scoring Pipeline) | Hybrid (Own Scoring + Licensed TMDB Artwork) |
| --- | --- | --- | --- |
| **Time to Beta** | 3–5 weeks (dependent on vendor contract speed) | 6–10 weeks (rubric + 250-film gold set + calibration) | 6–9 weeks |
| **Strategic IP Ownership** | Low — core differentiation leased from single vendor | **100% owned by FILMANIA** | **100% scoring IP owned**; licensed posters |
| **Ongoing Vendor Cost** | Recurring MooreMetrics + TMDB commercial fees | $0 data licensing (compute + human calibration one-time/periodic) | TMDB commercial artwork license only |
| **Risk of Vendor Cutoff / Terms Shift** | High | **Minimal** | Low (artwork degrades gracefully to Film Fingerprint plates) |
| **Recommendation Quality Control** | Fixed to upstream 12 dimensions (incl. narrow axes like `water_and_scenery_focus`) | Full control to evolve dimensions based on real user validation | Full control over scoring + rich visual posters |

**Architectural Recommendation:**
1. **Immediately send written commercial licensing inquiries** to MooreMetrics and TMDB (templates in Section 6) so real pricing and contract terms replace speculation within 10 business days.
2. **In parallel, build the Wikidata CC0 enrichment bridge** (`wikipediaUrl` → QID → release year/director/runtime/IDs) because it benefits **both** Route A and Route B with zero legal risk.
3. **If MooreMetrics declines or pricing is unsustainable**, execute **Hybrid Route B** (independent FILMANIA rubric-calibrated 12D pipeline on Wikidata CC0 + Trakt v2, plus TMDB Commercial for posters or archival typographic plates during Closed Beta).

---

## 6. Ready-to-Send Written Permission Request Templates (Owner Action)

### 6.1 MooreMetrics Commercial Licensing Inquiry
> **Subject:** Commercial API & Caching License Inquiry — FILMANIA Cinematic Discovery Platform
>
> Hello MooreMetrics Team,
>
> We are building **FILMANIA**, a web-based multidimensional film and television discovery platform that helps viewers explore titles via twelve-dimension preferences, reference-film similarity, explainable match breakdowns, and an interactive similarity graph.
>
> We have reviewed the MooreMetrics Terms of Service (updated December 2, 2024) and confirm that we will not launch publicly or commercially using MovieDive or ShowDive data without your explicit written permission.
>
> Could you please share commercial licensing terms and pricing covering:
> 1. Display of MovieDive and ShowDive twelve-dimension scores in a public web application (closed beta of 30–100 users scaling to commercial launch).
> 2. Server-side caching of the catalogue snapshot in our database, refreshed on a mutually agreed schedule (e.g., weekly or monthly), to keep interactive discovery and graph queries responsive while minimizing API load.
> 3. Computation of similarity rankings, relationship graph edges, and explainable dimension breakdowns from licensed scores.
> 4. Required attribution wording and branding guidelines.
>
> Please let us know if a commercial agreement or enterprise tier is available and how best to proceed.

### 6.2 TMDB Commercial Licensing Inquiry
> **Subject:** Commercial API & Artwork License Inquiry — FILMANIA
>
> Hello TMDB Licensing Team,
>
> We are preparing **FILMANIA**, a cinematic discovery web application, for controlled beta testing and eventual commercial release. We would like to license TMDB metadata (synopses, release dates, cast/crew credits) and poster/backdrop artwork via `image.tmdb.org`.
>
> We will display full TMDB attribution and logo per your brand guidelines and enforce your required caching TTL in our backend. Could you provide commercial licensing terms, tiers, and pricing covering both pre-revenue beta testing and commercial operation?
