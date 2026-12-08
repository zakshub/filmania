# Security and Privacy

## Principles

- Collect only data required for the feature.
- Separate user accounts and personal libraries.
- Explain what preference and viewing data is stored.
- Provide deletion and export paths where appropriate.
- Secure all authenticated endpoints.
- Never commit secrets.

## Personal data

Potential personal data includes watch history, ratings, likes, dislikes, saved lists, preference snapshots and contextual profiles.

Treat viewing history as private by default.

## Controls

- Authentication and authorization.
- Secure session management.
- Server-side ownership checks.
- Input validation.
- Rate limiting.
- Protection against injection and cross-site scripting.
- Secure secret storage.
- Dependency and vulnerability review.
- Backup and deletion policies.

## Analytics

Prefer aggregate, privacy-conscious metrics. Do not collect sensitive personal attributes for film recommendations.

## Third-party providers

Review terms, data processing conditions, retention and attribution obligations before integration.

## Release gate

No production release with exposed credentials, cross-user data access, unreviewed high-risk dependencies or undocumented personal-data retention.
