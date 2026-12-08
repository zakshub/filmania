# FILMANIA — Real User Validation & Usability Testing Programme (10–15 Participants)

- **Version:** 1.0.0 (`2026-12-08`)
- **Fieldwork Status:** **NOT YET STARTED (`0 / 10–15` participants conducted)**
- **Companion Findings Ledger:** [`docs/USER_VALIDATION_FINDINGS.md`](./USER_VALIDATION_FINDINGS.md)
- **Prerequisite Gate:** Clear data provenance for real films (Route A written license or Route B independent catalogue per [`docs/LICENSING_AND_DATA_STRATEGY.md`](./LICENSING_AND_DATA_STRATEGY.md)) before testing real-film recommendation relevance; usability mechanics of controls, graph physics, comparison, and library can optionally be pilot-tested with 2 internal testers on synthetic fixtures only (clearly logged as pilot mechanics, never counted as real-film relevance validation).

---

## 1. Research Objectives & Anti-Confirmation-Bias Principles

This study tests whether **real people** can understand, trust, and productively use FILMANIA's core differentiators without coaching:
1. **Experience-Based Discovery (Mode A)** — Can participants translate a nuanced mood or viewing desire into the 12-dimension controls and interpret the results?
2. **Reference-Based Discovery (Mode B)** — Can participants pick 2–3 films they love (including eclectic mixes) and understand how aggregation strategies change the results?
3. **Physics-Based Discovery Graph** — Does dragging, panning, zooming, inspecting connections, and re-centering feel genuinely useful for discovery, or merely decorative? Does the accessible table / keyboard rail work cleanly?
4. **Film Comparison** — Do side-by-side 12-dimension contrasts and pairwise closeness scores clarify why two films feel alike or different?
5. **Personal Library** — Do Watchlist, Watched, Ratings, Likes/Dislikes, Dismissals, Saved Discoveries, and Collections feel distinct and frictionless?
6. **Evolving Taste Profile** — Do participants comprehend the Enduring (180-day) vs. Recent Drift (21-day) model, monthly timeline, and data erasure controls?
7. **Saved Viewing Contexts** — Do participants find optional temporary contexts ("Late-Night Atmospheric", "Weekend Family") valuable, or unnecessary complexity?

> [!WARNING]
> **Critical Interpretation Rule:** Positive verbal compliments (*"This looks cool!"*, *"Nice dark theme!"*) are **NEVER** counted as proof of recommendation quality or usability. Only **observed task completion**, **unassisted comprehension**, **concrete film acceptance** (*"I would actually add this to my watchlist and watch it"*), **dismissal/rejection rates**, and **observed friction points** constitute valid findings.

---

## 2. Participant Recruitment & Sampling Plan (`N = 10–15`)

Recruit **12–15 participants** (minimum 10 completed valid sessions) across four distinct viewing profiles to avoid testing only film-school insiders:

| Segment | Target Count | Screening Criteria |
| --- | :---: | --- |
| **Casual / Mainstream Viewers** | 3–4 | Watches 1–3 films/month; relies on streaming homepages or friend recommendations; rarely uses Letterboxd/IMDb lists. |
| **Active Cinephiles / Discovery Seekers** | 4–5 | Watches 6+ films/month; actively hunts by tone, director, or mood; frustrated by generic streaming algorithms. |
| **Household / Co-Viewing Organizers** | 2–3 | Regularly chooses films for family, partner, or group nights (directly stresses `child_suitability`, comparison, and viewing contexts). |
| **Mobile-Primary & Accessibility Cohort** | 2–3 | Tests exclusively on a smartphone (`<= 414px` viewport), including at least **1–2 keyboard-only or screen-reader users** (supplementing the dedicated manual AT audit). |

**Device Split:** 60% Desktop (`>= 1280px`), 40% Mobile (`375px–430px` touch devices).
**Exclusion Criteria:** Anyone who helped design, code, or review FILMANIA.

---

## 3. Informed Consent & Privacy Procedure

Before every session, participants receive and sign a plain-language consent form covering:
1. **Purpose:** Evaluating usability and discovery quality of an early-stage film discovery web application.
2. **Session Scope:** 45–60 minute moderated session (live or remote screen-share) with think-aloud protocol.
3. **Recording Policy (Opt-In):** Screen + audio recording is strictly **opt-in**; participants may decline recording and participate with written moderator notes only.
4. **Data Handling & Anonymization:** All notes and transcripts are keyed only by pseudonym (`P01`–`P15`). Personal taste events entered during the test use an isolated ephemeral test session wiped immediately after the session (via FILMANIA's built-in *Erase All Personal Data* control, which also verifies the erasure UX live!).
5. **Right to Stop & Withdraw:** Participants may skip any task, pause, or withdraw at any time without penalty and request deletion of their session records within 30 days.

### Plain-Language Consent Statement (Read Aloud & Signed)
> *"You are testing FILMANIA, not being tested yourself. If something is confusing, slow, or gives bad film suggestions, that is a bug in the product — honest blunt criticism is far more valuable to us than polite praise. Your session uses a temporary anonymous profile that will be erased afterward, and your name will never appear in any report. Do you consent to participate, and do you separately consent to screen and audio recording for internal product research?"*

---

## 4. Moderated Test Scenarios (7 Core Journeys — 50 Minutes)

**Moderator Rule:** Never explain UI labels before asking the participant what they think a control means. Record first-impression comprehension *before* assisting.

### Scenario 1 — Experience-Based Discovery (Mode A, 8 min)
- **Prompt:** *"Think of a very specific kind of film mood you'd genuinely like to watch tonight — not just 'a comedy' or 'an action movie', but the feel, intensity, or atmosphere you want. Use FILMANIA to find at least two films you'd realistically watch."*
- **Observe:** Do they find presets vs. sliders? Do they understand the `-4` to `+4` pole labels (and that `0` is not necessarily average)? Do they notice disabled dimensions have zero effect? Do they adjust weights (`1×`/`2×`/`3×`)?
- **Probing Check (No Leading):** Point to a top result's closeness badge (`89% closeness`) and explanation panel. Ask: *"In your own words, why did FILMANIA suggest this film, and what does the confidence indicator mean?"*
- **Success Criteria:** Unassisted query refinement + accurate explanation comprehension + explicit verdict on each top-5 film (`Would watch` / `Already saw & fits` / `Reject — why?`).

### Scenario 2 — Reference-Based Discovery & Strategy Switch (Mode B, 7 min)
- **Prompt:** *"Pick 2 or 3 films you already love — ideally from slightly different moods or eras — and see what FILMANIA surfaces."*
- **Observe:** Search findability (especially titles without years or remakes), adding/removing reference chips, understanding of `Balanced Blend` (`mean-similarity`) vs. `Shared Centroid` vs. `Broad Union (Max)`, and whether the divergence notice helps when eclectic references are chosen.
- **Success Criteria:** Participant adds >= 2 references, inspects per-reference contributions in an explanation, and judges whether top-5 recommendations feel genuinely connected rather than generic genre matches.

### Scenario 3 — Physics-Based Cinematic Discovery Graph (10 min)
- **Prompt:** *"Open one of your discoveries in the Explore Graph. Explore around it to find a surprising connection you hadn't noticed in the list."*
- **Observe:**
  - Do participants naturally discover node dragging, spring pull, zoom/pan, and edge inspection?
  - Do they understand what the **Film Fingerprint Glyph** inside nodes represents?
  - Does re-centering on a neighbor (`Make center`) feel smooth and understandable?
  - On mobile/keyboard: test toggling **Reduced Motion** and **Accessible Table** view.
- **Critical Question:** *"Did exploring the graph show you anything useful that the ranked list didn't — or did it feel harder to read?"*

### Scenario 4 — Multidimensional Film Comparison (6 min)
- **Prompt:** *"Pick 2 or 3 films — either two recommendations you're torn between, or a favorite and a new suggestion — and compare them side by side."*
- **Observe:** Adding titles to Compare from Discover/Graph/Detail drawer, interpreting Strongest Agreements vs. Biggest Contrasts, reading the bipolar spectrum rails and pairwise closeness matrix.

### Scenario 5 — Personal Cinematic Library & Undo Ergonomics (6 min)
- **Prompt:** *"Save two films you want to watch, mark one as watched and rate it, dismiss one suggestion you dislike, save your current search for later, and create + rename a personal collection."*
- **Observe:** Clarity between Watchlist, Watched, Rating, Like/Dislike, and Dismissed; noticing the undo toast; restoring a saved discovery; renaming a collection inline without confusion.

### Scenario 6 — Evolving Taste Profile & Data Controls (6 min)
- **Prompt:** *"Open your Taste Profile. Tell me what you think this screen is showing about you and how it got that information."*
- **Observe:** Understanding Enduring (amber, 180-day) vs. Recent Drift (celadon, 21-day) markers, reading the Monthly Taste Timeline, testing *Discover from Enduring Taste*, and locating Export JSON / Delete Individual Signal / Erase All Data.

### Scenario 7 — Optional Saved Viewing Contexts (5 min — Validation Gate!)
- **Prompt:** *"Imagine you sometimes watch films alone late at night and sometimes with family on weekends. Try creating a saved viewing context and applying it in Discover."*
- **Observe:** Do participants grasp that a temporary context blends into Discover **without** rewriting enduring taste?
- **Validation Question (Falsifiable Feature Gate):** *"Would you actually create and reuse saved viewing contexts over a month, or would you just adjust sliders manually?"* (If `< 35%` express concrete recurring utility and confusion is high, demote contexts to an advanced collapsible drawer rather than prominent real estate.)

---

## 5. Quantitative & Qualitative Metrics

| Metric | Measurement Definition | Target Threshold (Pre-Beta Validation) |
| --- | --- | --- |
| **Unassisted Task Completion Rate** | % of participants completing each of Scenarios 1–6 without moderator rescue | $\ge 80\%$ per core scenario |
| **Mode A Recommendation Acceptance** | % of top-5 films rated *"Would watch / strong match"* by participant (excluding already-disliked) | $\ge 55\%$ (and superior to verbalized prior streaming experience) |
| **Mode B Recommendation Acceptance** | % of top-5 films rated *"Genuinely captures why I like those films"* | $\ge 55\%$ |
| **Explanation Comprehension Accuracy** | % of participants accurately restating matched dims, differing dims, and confidence caveat without prompting | $\ge 80\%$ |
| **12D Scale & Glyph Comprehension** | % accurately reading bipolar `-4..+4` scale and Film Fingerprint Glyph radial spokes | $\ge 75\%$ without tutorial |
| **Graph Utility Rate** | % who discover at least 1 new title or insight via graph AND report graph added value over list alone | $\ge 60\%$ (below 50% triggers graph UX redesign) |
| **Critical Usability Blockers** | Count of Severity-1 (task-blocking) UX defects encountered | `0` unresolved before Closed Beta |
| **Time to First Accepted Recommendation** | Median seconds from landing to first accepted Mode A or Mode B film | $\le 120\text{s}$ |

---

## 6. Standardized Session Observation Template

Record one completed sheet per participant (`P01`–`P15`) in a private research repository (never commit PII to Git), then aggregate anonymized totals into [`docs/USER_VALIDATION_FINDINGS.md`](./USER_VALIDATION_FINDINGS.md):

```markdown
### Session Sheet — Participant [PXX]
- **Date:** YYYY-MM-DD | **Device & Viewport:** [Desktop 1440px / Mobile 393px / AT] | **Segment:** [Casual / Cinephile / Co-Viewer / Mobile-AT]
- **Recording Consent:** [Yes / Notes Only] | **Catalogue Mode:** [Licensed Real / Route B Real]

| Scenario | Completed? (Unassisted / Assisted / Failed) | Time (s) | Top-5 Acceptance (x/5) | Friction / Confusion Observed (Quote + UI Element) | Severity (S1–S4) |
| --- | --- | ---: | ---: | --- | --- |
| 1. Mode A Discovery | | | | | |
| 2. Mode B References | | | | | |
| 3. Physics Graph | | | | | |
| 4. Film Comparison | | | | | |
| 5. Personal Library | | | | | |
| 6. Taste Profile | | | | | |
| 7. Viewing Contexts | | | | | |

- **Comprehension Checks:**
  - Explained `-4..+4` scale & `0` meaning accurately? [Yes / Partial / No]
  - Understood Film Fingerprint Glyph unprompted? [Yes / Partial / No]
  - Distinguished Enduring vs. Recent Taste Drift? [Yes / Partial / No]
  - Trusted / understood Confidence Badge? [Yes / Partial / No]
- **Rejected Recommendations Log (Film + Why Rejected):**
  1. ...
- **Key Unsolicited Breakdowns (Do NOT count generic praise as evidence):**
  - ...
- **Post-Session Data Wipe Confirmed:** [Yes — tested Erase All Data button]
```
