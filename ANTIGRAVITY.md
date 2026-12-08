# Antigravity Operating Instructions — FILMANIA

## Mission

Build FILMANIA as a distinctive, production quality cinematic discovery platform. Preserve the product direction in this repository. Do not replace it with a generic movie catalogue, streaming clone, AI chatbot or admin dashboard.

**Repository:** https://github.com/zakshub/filmania

## Source of truth

Use this precedence:

1. This repository's product and technical documentation.
2. Verified implementation and tests in this repository.
3. Explicit product-owner decisions in the conversation or GitHub Issues.
4. Verified external research, clearly attributed.
5. Your own recommendations, clearly labelled as proposals.

Do not convert assumptions into facts.

## Required first actions

Before implementation:

1. Inspect every repository file and GitHub configuration.
2. Inspect the default branch, commit history, available workflows, repository settings and existing Issues.
3. Read this file and all documents in `docs/`.
4. Verify access to the owner's relevant GitHub Projects and design intelligence repositories. Do not assume access.
5. Research the supplied MovieDive reference and identify its observable mechanics. Distinguish observed behaviour from inferred implementation.
6. Identify legitimate cinematic data sources and their licensing and attribution requirements.
7. Create a complete milestone and issue backlog before significant coding.
8. Establish the actual GitHub Project board if the available integration supports it. If not, create the repository Issues, report the exact limitation and provide the owner with the precise manual board setup required. Never claim an unperformed board update.

## Product invariants

- Product name is **FILMANIA**. Do not call the product MovieDive.
- MovieDive is a reference for the discovery concept and interaction observed by the owner.
- The initial discovery modes are **Describe what you want** and **Start from films you like**.
- Preserve twelve reference dimensions as the initial baseline. Do not invent their names or scores. Verify them from accessible source material before implementation.
- Film similarity and ranking must be deterministic, testable and explainable.
- Every recommendation should explain its measurable basis.
- The relationship graph is a core experience, not a decorative graphic.
- Node dragging must have real physical behaviour: spring response, collision handling, momentum and damping where appropriate.
- Personal taste must distinguish enduring preferences from temporary/contextual intent.
- The 24-hour scheduled recommendation concept is optional and must not displace core discovery.
- Films are the first-class content type. Design extensibility for television series without diluting the initial experience.
- No fabricated film records, fake ratings, unsupported dimension values or imaginary API responses.
- No generic AI dashboard aesthetics.

## Design quality bar

Create a highly art-directed cinematic editorial experience. Explore strong typography, image-led composition, deliberate whitespace, considered density and a coherent visual system. Do not default to generic dark gradients, glowing cards, arbitrary rounded rectangles or dashboard templates.

The graph should feel tactile and spatial. Use restrained, purposeful motion. Support mobile and reduced-motion experiences.

Before coding the whole product, produce a coherent visual direction and a working interaction prototype for the highest-risk graph interaction. Validate it before scaling the design system.

## Technical decision protocol

Inspect the repository before selecting frameworks. Do not assume a stack. Record architecture decisions in `docs/DECISIONS.md`.

Evaluate rendering and graph options against:
- graph size and interaction performance
- accessibility and keyboard alternatives
- mobile input and touch behaviour
- rendering quality and maintainability
- testability
- bundle size and operational complexity

Avoid premature microservices. Keep recommendation logic independent from presentation and external metadata providers.

## Project management protocol

Use GitHub Issues for actionable work. Structure the backlog as epics, features and tasks. Every issue must include:
- problem or outcome
- scope
- acceptance criteria
- dependencies
- priority
- estimate
- phase
- risks where relevant

Use existing repository labels and project conventions if they exist. Do not create duplicate labels or boards.

Update issue and project item statuses when work actually changes. Repository documentation updates do not mean project tracking was updated.

Suggested statuses: Backlog, Ready, In Progress, In Review, Testing, Blocked, Done.

Suggested phases: Discovery, Product Definition, UX Architecture, Visual Design, Technical Foundation, Core Discovery, Graph Experience, Personalization, Quality, Release, Maintenance.

## Execution sequence

1. Repository and access audit.
2. Product and competitive research.
3. Confirm source dimensions and data strategy.
4. Product scope and UX architecture.
5. Visual direction and design system.
6. Graph interaction prototype.
7. Technical foundation.
8. Discovery modes and recommendation engine.
9. Graph integration.
10. Personal library and taste history.
11. Optional contextual taste exploration.
12. Quality, security and release preparation.

Do not stop after writing plans. Continue through the approved implementation scope, reporting blockers honestly.

## Verification rules

- Run relevant tests after each meaningful change.
- Run formatting, linting, type checks and production build where configured.
- Test real graph interactions, not only screenshots.
- Test mobile and desktop layouts.
- Test keyboard access and reduced motion.
- Verify API integrations with real authorized credentials; never commit secrets.
- Record test commands and actual results.
- Do not claim completion based on code generation alone.

## Human approval boundaries

Proceed autonomously on reversible, routine implementation choices within the documented scope. Ask the owner only for unavailable credentials, irreversible external actions, material scope changes, licensing decisions requiring owner input or unresolved product decisions that cannot be safely deferred.

## Reporting

Maintain `docs/PROGRESS_REPORT.md`. For each milestone report:
- completed work
- files changed
- tests run and outcomes
- GitHub Issues updated
- GitHub Project changes verified
- open risks and blockers
- next milestone

A milestone is not Done until its acceptance criteria pass.
