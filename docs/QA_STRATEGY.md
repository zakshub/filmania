# QA Strategy

## Test layers

### Unit
- dimension normalization
- preference weighting
- similarity calculation
- missing-value handling
- ranking and tie-breaking
- explanation evidence
- user event processing

### Integration
- provider adapters
- content search
- discovery endpoints
- graph neighbourhood endpoint
- authentication and personal library isolation

### UI
- discovery flows
- slider behaviour
- reference film selection
- recommendation explanation
- graph interaction
- responsive navigation
- empty and error states

### Accessibility
- keyboard-only flows
- focus visibility
- screen-reader semantics
- contrast
- reduced motion

### Performance
- search response time
- recommendation calculation
- graph initialization
- drag responsiveness
- memory and rendering under representative graph sizes
- mobile performance

## Test data

Use clearly labelled synthetic fixtures until licensed production data is configured. Never represent synthetic titles or scores as real catalogue records.

## Release evidence

Record command, environment, date, pass/fail counts and known limitations. A green CI badge alone does not prove product acceptance.
