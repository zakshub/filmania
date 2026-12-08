# Cinematic Data Model

## Core entities

### Content
- internal ID
- external provider identifiers
- content type: film initially; series later
- canonical title
- original title
- release date or year
- synopsis and language
- runtime where applicable
- status and provenance

### Dimension definition
- stable key
- verified display name
- description
- scale minimum and maximum
- direction semantics
- source and version

### Content dimension score
- content ID
- dimension key
- score
- confidence or evidence quality
- source
- dataset version
- updated timestamp

### Person and credit
- person ID
- name
- role
- content relationship
- source

### User taste event
- user ID
- content ID
- event type: viewed, rated, liked, disliked, saved, dismissed
- value where relevant
- timestamp
- source/context

### Preference snapshot
- user ID
- dimension values and weights
- context identifier if any
- created timestamp
- model version

### Similarity relationship
- source content ID
- target content ID
- similarity value
- shared evidence
- model version
- dataset version

## Data provenance

Every external field must preserve provider and attribution requirements. Keep source identifiers and retrieval timestamps. Record licensing decisions before production use.

## Twelve dimensions

The supplied screenshot confirms the existence of twelve dimensions in the reference experience but does not expose all labels and definitions. Obtain and verify the exact list from accessible source material before implementing the dimension catalogue. Do not invent or infer missing labels.

## Data provider evaluation

Investigate TMDB and other legitimate providers. Verify:
- API terms
- commercial use restrictions
- attribution
- image rights
- rate limits
- caching rules
- required notices
- coverage and identifier stability

## Data integrity

- Stable internal IDs.
- Unique external IDs per provider.
- Explicit missing values.
- Valid score ranges.
- Referential integrity.
- Reproducible imports.
- Versioned dimension scores.
