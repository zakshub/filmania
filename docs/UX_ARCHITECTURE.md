# UX Architecture

## Experience model

FILMANIA is organized around discovery, exploration and personal taste.

Primary navigation:
1. Discover
2. Explore Graph
3. My Library
4. Taste Profile

Keep navigation concise. Search should be globally accessible.

## Information architecture

### Discover
- Describe what you want
- Start from films you like
- Preference dimensions
- Reference film selection
- Results

### Explore
- Relationship graph
- Selected film context
- Neighbouring films
- Similarity explanation
- Graph controls

### Film detail
- Title and release identity
- Poster and artwork where licensed
- Synopsis from an approved source
- Credits and metadata
- Dimension profile where available
- Why it matches
- Related films
- Save, watched and feedback actions

### My Library
- Watchlist
- Watched
- Saved collections
- Ratings and feedback
- Discovery history

### Taste Profile
- Overall taste summary
- Preference dimensions
- Taste changes over time
- Contextual profiles, if enabled
- Data and privacy controls

## Core layout principles

- The discovery task is the primary content, not a dashboard of metrics.
- The graph receives sufficient space to be explored.
- Controls remain understandable and do not overwhelm the result.
- Details progressively disclose rather than crowd the first view.
- Film artwork is used only where source and usage rights permit.
- Desktop and mobile may use different interaction patterns while preserving the same mental model.

## Responsive behaviour

Desktop:
- Editorial navigation and broad discovery canvas.
- Graph can use a large interactive viewport with adjacent contextual detail.
- Preference controls may use a side panel.

Tablet:
- Collapsible controls.
- Graph remains primary with compact detail drawer.

Mobile:
- Single-column discovery.
- Dimension controls in accessible stacked sections.
- Graph uses a focused node neighbourhood or list alternative.
- Details open in a bottom sheet or dedicated view.
- Provide tap-to-focus and accessible list navigation; do not require precision dragging.

## UX states

Define loading, empty, no-match, insufficient-data, API failure, offline, saved, error and permission states for every relevant flow.

## Onboarding

Teach the two discovery modes through examples and short explanations. Do not force a long questionnaire before the first useful result.

## Trust and transparency

Show which data is known, unknown or inferred. Explain similarity in plain language. Let users correct their preferences and feedback.
