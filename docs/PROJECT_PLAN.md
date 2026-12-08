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

- **Total linked items on Project #3:** **55 issues** ([#1](https://github.com/zakshub/filmania/issues/1)–[#44](https://github.com/zakshub/filmania/issues/44), [#46](https://github.com/zakshub/filmania/issues/46)–[#56](https://github.com/zakshub/filmania/issues/56); `#45` is PR #45)
- **Hierarchy:** 9 Epics (`#1–#7`, `#10`, `#11`) with **46 verified GitHub sub-issue parent-child links** (`0` linking errors).
- **Verified Status Breakdown (2026-12-08 GraphQL read-back):** `Done: 1` (`#8`), `In Review: 36` (PR `#45` incl. `#46` hardening), `In Progress: 6` (Epics + `#28` offline eval done / human eval pending), `Ready: 5` (`#48`, `#49`, `#51`, `#52`, `#54`), `Blocked: 4` (`#14`, `#47`, `#50`, `#53`), `Backlog: 3` (`#36`, `#55`, `#56`).
- **Critical Owner Blockers:** [#14](https://github.com/zakshub/filmania/issues/14) & [#47](https://github.com/zakshub/filmania/issues/47) (Data Licensing Route A/B), [#53](https://github.com/zakshub/filmania/issues/53) (ToS & Privacy Policy), [#50](https://github.com/zakshub/filmania/issues/50) (10–15 user validation gated on cleared real-film corpus).
- **Release Milestones:** `v0.1.0-alpha` (PR `#45` foundation & hardening), `v0.2.0-beta` (Licensing Route A/B, Wikidata CC0, PostgreSQL + backups, staging, manual AT audit, human evaluation & user validation), `v0.3.0` (television series expansion & contextual research), `v1.0.0` (controlled beta stages 1–4 & public launch).

