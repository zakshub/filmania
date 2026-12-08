# FILMANIA — User Validation Findings, Expert UX Review & Prioritized Improvement Backlog

- **Updated:** 2026-12-08
- **Programme Reference:** [`docs/USER_VALIDATION_PLAN.md`](./USER_VALIDATION_PLAN.md)
- **UX & Visual Intelligence Sources:**
  - `zakshub/designer` (Sentinel Designer Brain: `SENTINEL.md`, `constitution/review-and-quality.md`, `constitution/originality-policy.md`)
  - `zakshub/studio` (Studio imagery & visual production doctrine: `SKILL.md`, `qc/forensic-reality-qc.md`)

---

## 1. Real User Validation Fieldwork Status Ledger (**PENDING**)

> [!CAUTION]
> **Zero Participant Sessions Have Been Conducted Yet.**
> To preserve scientific and product honesty, this ledger contains **no simulated participant quotes, no invented completion percentages, and no fabricated usability findings**. Every metric below will be populated strictly from observed participant sessions conducted under [`docs/USER_VALIDATION_PLAN.md`](./USER_VALIDATION_PLAN.md).

| Validation Metric | Target (`N = 10–15`) | Observed Value | Evidence Status |
| --- | --- | :---: | --- |
| Participants completed (Desktop / Mobile / AT) | 10–15 (60% Desktop / 40% Mobile + AT) | **0** | `PENDING_FIELDWORK` |
| Unassisted completion — Mode A Discovery | $\ge 80\%$ | *Not measured* | `PENDING_FIELDWORK` |
| Unassisted completion — Mode B References | $\ge 80\%$ | *Not measured* | `PENDING_FIELDWORK` |
| Unassisted completion — Physics Graph | $\ge 80\%$ | *Not measured* | `PENDING_FIELDWORK` |
| Unassisted completion — Film Comparison | $\ge 80\%$ | *Not measured* | `PENDING_FIELDWORK` |
| Unassisted completion — Personal Library | $\ge 80\%$ | *Not measured* | `PENDING_FIELDWORK` |
| Unassisted completion — Taste Profile | $\ge 80\%$ | *Not measured* | `PENDING_FIELDWORK` |
| Saved Viewing Contexts recurring utility verdict | $\ge 35\%$ concrete reuse intent | *Not measured* | `PENDING_FIELDWORK` |
| Mode A Top-5 Recommendation Acceptance | $\ge 55\%$ | *Not measured* | `PENDING_FIELDWORK` |
| Mode B Top-5 Recommendation Acceptance | $\ge 55\%$ | *Not measured* | `PENDING_FIELDWORK` |
| Explanation Comprehension Accuracy | $\ge 80\%$ | *Not measured* | `PENDING_FIELDWORK` |
| Graph Added-Value Rate over Ranked List | $\ge 60\%$ | *Not measured* | `PENDING_FIELDWORK` |
| Blocking Prerequisite | Issue `#14` (Licensed/Independent Real Film Corpus) | **Blocked** | Required before real-film relevance testing |

---

## 2. Expert Product & UX Review (Clearly Separated from User Study)

In accordance with `zakshub/designer` (`constitution/review-and-quality.md` — distinguishing *observation vs. interpretation* and treating design recommendations as *context-sensitive hypotheses, not universal prescriptions*) and `zakshub/studio` (`SKILL.md` — physical causality, source authority, and private-methodology boundaries), we audited the live FILMANIA implementation across desktop (`1440×900`) and mobile (`393×852`) viewports and source code.

### 2.1 Assessment Across Canonical Review Dimensions

| UX / Product Area | Observed Evidence in Current App | Strengths | Weaknesses / Open Hypotheses to Test With Users |
| --- | --- | --- | --- |
| **1. Discovery Clarity** | [`DiscoverView.tsx`](../apps/web/src/components/DiscoverView.tsx) exposes two prominent tabs (`Describe what you want` and `Start from films you like`), 6 curated film presets, and debounced live results. | Zero chatbot chrome; instant feedback; clean separation of disabled vs. active dimensions; explicit provenance strip. | **Hypothesis H1:** Casual viewers may not immediately grasp that `0` on the `-4..+4` scale is *not* the catalogue average despite the inline histogram sparklines. Validate comprehension unassisted in Scenario 1. |
| **2. Information Architecture** | 5 top-level routes (`Discover`, `Explore Graph`, `Compare`, `My Library`, `Taste Profile`) + `Films`/`Series` domain toggle + `Projection Room`/`Archival Programme` theme toggle + slide-over `FilmDetailDrawer`. | Coherent cinema-editorial mental model; zero generic SaaS dashboards or purple AI gradients (passes `zakshub/designer` originality policy); URL state persistence added in PR #45 hardening. | **Hypothesis H2:** Switching `Films` ↔ `Series` resets active discovery state cleanly, which is correct mathematically (separate 12D spaces), but users may expect an inline confirmation or brief notice explaining why the 12 dimensions changed. |
| **3. Twelve-Dimensional Visualization** | Bipolar `-4..+4` range controls with inline catalogue distribution sparklines (`histograms`) and `1× / 2× / 3×` weight selectors. | Honest, non-misleading bipolar scale with real distribution bars; disabled dimensions visually recede and mathematically contribute `0`. | **Observed Friction:** Showing all 12 sliders in a single stacked column requires substantial vertical scrolling on `393px` mobile before reaching the ranked results below. Needs a mobile sticky "Jump to Results (N)" anchor or collapsible "Inactive Dimensions (9)" fold. |
| **4. Film Fingerprint Glyph** | [`FilmFingerprint.tsx`](../apps/web/src/components/FilmFingerprint.tsx) renders a 12-spoke radial SVG signature with pole coloring (`--accent` warm amber vs. `--cool` ice slate) and dotted spokes for missing scores. | Distinct, ownable visual identity that also acts as a graceful zero-poster typographic/geometric emblem; carries dynamic `aria-label` summarizing top 3 dimensions + missing count. | **Hypothesis H3:** First-time users may view the radial glyph as decorative unless a concise hover/legend tooltip maps spoke positions to the 12 axes inside the Detail Drawer and Compare header. |
| **5. Physics Graph Interaction** | [`PhysicsGraph.tsx`](../apps/web/src/components/PhysicsGraph.tsx) + [`physics.ts`](../apps/web/src/graph/physics.ts): 60fps HTML5 Canvas (`16.9ms` desktop / `17.1ms` mobile measured), genuine Velocity-Verlet spring/repulsion/collision physics, drag inertia, zoom/pan, Reduced Motion toggle, Accessible Table view, and roving arrow-key rail (fixed in PR #45 hardening). | Genuine tactile feel (`dragDisp > 120px` verified in E2E); smooth re-centering; meaningful edge tooltips naming shared & diverging dimensions. | **Observed Friction:** On touchscreens (`393px`), dragging a node near the bottom edge can compete with browser scroll or mobile bottom nav; edge labels appear only after node/edge selection. Test whether users discover drag & zoom without a subtle one-line onboarding cue (*"Drag nodes · Scroll/pinch to zoom · Click to inspect"*). |
| **6. Recommendation Explanations** | [`DiscoverView.tsx`](../apps/web/src/components/DiscoverView.tsx) shows match chips inline and an expandable `Why it matches` drawer with `Influencing preferences`, `Differing dimensions`, `Missing dimensions`, `Reference contributions`, and calibrated `Confidence` + reason. | **100.00% factually grounded** across `1,256` audited claims; surfaces trade-offs and contradictory-preference compromises transparently (aligned with `zakshub/designer` *"preserve uncertainty and dissent"*). | **Hypothesis H4:** `Why it matches` is collapsed by default to keep lists scannable; test whether users open it organically or need a 1-line inline trade-off indicator when `differingDimensions.length > 0` or `confidence !== 'high'`. |
| **7. Film Comparison** | [`CompareView.tsx`](../apps/web/src/components/CompareView.tsx) supports 2–4 titles with Strongest Agreements, Biggest Contrasts, full 12-dimension bipolar spectrum rail with color-coded dots, and pairwise closeness matrix. | High analytical clarity without clutter; clearly marks missing scores rather than collapsing them to zero. | **Observed Friction:** When two compared films share nearly identical scores on a row, dots overlap slightly on the spectrum rail without vertical jitter or numeric hover readout. Add subtle staggered offsets or accessible inline numeric readouts on narrow widths. |
| **8. Personal Library Ergonomics** | [`LibraryView.tsx`](../apps/web/src/components/LibraryView.tsx) cleanly separates Watchlist, Watched, Ratings & Reactions, Saved Discoveries, Collections (create/rename/delete/remove), and Dismissed, with undoable toasts. | Clean distinction between every personal state; timestamped event sourcing allows non-destructive undo and full transparency. | **Observed Friction:** Adding a film to a custom Collection is currently only reachable via `FilmDetailDrawer`, not directly from result rows or Library cards. Test whether users expect a quick `+ Collection` action on Library items. |
| **9. Taste Profile Comprehensibility** | [`TasteProfileView.tsx`](../apps/web/src/components/TasteProfileView.tsx) plots Enduring (180-day) vs. Recent Drift (21-day) markers, Monthly Taste Timeline (added in PR #45 hardening), Saved Contexts, Signal Ledger, Export JSON, and Erase All Data. | Exemplary transparency and user agency (individual signal deletion, full JSON export, two-step full erase). | **Hypothesis H5:** Users may not understand "180-day half-life" jargon. Consider testing plain-language subtitles (*"Long-term taste"* vs. *"Last few weeks"*) while keeping exact half-life math in an expandable methodology note. |
| **10. Artwork, Provenance & Visual Craft (`zakshub/studio` Review)** | Dual cinema-editorial themes (`Projection Room` dark & `Archival Programme` light), Playfair Display + Inter + JetBrains Mono, strict contrast (`0` axe-core WCAG 2.2 AA violations). | High typographic poise; passes `zakshub/studio` source-authority discipline (never scrapes unlicensed posters or fabricates artwork provenance; degrades cleanly to Film Fingerprint plates). | **Observed Gap:** Real MovieDive catalogue lacks posters and non-remake release years until Wikidata CC0 + TMDB commercial licensing (or Route B) lands. Ensure poster slots enforce consistent `2:3` aspect ratio with clean tonal grading and mandatory source attribution (`posterAttribution`) once licensed artwork is enabled. |

---

## 3. Prioritized Improvement Backlog

Every item clearly tags its **Evidence Basis** so heuristic ideas are never confused with verified defects or empirical user-study findings.

| Priority | Item | Evidence Basis | Target Phase | Linked Issue |
| :---: | --- | --- | --- | --- |
| **P0 (Blocker)** | Clear real-film licensing (Route A written MooreMetrics+TMDB agreements OR Route B independent CC0 + calibrated scoring pipeline) | Verified Legal Blocker | Pre-Beta | `#14` + new Licensing Execution issue |
| **P0 (Blocker)** | Enrich missing non-remake `releaseYear`, director, synopsis & canonical IDs via Wikidata CC0 (`wikipediaUrl` -> QID) | Verified Data Audit Defect (`data/cache/moviedive-snapshot.json`) | Pre-Beta | New Wikidata Enrichment issue |
| **P0 (Blocker)** | Complete Blinded Human Relevance Evaluation (`N >= 5` raters, Cohen's $\kappa \ge 0.60$) & 10–15 Participant Usability Study | Required Validation Gate | Pre-Beta | `#28` + new User Validation issue |
| **P1 (High)** | Mobile `DiscoverView`: collapse inactive dimensions by default on `< 768px` and add a sticky `"Jump to N results"` chip so mobile users reach recommendations without scrolling past 12 sliders | Expert UX Review (Mobile 393px inspection) | Post-PR #45 / Alpha | New UX Polish issue |
| **P1 (High)** | Graph canvas: add subtle dismissible interaction hint (*"Drag nodes · Pinch/scroll to zoom · Select node or link to inspect"*) and verify touch-scroll vs. node-drag conflict on real iOS/Android devices | Expert UX Review + Mobile Ergonomics | Alpha | New UX Polish issue |
| **P1 (High)** | `CompareView`: resolve overlapping spectrum dots when 2+ films share identical dimension scores (vertical stagger + compact numeric readout) | Expert UX Review (Visual inspection) | Alpha | New UX Polish issue |
| **P2 (Medium)** | `FilmFingerprint`: add optional legend/spoke tooltip inside `FilmDetailDrawer` and `CompareView` so new users learn the 12 radial spoke positions | Expert Hypothesis H3 (validate in Study Scenario 3) | Beta | Tracked post-study |
| **P2 (Medium)** | `TasteProfileView`: evaluate plain-language framing (*"Long-term taste"* vs. *"Recent weeks"*) alongside expandable half-life math | Expert Hypothesis H5 (validate in Study Scenario 6) | Beta | Tracked post-study |
| **P2 (Medium)** | Quick `+ Collection` picker on `LibraryView` cards (currently only in `FilmDetailDrawer`) | Expert UX Review | Beta | Tracked post-study |
| **P3 (Conditional)** | Demote Saved Viewing Contexts to an expandable drawer **if** `< 35%` of usability study participants express recurring reuse utility | Falsifiable Feature Gate (Scenario 7) | Post-Study | Pending Scenario 7 data |

### Already Remediated During PR #45 Hardening Pass (2026-12-08)
- Roving keyboard arrow navigation (`ArrowRight`/`ArrowLeft`/`ArrowUp`/`ArrowDown`/`Home`/`End`) added to `PhysicsGraph` keyboard rail.
- Inline collection renaming UI wired end-to-end (`LibraryView` + `App.tsx` + `PATCH /api/v1/me/collections/:id`).
- URL query-parameter state persistence across reload (`?view=&domain=&mode=&dims=&refs=&focal=&compare=`) implemented in `App.tsx`.
- Longitudinal monthly `profile.timeline` rendered in `TasteProfileView`.
- Confidence calibration hardened in `@filmania/engine` (`0` High-confidence overclaims on contradictory preferences).
