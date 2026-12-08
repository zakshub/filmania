# Cinematic Relationship Graph

## Purpose

Visualize relationships between films based on the documented recommendation model.

## Data contract

A graph contains:
- nodes: stable film identifiers and display metadata
- edges: source ID, target ID, similarity value, relationship type and model version
- selected node
- graph viewport state
- optional neighbour depth

Do not create an edge unless the recommendation model can explain its meaning.

## Visual encoding

- Node identity: film title and optional licensed artwork.
- Node emphasis: selected, hovered, focused and ordinary states.
- Edge thickness or opacity: similarity strength, with a documented mapping.
- Edge labels or accessible descriptions: available on demand.
- Missing similarity: no edge, not a zero-strength edge.

## Graph behaviour

- Initial view centres on the selected film.
- Neighbour count is bounded for readability.
- Dragging uses the physics model described in MOTION_SPECIFICATION.md.
- Selecting a neighbour can recenter the graph.
- Zoom, pan, fit and reset are available.
- A user can switch to a textual list or table.
- Graph state should not erase the user's search or selected references.

## Scaling strategy

Start with a bounded neighbourhood. Evaluate clustering, progressive expansion, level-of-detail and rendering technology before attempting catalogue-wide visualization.

Do not render every film and every possible edge at once.

## Visual quality

The graph should have a strong hierarchy, readable labels, controlled density and elegant movement. Avoid a hairball visualization. Use filtering and progressive disclosure.

## Verification

Test node count, edge count, frame performance, label collisions, keyboard navigation, touch dragging, zoom, pan, selection and reduced motion.
