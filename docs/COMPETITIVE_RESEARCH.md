# Competitive Research Findings

**Date verified:** 2026-12-08  
**Tracks:** Issue [#12](https://github.com/zakshub/filmania/issues/12)

> **Research rule honored:** All findings below distinguish directly observed public behaviour from inferred implementation. FILMANIA copies no competitor identity, proprietary dataset, or layout.

## 1. MovieDive (Primary Reference Product)

- **Sources checked (2026-12-08):** https://moviedive.org/, https://www.mooremetrics.com/moviedive/, https://www.mooremetrics.com/api-docs/, https://www.mooremetrics.com/terms/
- **Confidence:** High (direct inspection of live site, API documentation, and live `/characteristics` + `/items` responses).
- **Observed behaviour:**
  - Indexes 12,947 films rated across twelve shared scales running from `-4` to `+4` (`Sci-fi`, `Intellectual`, `Romance`, `Action and battle`, `Horror`, `Suitable for children`, `Criminal intrigue`, `Debauchery`, `U.S. minority representation`, `Water and scenery`, `Cult following`, `Music`).
  - Two entry modes: *Describe what you want* (toggle individual dimensions on/off, sliders overlaid on grey distribution histograms noting `0` is not the mean) and *Start from films you like* (up to 10 titles with year disambiguation).
  - Returns top 20 matches with a `0–100` `fit` score derived from mean squared difference (`100 × (1 − √distance / 8)`) for preferences, and correlation-table summation for item similarity.
  - Renders a D3 neighbor figure showing a selected film and ~16–18 correlated neighbors with line thickness encoding correlation; clicking a title recenters the figure.
  - Explicitly discloses: *"Ratings are model-generated estimates, not reviews."*
- **Observed limitations (FILMANIA opportunities):**
  - No personal library, watchlist, watch history, ratings, dismissals, or evolving taste profile.
  - Sparse per-result explanation (shows fit/distance and optional scatter charts rather than explicit matched vs. differing dimensions, influencing weights, and confidence rationale).
  - Graph figure is primarily click-to-recenter rather than a tactile physics workspace with momentum, collision, zoom/pan, tuning, and a full WCAG 2.2 AA non-spatial table twin.
  - No side-by-side 2–4 film dimensional comparison workbench.
  - Separate sites for films (`MovieDive`) and TV (`ShowDive`) without a unified extensible data model.

## 2. Letterboxd

- **Sources checked (2026-12-08):** https://en.wikipedia.org/wiki/Letterboxd, https://support.letterboxd.com/hc/en-us
- **Confidence:** High (established public product documentation).
- **Strengths:** Gold standard for personal film logging — cleanly separates *Watchlist*, *Watched*, dated *Diary* entries, half-star ratings, hearts/likes, and curated *Lists*; strong editorial voice.
- **Limitations:** Discovery relies primarily on popularity, social feeds, lists, and broad genre/decade filters rather than continuous multidimensional taste matching or explorable similarity graphs.
- **What FILMANIA learns:** Keep *Watchlist*, *Watched*, *Rating*, *Like/Dislike*, *Dismissal*, and *Collections* strictly independent, timestamped events so taste history is faithful without requiring social feeds.

## 3. TMDB (The Movie Database)

- **Sources checked (2026-12-08):** https://developer.themoviedb.org/docs/faq, https://developer.themoviedb.org/docs/getting-started
- **Confidence:** High.
- **Role:** Metadata and artwork provider (films, TV shows, credits, posters, external IDs), not a multidimensional discovery rival.
- **Constraints:** Free for non-commercial use with mandatory attribution and 6-month cache limit; commercial use and ML training require a separate commercial license. Integrated in FILMANIA strictly behind an optional adapter (`TmdbMetadataAdapter`).

## 4. IMDb

- **Sources checked (2026-12-08):** https://help.imdb.com/article/imdb/general-information/can-i-use-imdb-data-in-my-software/G5JTRESSHJBBHTGX
- **Confidence:** High.
- **Strengths:** Universal user familiarity with canonical title/year disambiguation and rating conventions.
- **Constraints:** Free TSV datasets are strictly non-commercial and prohibit building online databases; commercial API requires AWS Data Exchange contract. Rejected as a FILMANIA catalogue source.

## 5. JustWatch

- **Sources checked (2026-12-08):** https://media.justwatch.com/content-insights
- **Confidence:** High.
- **Role:** Streaming availability aggregator. Partner API requires commercial contract; unofficial scrapers violate terms. Streaming availability remains cleanly out of scope for v0.1.0.

## 6. Synthesis: FILMANIA's Clear Differentiation

| Capability | MovieDive | Letterboxd | TMDB / IMDb | **FILMANIA** |
|---|---|---|---|---|
| 12-dimension preference tuning | Yes | No | No | **Yes (with live histograms & importance weights)** |
| Multi-reference discovery | Yes | No | Basic "More Like This" | **Yes (3 selectable blending strategies + per-ref attribution)** |
| Structured "Why it matches" evidence | Minimal | No | No | **Yes (matches, differences, influencing prefs, missing data, confidence)** |
| Interactive physics graph + a11y twin | Basic D3 click figure | No | No | **Yes (Canvas 2D spring/collision/fling physics + WCAG table twin)** |
| 2–4 film visual dimensional comparison | No | No | No | **Yes (overlaid 12-axis fingerprints + sortable contrast matrix)** |
| Independent personal library & evolving taste | No | Logging only (no 12D drift) | Watchlist/ratings | **Yes (enduring 180d vs recent 21d drift + opt-in contexts)** |
