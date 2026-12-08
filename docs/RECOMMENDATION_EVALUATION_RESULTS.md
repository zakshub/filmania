# FILMANIA — Recommendation Quality Evaluation Results

- **Published Date:** 2026-12-08
- **Engine Version:** `filmania-v1.0.0`
- **Reproducible Command:** `npm run eval:recommend` ([`packages/engine/eval/run-evaluation.ts`](../packages/engine/eval/run-evaluation.ts))
- **Methodology Reference:** [`docs/RECOMMENDATION_EVALUATION_PLAN.md`](./RECOMMENDATION_EVALUATION_PLAN.md)

> [!IMPORTANT]
> **Epistemic Integrity Notice:** This document strictly separates **Tier 1 Automated Synthetic Benchmark Results** (reproducible algorithmic verification completed on 2026-12-08), **Local Real-Catalogue Structural Diagnostics** (non-relevance coverage/latency metrics on gitignored local dev cache), **Tier 2 Blinded Human Relevance Evaluation** (**PENDING — 0 judgements recorded**), and **Tier 3 Real User Observation** (**PENDING — 0 participants**). No human or user results have been fabricated or extrapolated.

---

## Section A — Tier 1: Automated Synthetic Offline Benchmark (Completed 2026-12-08)

- **Dataset:** `filmania-eval-benchmark-v1.0.0` (`N = 48` synthetic films across 16 archetypes, 3 films per archetype, realistic overlapping TMDB-style genres; zero copied MooreMetrics data).
- **Run Timestamp:** `2026-12-08T17:59:24.565Z` (exit code `0`, deterministic).

### A.1 Mode A — Preference-Based Discovery vs. Conventional Genre Baseline (12 Intents)

| System | Precision@5 | NDCG@5 | MRR | Mean Coverage | Mean Fit |
| --- | ---: | ---: | ---: | ---: | ---: |
| **FILMANIA 12D Engine** | **0.6000** | **0.9668** | **1.0000** | 100.0% | 88.9 |
| Conventional Genre-Only Baseline | 0.5167 | 0.7314 | 0.8194 | N/A | N/A |
| **Delta (12D − Genre)** | **+0.0833** | **+0.2354** | **+0.1806** | — | — |

*Note on Precision@5 ceiling:* Because 11 of 12 synthetic archetypes contain exactly 3 high-relevance (`rel = 3`) titles (`3 / 5 = 0.60`), `0.6000` represents 100% recall of the primary archetype inside Top-5 on all 12 intents (`MRR = 1.0000`).

#### Per-Intent Mode A Breakdown

| Intent | 12D NDCG@5 | Genre NDCG@5 | 12D P@5 | Genre P@5 | Top-1 (12D) | Fit |
| --- | ---: | ---: | ---: | ---: | --- | ---: |
| `intent-01`: Quiet cerebral sci-fi with natural scenery | 1.0000 | 0.9172 | 0.60 | 0.60 | Tidal Observatory (2019) | 98 |
| `intent-02`: Claustrophobic terrifying sci-fi (indoors) | 0.9480 | 0.9480 | 0.60 | 0.60 | Hull Breach Nine (2016) | 99 |
| `intent-03`: Cerebral slow-burn noir (no shootouts) | 0.8588 | 0.5509 | 0.60 | 0.80 | Velvet Ledger (2020) | 98 |
| `intent-04`: Elevated atmospheric coastal folk horror | 0.9754 | 0.6683 | 0.60 | 0.40 | Mire of the Red Alder (2018) | 100 |
| `intent-05`: Wholesome scenic family adventure (no sci-fi) | 0.9480 | 0.7829 | 0.60 | 0.60 | Canoe to Heron Island (2016) | 99 |
| `intent-06`: Intimate intellectually demanding coastal romance | 1.0000 | 0.5862 | 0.60 | 0.60 | Letters by Ferry (2019) | 99 |
| `intent-07`: Rebellious cult music cinema with raw excess | 0.9754 | 0.6947 | 0.60 | 0.40 | Feedback Basement (2021) | 99 |
| `intent-08`: Soulful music romance + U.S. minority rep | 1.0000 | 0.2807 | 0.60 | 0.20 | Brass Quartet in June (2020) | 99 |
| `intent-09`: Coastal social realism + U.S. minority rep | 0.9726 | 0.9480 | 0.60 | 0.60 | Oyster Catchers of Mobile (2021) | 100 |
| `intent-10`: Urban community crime drama + representation | 0.9754 | 0.7574 | 0.60 | 0.40 | Third Precinct Choir (2018) | 99 |
| `intent-11`: Sharp transgressive cult satire (no horror) | 1.0000 | 0.9172 | 0.60 | 0.60 | Banquet of Parasites (2017) | 100 |
| `intent-12`: High-octane crime heist spectacle | 0.9480 | 0.7256 | 0.60 | 0.40 | Vault Velocity (2021) | 98 |

**Key Algorithmic Finding:** Where two diametrically opposed viewing experiences share identical conventional genre tags (e.g., `intent-06` contemplative romance vs. light rom-com both tagged `Romance + Drama`; `intent-04` elevated folk horror vs. slasher excess both tagged `Horror + Thriller + Drama`; `intent-08` soulful minority-centered musical melodrama vs. punk cult musical excess both tagged `Musical + Drama`), genre filtering collapses (`NDCG@5 = 0.28–0.67`), while 12-dimension scoring separates them cleanly (`NDCG@5 = 0.975–1.000`). On `intent-03`, Genre P@5 was higher (`0.80` vs `0.60`) because the explicit `us_minority_representation: 0.2` target narrowed the 12D neighborhood tightly around classical noir rather than community crime drama — confirming that explicit slider constraints work deterministically.

---

### A.2 Mode B — Reference-Film Aggregation Strategies vs. Genre Baseline (10 Scenarios)

*4 cohesive 2-film reference sets + 6 eclectic 2-film sets (including 2 opposing-pole pairs: Claustrophobic Sci-Fi Horror + Family Scenic Adventure, and Midnight Slasher Excess + Crowdpleaser Rom-Com).*

| Strategy / Baseline | All NDCG@5 | All P@5 | Cohesive NDCG@5 | Eclectic NDCG@5 | Eclectic Both-Cluster Hit | Intra-List Diversity |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **`mean-similarity` (FILMANIA Default)** | **0.9612** | **0.6200** | **0.9083** | **0.9965** | **100%** | 0.2269 |
| `centroid` (Shared Blend) | 0.9064 | 0.5800 | 0.9083 | 0.9051 | 100% | 0.2172 |
| `max-similarity` (Broad Union) | 0.9498 | 0.6000 | 0.9055 | 0.9793 | 100% | **0.2304** |
| Conventional Genre-Only Baseline | 0.6338 | 0.4400 | 0.6420 | 0.6283 | — | — |

**Key Algorithmic Findings:**
1. **`mean-similarity` outperforms `centroid` by `+0.0914` NDCG@5 on eclectic sets (`0.9965` vs `0.9051`).** When two references sit at opposite poles of a dimension (e.g., `horror: +3.6` and `horror: -3.6`), `centroid` averages them to `0.0` (surfacing middling films neither reference actually resembles). `mean-similarity` and `max-similarity` avoid centroid collapse.
2. **`max-similarity` produces the highest intra-list diversity (`0.2304`)**, validating FILMANIA's UX design: default to `mean-similarity` and surface a one-click prompt suggesting `Broad Union (Max)` whenever selected references have pairwise agreement `< 0.65`.
3. All three 12D strategies substantially outperform the Genre-Only Baseline (`+0.27` to `+0.33` NDCG@5) across both cohesive and eclectic sets.

---

### A.3 Missing-Data Degradation Curve (Mode A, Deterministic Seed `20261208`)

| Score Mask Rate | NDCG@5 | Precision@5 | Top-5 Overlap vs. Full | Insufficient-Data Guard Omissions | Confidence Breakdown (High / Medium / Low) |
| ---: | ---: | ---: | ---: | ---: | --- |
| **0%** | 0.9668 | 0.6000 | 100.0% | 0 | 56 / 4 / 0 |
| **25%** | 0.8997 | 0.5500 | 68.3% | 34 | 11 / 31 / 18 |
| **50%** | 0.6845 | 0.3833 | 51.7% | 208 | 7 / 17 / 36 |
| **75%** | 0.3320 | 0.1667 | 25.0% | 454 | 1 / 11 / 48 |

**Finding:** Degradation is smooth and monotonic, with zero missing values ever imputed as `0` (verified in Section A.6) and the insufficient-data guard cleanly omitting sparse titles (`0 -> 34 -> 208 -> 454`) while shifting confidence downward from `93% High` at 0% masking to `80% Low` at 75% masking.

---

### A.4 Contradictory Preferences Stress Test

| Scenario | Top-1 Fit | Top-1 Confidence | High-Conf in Top-5 | Differing-Dim Disclosure | Tension Notice Emitted |
| --- | ---: | --- | ---: | ---: | --- |
| `contra-01`: Family (+3.8) + Horror (+3.8) + Debauchery (+3.8) | 46/100 | `low` | **0 / 5** | **100%** | **Yes** |
| `contra-02`: Action (+3.8) + Romance (+3.8) + Family (+3.8) + Horror (+3.5) | 59/100 | `medium` | **0 / 5** | **100%** | **Yes** |
| `contra-03`: All 12 dimensions pinned to +3.8 simultaneously | 51/100 | `medium` | **0 / 5** | **100%** | **Yes** |
| `contra-04`: Family (+3.8) + Crime (+3.8) + Sci-Fi (+3.8) + Musical (+3.8) | 53/100 | `medium` | **0 / 5** | **100%** | **Yes** |

**Calibration Defect Caught & Fixed During This Audit:** In the original PR #45 commit (`096b9aa`), `deriveConfidence()` inspected only `coverageRatio` and `comparedCount`, causing contradictory compromises with `46/100` fit to falsely display **`high` confidence**. Hardening `deriveConfidence()` in [`packages/engine/src/recommend.ts`](../packages/engine/src/recommend.ts) to factor alignment strength (`similarity < 0.50 -> low`, `similarity < 0.68 -> medium`) plus emitting a top-level compromise notice reduced contradictory High-confidence overclaims to **0 / 20**.

---

### A.5 Confidence Calibration Audit (All 260 Audited Mode A + Masked + Contradictory Recommendations)

| Declared Confidence | Recommendation Count | Mean Dimension Coverage | Mean Fit Score | Synthetic Relevance Rate (`rel >= 2`) |
| --- | ---: | ---: | ---: | ---: |
| **High** | 75 | 100.0% | 91.4 / 100 | **66.7%** |
| **Medium** | 72 | 78.5% | 79.6 / 100 | **34.7%** |
| **Low** | 113 | 56.3% | 76.4 / 100 | **23.9%** |

Calibration is strictly monotonic across all three tiers (`66.7% > 34.7% > 23.9%`).

---

### A.6 Explanation Factual-Grounding Audit

- **Audited Recommendations:** `310` (Mode A clean, Mode A masked, Mode A contradictory, Mode B reference discovery)
- **Checked Numeric & Entity Claims:** `1,256`
- **Numeric Value Mismatches (`|claimed - actual| > 0.015`):** `0`
- **Missing-Dimension Leaks into Matched/Differing Claims:** `0`
- **Ungrounded Preference Claims:** `0`
- **Ungrounded Reference Claims:** `0`
- **Grounded Claim Rate:** **`100.00%`**

---

### A.7 Limitations of Tier 1 Synthetic Results
1. Synthetic benchmark scores are noise-free by construction; real film ratings/estimates exhibit human subjectivity, cross-cultural variance, and non-linear taste preferences not captured by weighted RMS distance.
2. Synthetic results verify **engine correctness and comparative mechanics**, **not** whether real viewers agree with the underlying 12-dimension model or enjoy the resulting real-film recommendations.

---

## Section B — Local Real-Catalogue Structural Diagnostics (Non-Relevance Check)

Inspected on 2026-12-08 against local gitignored development snapshot (`data/cache/moviedive-snapshot.json`, `1,500` of `12,926` films; `showdive-snapshot.json`, `500` of `9,903` series):
- **Score Completeness:** `0` missing scores across `18,000` MovieDive film cells and `6,000` ShowDive series cells.
- **Entity Linking Readiness:** `1,497 / 1,500` films (`99.8%`) and `500 / 500` series (`100%`) carry exact English Wikipedia URLs, enabling deterministic 1-to-1 Wikidata CC0 enrichment.
- **Verified Metadata Gap:** Non-remake titles in MovieDive `/items` do **not** include release years in the title string; remake titles use `(YYYY version)` (e.g., `Suspiria (2018 version)`), which was fixed in [`apps/server/src/providers/mooremetrics.ts`](../apps/server/src/providers/mooremetrics.ts) during PR #45 hardening. Full release years require Wikidata CC0 / TMDB enrichment.
- **Full-Scale Engine Latency (`N = 12,926` films, benchmarked after PR #45 two-phase scoring optimization):**
  - Mode A (6 weighted dimensions): **`48.65 ms`** (improved 9.4× from `459.66 ms`)
  - Mode B (10 reference films): **`101.83 ms`** (improved 39.1× from `3,981.89 ms`)
  - Focal Graph (`16` neighbors + cross-links): **`51.52 ms`** (improved 8.3× from `427.61 ms`)

---

## Section C — Tier 2: Blinded Human Relevance Evaluation (**PENDING**)

| Field | Recorded Value |
| --- | --- |
| **Status** | **`PENDING_HUMAN_COLLECTION`** |
| **Completed Human Judgements** | **`0`** |
| **Independent Raters Participating** | **`0`** |
| **Queries Judged** | **`0`** |
| **FILMANIA 12D Human Acceptance Rate** | *Pending* |
| **Genre-Only Baseline Human Acceptance Rate** | *Pending* |
| **FILMANIA 12D Human NDCG@10** | *Pending* |
| **Genre-Only Baseline Human NDCG@10** | *Pending* |
| **Inter-Rater Reliability (Cohen's $\kappa$)** | *Pending* |
| **Blocking Dependency** | Issue `#14` (Data Licensing Route A or Route B clearance for real-film corpus) + rater recruitment (Issue `#28`) |

---

## Section D — Tier 3: Real User Observation (**PENDING**)

| Field | Recorded Value |
| --- | --- |
| **Status** | **`PENDING_FIELDWORK`** |
| **Participants Observed** | **`0 / 10–15`** |
| **Observed Recommendation Acceptance** | *Pending* |
| **Observed Dismissal & Undo Rate** | *Pending* |
| **Linked Plan & Ledger** | [`docs/USER_VALIDATION_PLAN.md`](./USER_VALIDATION_PLAN.md), [`docs/USER_VALIDATION_FINDINGS.md`](./USER_VALIDATION_FINDINGS.md) |
