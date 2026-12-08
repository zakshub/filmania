# GitHub Project Plan & Verified Board State

**Last verified:** 2026-12-08  
**Repository:** https://github.com/zakshub/filmania  
**Dedicated FILMANIA Project Board:** https://github.com/users/zakshub/projects/3 (Project #3 — Private, linked to `zakshub/filmania`)

## Verified Board Configuration

All fields, options, views, and linked items below were verified directly via live GraphQL read-back against Project #3 on **2026-12-08**:

### Verified Custom & Built-in Fields
- **Status** (`SINGLE_SELECT`): `Backlog`, `Ready`, `In Progress`, `In Review`, `Testing`, `Blocked`, `Done`
- **Phase** (`SINGLE_SELECT`): `Discovery`, `Product Definition`, `UX Architecture`, `Visual Design`, `Technical Foundation`, `Core Discovery`, `Graph Experience`, `Personalization`, `Quality`, `Release`, `Maintenance`
- **Work Type** (`SINGLE_SELECT`): `Epic`, `Feature`, `User Story`, `Task`, `Subtask`, `Bug`, `Research`, `Portfolio Item`
- **Priority** (`SINGLE_SELECT`): `P0`, `P1`, `P2`, `P3`
- **Estimate** (`SINGLE_SELECT`): `XS`, `S`, `M`, `L`, `XL`
- **Risk** (`SINGLE_SELECT`): `None`, `Low`, `Medium`, `High`, `Critical`
- **Start Date** (`DATE`), **Target Date** (`DATE`), **Release** (`TEXT`)

### Verified Views (7 of 7 Created via API)
| View | Layout | Verified Filter |
|---|---|---|
| **Product Roadmap** | `ROADMAP_LAYOUT` | `-status:Done` |
| **Development Board** | `BOARD_LAYOUT` | *(all statuses)* |
| **UX and Design** | `TABLE_LAYOUT` | `phase:"UX Architecture","Visual Design"` |
| **Engineering** | `TABLE_LAYOUT` | `phase:"Technical Foundation","Core Discovery","Graph Experience",Personalization` |
| **Testing and Bugs** | `TABLE_LAYOUT` | `phase:Quality,Release` |
| **Risks and Blockers** | `TABLE_LAYOUT` | `-status:Done risk:High,Critical` |
| **Release Planning** | `TABLE_LAYOUT` | `has:release` |

> **Known GitHub GraphQL API limitation (honestly documented):** GitHub's `ProjectV2ViewConfigurationInput` exposes `visibleFieldIds`, `layout`, and `filter`, but does not yet expose write inputs for Roadmap date-axis bindings (`Start Date`/`Target Date`) or table `Group by` / `Sort by`. A 1-minute Web UI pass on Project #3 can enable those display defaults if desired.

## Verified Issue Backlog Summary

- **Total linked items on Project #3:** **44 issues** ([#1](https://github.com/zakshub/filmania/issues/1)–[#44](https://github.com/zakshub/filmania/issues/44))
- **Hierarchy:** 9 Epics (`#1–#7`, `#10`, `#11`) with **35 verified GitHub sub-issue parent-child links** (`0` linking errors).
- **Critical Owner Blocker:** [#14](https://github.com/zakshub/filmania/issues/14) (`TASK: Owner decision — obtain MooreMetrics written permission and API key for production use`, Status: `Blocked`, Risk: `Critical`, Labels: `needs-approval`, `blocked`).
- **Release Milestones:** `v0.1.0` (core discovery, engine, both modes, physics graph, comparison), `v0.2.0` (personal library, collections, evolving taste, evaluation set), `v0.3.0` (television series expansion & contextual research), `v1.0.0` (production licensing & full release hardening).
