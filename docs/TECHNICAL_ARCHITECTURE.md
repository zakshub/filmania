# Technical Architecture

## Status

Architecture proposal pending repository implementation and dependency inspection. The repository was empty at initial inspection, so no existing stack is presumed.

## Architectural goals

- Maintainable and testable code.
- Clear separation between presentation, recommendation logic and data providers.
- Fast interactive graph rendering.
- Secure personal data.
- Reproducible data imports.
- Practical deployment complexity.

## Candidate architecture

Frontend:
- React or Next.js
- TypeScript
- accessible component primitives
- token-based styling

Graph:
- evaluate Canvas, SVG and WebGL
- evaluate a force-directed simulation library
- isolate simulation updates from general UI rendering

Backend:
- modular API service
- domain modules for catalogue, discovery, recommendations, identity and personal library

Database:
- PostgreSQL candidate for relational content, user and event data

Background work:
- scheduled or queued imports only when required by data volume and provider terms

## Decision criteria

Choose the smallest architecture that satisfies the product. Evaluate developer experience, performance, accessibility, hosting cost, operational burden, security and ecosystem maturity.

## Proposed domain boundaries

- Catalogue: content and metadata
- Dimensions: definitions and content scores
- Discovery: search and candidate retrieval
- Recommendation: similarity, ranking and explanations
- Graph: neighbourhood and relationship data
- Identity: authentication and authorization
- Personal library: saved, watched, rated and dismissed events
- Analytics: privacy-conscious product metrics

## API and provider boundary

External providers must be accessed through adapters. Do not couple the UI or recommendation engine directly to one provider's response shape.

## Security

Secrets belong in environment variables or a secret manager. Never commit API keys, tokens or user credentials.

## Operational readiness

Document local setup, migrations, seed data, deployment, health checks, logs, backups and recovery before production release.
