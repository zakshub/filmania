# Implementation Roadmap

## Planning baseline
This roadmap defines the intended delivery sequence. Estimates are relative until the selected stack, source-data constraints and implementation environment are verified.

| Phase | Outcome | Depends on | Exit gate |
|---|---|---|---|
| 01 Repository and source discovery | Verified repository, MovieDive mechanics, twelve dimensions, data rights and risks | None | Evidence and audit documented |
| 02 Product definition | Agreed scope, success measures and prioritized backlog | Phase 01 | Product requirements and issues reviewed |
| 03 UX architecture | IA, user flows, responsive behaviour and states | Phase 02 | Core flows accepted |
| 04 Visual direction | FILMANIA identity, design system and high-fidelity discovery screens | Phase 03 | Design review passed |
| 05 Graph prototype | Working drag physics prototype with touch and keyboard alternatives | Phase 03, 04 | Interaction quality and performance validated |
| 06 Technical foundation | Application skeleton, data model, auth boundary, provider adapters and CI | Phase 01, 02 | Local setup, checks and architecture verified |
| 07 Core discovery | Both discovery modes, verified dimensions, deterministic ranking and explanations | Phase 01, 06 | Recommendation acceptance criteria pass |
| 08 Graph integration | Real recommendation relationships in production graph UI | Phase 05, 07 | Graph acceptance criteria pass |
| 09 Personalization | Watchlist, watched state, ratings, feedback and taste history | Phase 06, 07 | User data isolation and history verified |
| 10 Contextual exploration | Optional contextual taste profiles and time-aware intent | Phase 09 | User validation supports inclusion |
| 11 Quality and release | Accessibility, performance, security, deployment and documentation | Phases 07–10 | Release gates pass |

## Priority order
P0: source verification, core discovery, recommendation engine, graph, foundation and quality.
P1: personal library, taste feedback and history.
P2: contextual taste, series support and advanced comparison.

## Delivery rules
- Do not start broad UI implementation before visual direction and graph prototype are reviewed.
- Do not implement the twelve-dimension engine before the exact dimension catalogue and data rights are verified.
- Do not mark a phase complete based on documentation alone.
- Track each deliverable in GitHub Issues.
- Update GitHub Project items only after verifying actual board changes.
- Re-estimate after the repository and source audit.

## First working sprint
1. Verify source dimensions and permitted data.
2. Complete competitive and interaction research.
3. Confirm visual direction.
4. Prototype graph physics.
5. Select architecture and provider.
6. Build first end-to-end discovery slice.
