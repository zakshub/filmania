# FILMANIA Visual Design System & Project Visual Brief

**Evidence basis:** `zakshub/designer` (12-Step Visual Decision Protocol, semantic color roles, 6-axis anti-monotony audit), `zakshub/studio` (provenance-first visual discipline), and FILMANIA's initial concept SVG (`design/filmania-discovery-concept.svg`).  
**Token source of truth:** `apps/web/src/styles/tokens.css` & `apps/web/src/styles/global.css`.

## 1. Product Profile & Category Classification
- **Product:** FILMANIA — multidimensional cinematic discovery platform.
- **Category:** Entertainment / Film Discovery × Interactive Editorial Instrument.
- **Primary jobs:** Express nuanced cinematic intent on 12 scales, discover films from references, inspect why results match, physically explore film relationship constellations, compare films side by side, and inspect evolving taste.
- **Devices:** Desktop editorial workbench (`1440px`), tablet (`768px`), mobile thumb-zone ergonomics (`360–412px`).

## 2. Category Cliché Traps Identified & Avoided
- Rejected generic streaming-catalogue poster walls (Netflix/Prime dark-black thumbnail grids).
- Rejected dark-purple / neon-cyan AI chatbot gradients and glowing glassmorphism cards.
- Rejected SaaS KPI metric dashboards with decorative charts.
- Rejected fabricated or scraped movie poster art (replaced with data-true **12-Axis Film Fingerprint Glyphs** until licensed artwork is configured).

## 3. Visual Direction Exploration & Brand Posture
Two distinct directions were evaluated before locking tokens:
1. **Selected — Editorial Projection Room + Archival Programme (Companion Themes):** Warm mineral-slate dark projection canvas (`#0D1113`) paired with 35mm amber-terracotta accent (`#E48E58`) and celadon/cerulean analytical accents, plus a perceptually rebalanced warm archival paper light mode (`#F5F1E7`, `#B84D28`). Posture: **Reframe** (imports museum monograph + archival printmaking + optical instrument precision into film discovery).
2. **Alternative Considered — Strict Monochrome Print Index:** High-contrast black-on-white newspaper index. Rejected as primary default because bipolar positive/negative radial fingerprints and multi-film overlays benefit significantly from disciplined warm-vs-cool semantic coding (`amber` positive vs `slate-blue` negative).

## 4. Functional Surface Profile
**Editorial Exploration Instrument**: generous typographic lead-in, hairline borders (`1px`), low-radius disciplined geometry (`3px–6px`), layered spatial viewport for the physics graph, zero nested card-inside-card clutter.

## 5. 3-Origin Reference Triangulation
- **Functional Peer:** MovieDive (12-dimension scale clarity, distribution histograms behind sliders, zero ≠ mean disclosure).
- **Category Peer:** Criterion Collection / MUBI Notebook (editorial typography, confident restraint, film-first cultural gravitas).
- **Adjacent Domain:** Optical / Cartographic Instruments & Scientific Visualization (radial glyph legibility, honest confidence badges, non-hairball bounded force networks).

## 6. Semantic Color Hierarchy & Companion Themes (WCAG 2.2 AA Verified)

60–75% canvas · 15–25% structural surface · 5–10% brand accent · <5% semantic feedback.

| Semantic Role | Projection Room (Dark Default) | Contrast vs Canvas | Archival Programme (Companion Light) | Contrast vs Canvas |
|---|---|---|---|---|
| Canvas (`--canvas`) | `#0D1113` | — | `#F5F1E7` | — |
| Surface 1 (`--surface-1`) | `#141A1D` | — | `#EDE7DA` | — |
| Surface 2 (`--surface-2`) | `#1C2428` | — | `#FAF7F0` | — |
| Surface 3 / Well (`--surface-3`) | `#090D0F` | — | `#E4DDCE` | — |
| Ink Primary (`--ink-primary`) | `#F1EBE0` | **15.4:1** (AAA) | `#171C1E` | **15.1:1** (AAA) |
| Ink Secondary (`--ink-secondary`) | `#B4BDB7` | **9.4:1** (AAA) | `#3F4947` | **8.4:1** (AAA) |
| Ink Muted (`--ink-muted`) | `#939E99` | **6.6:1** (AA+) | `#4D5754` | **6.6:1** (AA+) |
| Brand Accent (`--accent`) | `#E48E58` (ink `#17120D`) | **8.2:1** / **8.1:1** | `#933717` (ink `#FFFDF9`) | **6.8:1** / **7.1:1** |
| Positive / Match (`--match`) | `#74BA9D` | **8.6:1** | `#1B5944` | **7.7:1** |
| Cool / Negative Pole (`--cool`) | `#6E9FB8` | **6.8:1** | `#245168` | **7.9:1** |
| Contrast / Divergence (`--contrast`) | `#DE756E` | **6.4:1** | `#8E2C28` | **7.2:1** |

## 7. Typography Pairing & Layout Rhythm
- **Display Serif (`--font-display`):** `Newsreader` (optical sizing, italic accent emphasis, `Georgia` fallback). Distinct from MovieDive's Literata and generic sans headlines.
- **Interface Sans (`--font-sans`):** `Plus Jakarta Sans` (clear UI legibility, tracked uppercase micro-navigation, `16px` base body prevents mobile auto-zoom).
- **Tabular Telemetry (`--font-mono`):** `JetBrains Mono` with `font-variant-numeric: tabular-nums` for `-4.0..+4.0` scores, percentiles, fit indices, years, and physics readouts.
- **Responsive Breakpoints:** Desktop (`> 1024px`, sticky top bar + side-by-side workbench), Tablet (`769–1024px`, stacked workbench), Mobile (`<= 768px`, fixed `64px` bottom thumb-zone navigation, `>= 44px` tap targets, zero horizontal overflow).

## 8. Signature Visual Element — 12-Axis Film Fingerprint Glyph
Implemented in `apps/web/src/components/FilmFingerprint.tsx` and mirrored on the physics graph medallions:
- Twelve radial axes in fixed clockwise order starting at 12 o'clock (`scifi` → `music_focus`).
- Dotted midpoint ring marks `0.00`. Positive scores extend outward in `--accent`; negative scores pull inward in `--cool`.
- Missing (`null`) dimensions render as explicit amber dashed voids — never silently collapsed to zero.
- Overlay mode (`compareSeries`) layers 2–4 titles with distinct colors and dash patterns (never color-only).

## 9. 6-Axis Anti-Monotony Audit Scorecard
1. **Palette Dominance:** Mineral charcoal + 35mm amber (dark) & archival cream + sienna (light) — distinct from purple/blue AI SaaS and stark `#000` streaming clones.
2. **Typography Voice:** Optical serif (`Newsreader`) + tabular monospace (`JetBrains Mono`) — avoids default Inter/Roboto uniformity.
3. **Surface Elevation:** Flat architectural hairlines (`1px`) and stepped luminance wells instead of glowing floating glass cards.
4. **Layout Rhythm:** Editorial index rows & full-bleed spatial canvas instead of symmetric 3-column bento card grids.
5. **Brand Warmth:** Tactile analog cinema warmth balanced with instrument precision.
6. **Density:** Progressive disclosure — concise match pills inline, full evidence drawer on demand, full 12-dimension dossier in slide-over panel.
