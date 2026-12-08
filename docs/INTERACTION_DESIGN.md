# Interaction Design

## Interaction principles

1. Direct manipulation should feel immediate.
2. Motion should communicate state and relationships.
3. Every complex interaction needs a simple alternative.
4. Avoid surprise movement that takes control away from the user.
5. Respect touch, keyboard, pointer and reduced-motion settings.

## Core interactions

### Dimension controls
- Clear enabled/disabled state.
- Visible current value and endpoints.
- Keyboard-operable slider.
- Reset and neutral actions.
- Explanation of what the dimension measures.

### Reference film selection
- Search with debouncing and clear loading state.
- Disambiguate films sharing names.
- Show selected references and allow removal.
- Preserve selection when switching between results and graph.

### Recommendation results
- Explain the strongest matching characteristics.
- Offer save, watched, dismiss and details actions as distinct operations.
- Support sorting and filtering only where meaningful.

### Graph
- Drag nodes with pointer and touch.
- Provide tap-to-select and keyboard navigation.
- Provide zoom, pan, fit-to-view and reset.
- Hover is supplementary, never the only way to access information.
- Selecting a node updates the details context.
- Provide a list view for assistive technology and small screens.

## Feedback language

Use direct, factual language. Do not state a film is a perfect match. Prefer explanations such as "Closest match on the dimensions you weighted most" when supported by computed values.

## Error prevention

Warn before destructive actions such as deleting a collection or clearing history. Provide undo where feasible.
