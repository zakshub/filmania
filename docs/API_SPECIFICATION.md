# API Specification — Initial Contracts

These are conceptual contracts. Confirm framework and exact serialization during implementation.

## Search content

GET /api/v1/content/search?q={query}&type=film

Returns matching records with stable IDs, canonical titles, release years and provider provenance.

## Get content

GET /api/v1/content/{contentId}

Returns available metadata, credits, dimension profile and provenance.

## Discover by preference

POST /api/v1/discover/preferences

Request:
- enabled dimensions
- target values
- importance weights
- exclusions
- result limit

Response:
- ranked results
- similarity representation
- explanation evidence
- missing-data indicators
- model and dataset versions

## Discover from reference films

POST /api/v1/discover/references

Request:
- reference content IDs
- aggregation strategy
- exclusions
- result limit

Response:
- ranked candidates
- reference contribution
- explanation evidence
- model and dataset versions

## Graph neighbourhood

GET /api/v1/graph/{contentId}?depth={depth}&limit={limit}

Returns selected node, bounded neighbours, weighted edges and model version.

## Personal library

GET /api/v1/me/library

POST /api/v1/me/library/events

DELETE /api/v1/me/library/events/{eventId}

All personal endpoints require authentication and ownership checks.

## Error model

Use consistent machine-readable error codes and human-readable messages. Distinguish validation errors, authentication errors, provider failures, rate limits, missing records and insufficient data.

## API rules

- Version public contracts.
- Validate all inputs.
- Paginate large results.
- Apply rate limits.
- Never expose provider secrets.
- Avoid returning unnecessary personal data.
