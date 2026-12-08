# Product Requirements

## Scope and terminology

Product name: FILMANIA.

Reference product: MovieDive.

The twelve dimensions are a reference baseline. Their exact labels, descriptions, score ranges and distributions must be verified from legitimate accessible source material before implementation. Do not fabricate them.

## P0 — Core discovery

### FR-001 Describe what you want
Users can select relevant dimensions, enable or disable them, and express preference direction and intensity using understandable controls.

Acceptance:
- Each active dimension has a documented meaning and scale.
- Disabled dimensions do not affect ranking.
- Neutral and missing values are handled distinctly.
- The interface explains the scale.
- User input is retained while navigating results.

### FR-002 Start from films you like
Users can search and select one or more reference films.

Acceptance:
- Search results identify films unambiguously.
- Multiple reference films can be combined.
- Users can remove or replace references.
- The system explains how reference films contribute to results.

### FR-003 Ranked recommendations
Return a ranked set of eligible films.

Acceptance:
- Ranking is deterministic for identical inputs and data version.
- Exclusion rules are respected.
- Similarity scores are not presented with false precision.
- Missing data is accounted for.
- Results have a useful empty and insufficient-data state.

### FR-004 Recommendation explanations
Every result includes a concise explanation grounded in available feature data.

Acceptance:
- Explanations identify strongest contributing dimensions or shared reference characteristics.
- Unknown data is not described as a match.
- Editorial interpretation is labelled separately from computed similarity.

### FR-005 Film relationship graph
Users can explore a network of related films.

Acceptance:
- Nodes represent identifiable film records.
- Edges represent computed relationships with documented semantics.
- Edge weight has a consistent visual meaning.
- Nodes can be dragged with pointer and touch.
- Motion is stable and controllable.
- Selection opens film details and can recenter discovery.
- Keyboard and reduced-motion alternatives exist.

## P1 — Personal taste

### FR-006 Personal library
Users can save, mark watched, rate and organize films.

### FR-007 Taste feedback
Users can like, dislike, dismiss or save recommendations. Feedback must be distinct from watch status.

### FR-008 Taste history
Store dated preference snapshots or events so change over time can be inspected.

### FR-009 Film comparison
Compare two or more films across verified dimensions and show missing data.

## P2 — Contextual discovery

### FR-010 Contextual taste profiles
Allow users to express situational intent, such as available time or desired viewing experience. Do not infer time-of-day preferences without user feedback.

### FR-011 Television support
Extend content types to series and seasons when data quality and product scope permit.

## Non-functional requirements

- Responsive layouts for mobile, tablet and desktop.
- Accessible keyboard operation and semantic controls.
- Reduced motion support.
- Secure authentication and authorization if accounts are implemented.
- User data isolation.
- No API secrets in source control.
- Observable errors and useful empty states.
- Graph performance measured on representative devices and graph sizes.
- Recommendation calculations testable independently.
- Data provenance retained.
- External data licensing and attribution requirements respected.

## Out of scope unless approved

Streaming playback, piracy links, scraping restricted catalogues, public social feeds, user-to-user messaging and opaque AI generated film scores.
