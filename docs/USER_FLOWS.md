# User Flows

## Flow A — Describe what you want

1. User opens Discover.
2. Selects Describe what you want.
3. Sees the available verified dimensions.
4. Enables relevant dimensions.
5. Sets preference direction and intensity.
6. Reviews a concise summary of the selected taste profile.
7. Requests recommendations.
8. Reviews ranked results and reasons.
9. Saves a film, opens details or explores the graph.
10. Adjusts preferences without losing context.

Success condition: user reaches a relevant recommendation and understands why it appeared.

## Flow B — Start from films you like

1. User opens Discover.
2. Selects Start from films you like.
3. Searches for a known film.
4. Selects one or more reference films.
5. Reviews selected references.
6. Requests similar films.
7. Reviews results and their contributing similarities.
8. Selects a result as a new graph centre or reference.
9. Continues discovery.

Success condition: user discovers a relevant film beyond obvious genre matches.

## Flow C — Explore the relationship graph

1. User opens graph from a result or film detail.
2. The selected film is visually distinguished.
3. Neighbour nodes and weighted edges appear.
4. User drags a node.
5. Connected nodes respond through stable physics.
6. User selects a node.
7. The selected film becomes the focus.
8. User opens details or continues exploring.

Success condition: the graph helps the user understand or discover a meaningful relationship.

## Flow D — Save and learn taste

1. User saves or rates a recommendation.
2. The action is stored separately from watched status.
3. Taste history records the event and timestamp.
4. The system may update a derived taste profile.
5. User can inspect, correct or remove personal data.

Success condition: personalization improves without hiding how the profile was formed.

## Flow E — Contextual intent (later)

1. User chooses a context such as available duration or desired experience.
2. The system combines this with enduring taste.
3. Results explain the contextual contribution.
4. User can say whether the context was useful.
5. The context does not silently overwrite long-term preferences.

## Flow failure handling

Every flow must handle no results, unavailable metadata, network failure, ambiguous title search, missing dimension scores and unauthenticated use.
