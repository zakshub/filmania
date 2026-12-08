# FILMANIA — Recommendation Quality Evaluation Plan

- **Version:** 1.0.0 (`2026-12-08`)
- **Scope:** Mode A (Preference-Based Discovery) & Mode B (Reference-Film Discovery) across `@filmania/engine` (`filmania-v1.0.0`).
- **Companion Artifacts:**
  - Reproducible evaluation harness: [`packages/engine/eval/run-evaluation.ts`](../packages/engine/eval/run-evaluation.ts) (`npm run eval:recommend`)
  - Synthetic offline benchmark dataset: [`packages/engine/eval/benchmark-dataset.ts`](../packages/engine/eval/benchmark-dataset.ts)
  - Human judgement ingestion template: [`packages/engine/eval/human-judgements.template.json`](../packages/engine/eval/human-judgements.template.json)
  - Published results ledger: [`docs/RECOMMENDATION_EVALUATION_RESULTS.md`](./RECOMMENDATION_EVALUATION_RESULTS.md)
  - GitHub Issue: `#28`

---

## 1. Purpose & Epistemic Separation Rules

Evaluating a multidimensional discovery engine requires proving **two distinct things**:
1. **Algorithmic Integrity (Offline Automated Testing):** Does the engine rank, degrade under missing data, flag contradictory queries, calibrate confidence, and ground every explanation claim accurately without fabricating numbers?
2. **Discovery Value & Relevance (Human Evaluation & User Observation):** Do real film viewers judge FILMANIA's 12-dimension recommendations to be meaningfully better, more insightful, and more acceptable than conventional genre-based discovery?

**Strict Separation Policy (Zero Fabrication Rule):**
- **Tier 1 — Automated Synthetic Benchmark:** Deterministic regression and ablation over 48 labelled synthetic archetype films. Useful for comparing ranking behavior, strategy trade-offs, missing-data degradation, and factual explanation grounding. **Never cited as proof of real-world recommendation quality.**
- **Tier 2 — Blinded Human Relevance Evaluation:** Structured multi-rater relevance judgements over real films (requires cleared licensed or independent dataset first). Must report exact judge count, query count, and inter-rater reliability (Cohen's $\kappa$).
- **Tier 3 — Real User Observation:** Observed acceptance, watchlist/save actions, and dismissal rates during moderated usability testing (`docs/USER_VALIDATION_PLAN.md`) and controlled beta telemetry (`docs/BETA_RELEASE_PLAN.md`).

---

## 2. Core Research Questions

1. **RQ1 (Added Value of 12 Dimensions):** On nuanced experiential intents where films share conventional genres (e.g., quiet contemplative sci-fi vs. blockbuster sci-fi action; elevated coastal folk horror vs. slasher excess), does 12-dimension discovery achieve materially higher `NDCG@5`, `NDCG@10`, `Precision@5`, and user acceptance than a conventional genre-only baseline?
2. **RQ2 (Mode B Aggregation Strategy):** Across cohesive vs. eclectic multi-film reference sets, how do `mean-similarity` (default), `centroid`, and `max-similarity` compare on relevance, cluster coverage, and intra-list diversity?
3. **RQ3 (Missing-Data Resilience):** As dimension score missingness increases from `0%` to `75%`, does the engine degrade gracefully without imputing zeros, filter insufficient titles predictably, and downgrade confidence monotonically?
4. **RQ4 (Contradictory Preferences):** When users specify mutually opposed extremes (e.g., high `child_suitability` + high `horror` + high `debauchery`), does the engine avoid overclaiming `high` confidence, disclose every dimensional tension, and emit an explicit compromise notice?
5. **RQ5 (Explanation Truthfulness & Comprehension):** Are 100% of numeric scores, matched/differing claims, active weights, and reference links factually grounded in underlying data, and do human judges rate explanations as accurate and clear?

---

## 3. Dataset Specifications

### 3.1 Tier 1 — Automated Synthetic Offline Benchmark (Implemented Now)
- **File:** [`packages/engine/eval/benchmark-dataset.ts`](../packages/engine/eval/benchmark-dataset.ts)
- **Size:** 48 synthetic films spanning 16 distinct experiential archetypes (3 films per archetype), explicitly marked `synthetic: true` (zero third-party copied data).
- **Genre Overlap Design:** Contrasting archetypes deliberately share realistic TMDB-style genre combinations (e.g., `Sci-Fi + Drama` covers both quiet contemplative sci-fi and action space opera; `Horror + Thriller + Drama` covers both elevated folk horror and slasher excess; `Romance + Drama` covers both contemplative coastal romance and light crowdpleasing rom-com; `Musical + Drama` covers both soulful romantic melodrama and punk cult excess) so the genre baseline faces the exact ambiguity encountered in real catalogues.
- **Query Suites:**
  - **12 Mode A Intents** with weighted 12D targets, equivalent genre queries, and graded rubric relevance (`0..3`).
  - **10 Mode B Reference Scenarios** (4 cohesive 2-film sets, 4 bridgeable eclectic 2-film sets, 2 opposite-pole eclectic 2-film sets).
  - **4 Contradictory Preference Stress Cases.**

### 3.2 Tier 2 — Real-Film Human Evaluation Corpus (Pending Licensing Clearance)
Once **Route A** (written MooreMetrics + TMDB licenses) or **Route B** (independent FILMANIA 12D pipeline) is active:
- **Catalogue Pool:** Minimum `1,500`–`12,926` legally cleared real films spanning at least 6 decades, international + US cinema, mainstream + cult + family + documentary/indie titles.
- **Query Set:**
  - **20 Mode A Discovery Intents** authored independently of any single film's exact score vector (covering mainstream, niche, mood-driven, family-constraint, and cross-genre intents).
  - **15 Mode B Reference Sets** (8 cohesive 1–3 film sets, 7 eclectic 2–4 film sets spanning distinct genres/eras).
- **Baseline Comparator:**
  - **Conventional Genre + Popularity/Recency Baseline:** Matches requested genres (Mode A) or reference films' Jaccard genre overlap (Mode B), ranked by release year/popularity tie-breaking — mirroring conventional streaming catalogue filters.

---

## 4. Blinded Human Relevance Judgement Protocol (Tier 2)

### 4.1 Rater Recruitment & Blinding
- **Panel Size:** Minimum **5–6 film-literate raters** (diverse tastes; at least **2 independent raters per query-item pair** to enable inter-rater reliability calculation).
- **Blinding:** Top-10 results from **FILMANIA 12D** and **Genre-Only Baseline** (and for Mode B, `mean-similarity` vs. `centroid` vs. `max-similarity`) are pooled, deduplicated, and randomized into an unlabelled judging queue (`System A` / `System B` labels hidden).
- **Information Shown to Raters:** Film title, release year, director, neutral synopsis, and (in a separate second pass) FILMANIA's explanation text so explanation quality is judged without biasing base film relevance.

### 4.2 Grading Rubric
Each `(query, film)` pair is graded on a 4-point relevance scale plus binary acceptance:
- **`3` (Highly Relevant):** Strong, insightful match to the stated experience/references; captures subtle tone and pacing, not just surface genre.
- **`2` (Relevant):** Solid match that fits most criteria with minor acceptable differences.
- **`1` (Marginally Relevant):** Surface overlap (e.g., same broad genre) but misses key experiential constraints.
- **`0` (Not Relevant):** Poor match or directly contradicts key preferences.
- **`wouldWatch` (`true` / `false`):** Binary recommendation acceptance ("Given this prompt, would you seriously consider watching or saving this film?").
- **`explanationAccuracy` (`1..5`, Pass 2 on FILMANIA results only):** Does the explanation accurately describe why this film fits or differs, without misleading claims?

### 4.3 Metrics & Go/No-Go Release Thresholds

| Metric | Formula / Definition | Tier 1 (Synthetic) Target | Tier 2 (Human Evaluation) Beta Gate |
| --- | --- | --- | --- |
| **NDCG@5 / NDCG@10** | Standard $\sum (2^{rel}-1)/\log_2(i+2)$ normalized by IDCG | 12D > Genre Baseline | 12D $\ge$ Genre Baseline `+0.08` (statistically verified via paired bootstrap $p < 0.05$) |
| **Precision@5** | Fraction of top-5 with relevance $\ge 2$ | 12D > Genre Baseline | $\ge 0.65$ and strictly above Genre Baseline |
| **MRR** | Mean Reciprocal Rank of first item with relevance $\ge 2$ | $\ge 0.90$ | $\ge 0.75$ |
| **Acceptance Rate** | Mean `wouldWatch == true` across top-5 | N/A (human only) | $\ge 55\%$ overall and $> +10\text{pp}$ vs. Genre Baseline |
| **Inter-Rater Agreement** | Binary relevance Cohen's $\kappa$ across paired raters | N/A (human only) | $\kappa \ge 0.60$ (substantial agreement) before trusting scores |
| **Explanation Grounding** | Automated audit of every claimed score, missing key, preference, reference | **`100.00%` (0 violations)** | `100.00%` automated + mean human accuracy $\ge 4.0 / 5.0$ |
| **Confidence Calibration** | Monotonic relevance & fit across `high > medium > low`; `0` High conf on contradictory queries | Strictly monotonic, `0` High on contradictions | Strictly monotonic across judged relevance bins |
| **Missing-Data Guard** | Monotonic omission rise and zero imputed-zero leaks at 25/50/75% masking | 0 missing-dimension leaks; NDCG@5 at 25% masking $\ge 0.85$ | Verified on live sparse subset |

---

## 5. Reproducible Execution Procedure

1. **Run Offline Automated Benchmark:**
   ```bash
   npm run eval:recommend
   ```
   For machine-readable JSON output:
   ```bash
   npm run eval:recommend -- --json
   ```
2. **Score Blinded Human Judgements (Once Collected):**
   - Copy [`packages/engine/eval/human-judgements.template.json`](../packages/engine/eval/human-judgements.template.json) to `packages/engine/eval/human-judgements.json` and populate real rater records.
   - Re-run `npm run eval:recommend`; the script automatically detects `human-judgements.json` and computes `filmaniaAcceptanceRate`, `baselineAcceptanceRate`, `filmaniaNdcgAt10`, `baselineNdcgAt10`, and `interRaterCohensKappa`.
   - Record raw results and date in [`docs/RECOMMENDATION_EVALUATION_RESULTS.md`](./RECOMMENDATION_EVALUATION_RESULTS.md).
3. **Regression Protection in CI:**
   - [`packages/engine/test/evaluation.test.ts`](../packages/engine/test/evaluation.test.ts) runs inside `npm run test` on every PR, enforcing `0` explanation grounding violations, `0` High-confidence overclaims on contradictory queries, monotonic missing-data guard behavior, and `12D > Genre Baseline` on the offline benchmark.
