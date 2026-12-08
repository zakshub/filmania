# Motion Specification

## Intent

FILMANIA's motion identity is tactile, spatial and purposeful. The film relationship graph should feel like a physical system that users can manipulate, not a static chart with a drag handler.

## Required behaviours

- Pointer and touch node dragging.
- Spring-like connection response.
- Node collision handling or controlled overlap prevention.
- Momentum after release where appropriate.
- Damping so the graph settles.
- Subtle depth or perspective where it improves spatial understanding.
- Smooth focus transition when selecting a new central node.
- Camera pan, zoom and fit-to-view.
- Reduced-motion mode with transitions minimized and stable positioning.

## Physics model

Evaluate a force-directed simulation with:
- link attraction
- node repulsion
- collision radius
- centre or viewport forces
- velocity integration
- damping
- alpha cooling or equivalent stabilization

Document equations, parameter ranges and tuning rationale in implementation notes. Do not claim physically accurate simulation; the objective is controllable, legible and satisfying interaction.

## Performance

- Avoid unnecessary React render loops for every simulation tick.
- Separate simulation state from UI state where appropriate.
- Use request scheduling supported by the selected rendering technology.
- Pause or reduce simulation when offscreen or inactive.
- Cap graph complexity and progressively reveal neighbours.
- Measure frame rate on representative mobile hardware.

## Interaction details

Dragging:
- Node follows pointer with minimal perceived latency.
- Connected edges update continuously.
- Other nodes respond without chaotic oscillation.
- On release, velocity and forces settle predictably.

Selection:
- Selected node is visually clear.
- Neighbour relationships are highlighted.
- Non-relevant nodes may de-emphasize without disappearing abruptly.
- Details panel updates without losing graph context.

## Accessibility

- Keyboard focus and node selection.
- Alternative list of graph nodes and relationships.
- Textual similarity values or categories.
- Reduced-motion setting.
- No information conveyed only through movement or colour.

## Validation

Test dense and sparse graphs, rapid dragging, repeated selection, zoom and pan, touch input, reduced motion, low-power devices and large viewports.
