# Verified Dimensions & Data Sources

**Verified date:** 2026-12-08  
**Tracks:** Issue [#9](https://github.com/zakshub/filmania/issues/9), Issue [#13](https://github.com/zakshub/filmania/issues/13), Owner Gate [#14](https://github.com/zakshub/filmania/issues/14)

## 1. Verified Twelve Film Dimensions (MovieDive Baseline)

Verified directly from the official public endpoint `GET https://www.mooremetrics.com/wp-json/mooremetrics/v1/domains/moviedive/characteristics` and https://moviedive.org/ on **2026-12-08**.

- **Scale:** `-4` to `+4` on every dimension.
- **Distribution semantics:** `0.00` is the scale midpoint, **not** the catalogue mean. FILMANIA renders a live 16-bin distribution histogram behind every slider so users see the actual catalogue spread.
- **Missing values:** `null` indicates an unknown/unrated score and is strictly distinct from `0.00`.
- **Methodology disclosure (observed on https://moviedive.org/):** Each of the 12,947 films was rated on a standardized questionnaire about story, tone, and audience by language models with web search, then condensed via a psychometric model into twelve scales. Ratings are **model-generated estimates, not editorial reviews**.

| # | Stable Key | Verified Display Name | `-4` Pole | `+4` Pole | Default On | Verified Description |
|---:|---|---|---|---|---|---|
| 1 | `scifi` | Sci-fi | No sci-fi | Pure sci-fi | Yes | Science fiction: the future, space, and technology that does not exist yet. |
| 2 | `intellectual` | Intellectual | Easy watching | Demanding | Yes | How much the film asks of you: ideas, ambiguity, and slow burns. |
| 3 | `romance` | Romance | No romance | Love story | Yes | How central a love story is. |
| 4 | `action_and_battle` | Action and battle | Quiet | Non-stop action | No | Fights, chases, battles, and spectacle. |
| 5 | `horror` | Horror | Not scary | Terrifying | No | Fear, dread, and things that go bump in the night. |
| 6 | `child_suitability` | Suitable for children | Adults only | Family-friendly | No | Whether the whole family can watch. |
| 7 | `criminal_intrigue` | Criminal intrigue | No crime | Crime story | No | Heists, cons, detectives, and the underworld. |
| 8 | `debauchery` | Debauchery | Wholesome | Debauched | No | Sex, drugs, and general excess. |
| 9 | `us_minority_representation` | U.S. minority representation | Less | More | No | How prominently U.S. minority communities and their stories feature. |
| 10 | `water_and_scenery_focus` | Water and scenery | Indoors | Scenic | No | Oceans, landscapes, and the natural world on screen. |
| 11 | `cult_following` | Cult following | Mainstream | Cult classic | No | Films with a devoted, offbeat fan base. |
| 12 | `music_focus` | Music | Not musical | All about music | No | Musicals, concerts, and films built around music. |

## 2. Verified Twelve Television Series Dimensions (ShowDive Domain)

Verified from https://www.mooremetrics.com/api-docs/ on **2026-12-08**. FILMANIA stores `domain: 'film' | 'series'` separately and rejects cross-domain comparisons so incompatible scales are never mixed:

1. `critical_acclaim` (Panned ↔ Acclaimed)
2. `child_suitability` (Adults only ↔ Family-friendly)
3. `sci_fi_elements` (No sci-fi ↔ Pure sci-fi)
4. `fantasy_elements` (No fantasy ↔ Fantasy)
5. `action_and_adventure` (Quiet ↔ Action-packed)
6. `crime_focus` (No crime ↔ Crime story)
7. `comedy` (Serious ↔ Comedy)
8. `animation_and_cgi` (Live action ↔ Animated)
9. `documentary_realism` (Fiction ↔ Documentary)
10. `asian_influence` (Less ↔ More)
11. `feminist_elements` (Less ↔ More)
12. `us_minority_representation` (Less ↔ More)

## 3. Provider Licensing & Reuse Audit

| Provider | Checked URL(s) | Free / Public Access | Key Licensing & Attribution Constraints | FILMANIA Compliance Posture |
|---|---|---|---|---|
| **MooreMetrics Dive API v2.0.0** | https://www.mooremetrics.com/api-docs/ <br> https://www.mooremetrics.com/terms/ <br> https://www.mooremetrics.com/api-access-memberships/ | Unauthenticated `/domains`, `/characteristics`, `/items` (~60 req/min); keyed `/recommend`, `/recommend-by-preferences`, `/correlation` (Free: 100/mo; Basic: $5/mo 5k; Pro: $50/mo 100k). | Terms (effective Dec 2, 2024) state services are for **personal, non-commercial use unless otherwise specified**, prohibit automated scraping without written permission, and prohibit reproducing/distributing/creating derivative works from data compilations without prior written permission. | **Never commit MooreMetrics data to git.** Local dev snapshot sync (`npm run sync:catalog`) writes only to gitignored `data/cache/` via the official public API with polite throttling. **Public/commercial launch is blocked on written permission (Issue #14).** |
| **TMDB API v3** | https://developer.themoviedb.org/docs/faq <br> https://www.themoviedb.org/api-terms-of-use | Free non-commercial key. | Requires mandatory attribution (`"This product uses the TMDB API but is not endorsed or certified by TMDB."`) + approved logo; max 6-month cache; **commercial use and ML training require a separate commercial license**. | Optional `TmdbMetadataAdapter`, completely inactive unless `TMDB_API_KEY` is provided. FILMANIA never fabricates posters; Film Fingerprint Glyphs serve as primary visual identity. |
| **Wikidata** | https://www.wikidata.org/wiki/Wikidata:Licensing | Public SPARQL / dump. | **CC0 1.0 Public Domain Dedication** — commercially reusable with zero royalties for factual film metadata (titles, release years, directors, runtime, external IDs). | Primary candidate for commercial metadata enrichment if FILMANIA moves to a commercial deployment. |
| **IMDb Datasets** | https://help.imdb.com/article/imdb/general-information/can-i-use-imdb-data-in-my-software/G5JTRESSHJBBHTGX | Daily TSV dumps. | Strictly **personal and non-commercial use**; cannot republish or build an online database; commercial access via AWS Data Exchange contract only. | **Rejected** for FILMANIA catalogue storage. |
| **JustWatch** | https://media.justwatch.com/content-insights | Commercial partner API only. | Unofficial scrapers violate terms; streaming availability is explicitly out of scope for v0.1.0. | Deferred; no scraping permitted. |

## 4. Owner Decision Gate (Issue #14)

Before deploying FILMANIA publicly or commercially with real MovieDive scores:
1. Obtain written permission from Philadelphia Psychometric Matching LLC (`mooremetrics@gmail.com` / `reductionist@gmail.com`) covering server-side caching of `/items`, displaying scores with attribution, computing FILMANIA neighborhood graphs, and intended commercial/non-commercial scope; OR
2. Activate an independent open scoring pipeline anchored on Wikidata (CC0) + openly licensed synopsis/metadata + audited transparent rubric scoring.
