---
id: GND-020
title: A graph view of the archive
status: proposed
area: [site]
priority: P2
effort: L
depends_on: [GND-018, GND-021]
owner: manual
---

# GND-020 — The graph view

## Goal

A spatial view of the archive on the home page: every piece of content as a
node, every link between them as an edge, navigable by hovering and clicking
into a page. Obsidian's graph view, for the public archive.

## Reference — and a correction

[andrewtrousdale.com](https://andrewtrousdale.com/), inspected 2026-10-10.

It was described as a "3D view". It is **not WebGL and not three.js**. The page
loads exactly two scripts — `assets/js/app.min.js` and Plausible — and the
markup contains:

| Token | Occurrences |
|---|---|
| `node` | 62 |
| `link` | 33 |
| `graph` | 6 |
| `svg` | 2 |
| `d3` | 2 |
| `three` / `webgl` / `canvas` | **0** |

So it is a **d3 force-directed node-link graph rendered in SVG**. Its content
model is four hierarchical categories — Initiatives, Research, Artifacts,
Paths — which is strikingly close to journals / projects / logs / library here.

This matters for scope: an SVG force graph is a well-understood afternoon-to-
few-days piece of work with real accessibility and mobile fallbacks. A true 3D
WebGL scene is a different and much larger project. **Confirm which one is
actually wanted before building** — the word "3D" and the reference point in
different directions.

## The honest constraint

From GND-018's measurement: the archive has roughly **20 real
content-to-content edges** across 45 files. Most `[[…]]` occurrences are
frontmatter type values, not associations.

A force graph over 45 nodes and 20 edges will look sparse — mostly isolated
dots. Three ways to handle that, in increasing honesty:

1. **Include taxonomy edges** (shared tags, shared org, same type). The graph
   fills immediately, but it then shows *categorisation*, not thinking — and
   every artifact connects to every other artifact through the `artifact` type
   node, which is noise.
2. **Ship it sparse** and let it densify as more is published. Honest, and
   initially underwhelming.
3. **Wait** until the body-link count justifies it — which argues for GND-018
   first, then revisiting.

Recommended: build GND-018, look at the real number, then decide. Hence P2.

## Design

- **Nodes** read from `public/data/links.json` (GND-018). No markdown parsing
  in the browser.
- **Shape per type** from GND-021 — circle / triangle / square — so the graph
  is legible without a colour key, and distinguishable for colour-blind
  viewers.
- **Node size** by inbound link count, capped so one hub doesn't dominate.
- **Interaction**: hover highlights a node and its immediate neighbours and
  dims the rest; click navigates. Drag to pan, scroll to zoom, no orbit.
- **A fourth view**, alongside grid / list / index — not a replacement for the
  home feed. The feed stays the default.
- **Respect visibility** (GND-017): draft nodes absent entirely; gated nodes
  present as titles only when logged out.

### Fallbacks, which are the real work

- **No JS**: the graph is progressive enhancement over the index view.
- **Reduced motion**: render the simulation's settled state, skip the animation.
- **Phone**: a force graph is close to unusable under ~600px. Fall back to the
  index view rather than shipping something unusable.
- **Keyboard and screen reader**: the graph is `aria-hidden` decoration layered
  over a real list; it must not be the only route to any page.

## Data shape

None beyond `links.json` from GND-018.

## UI surface

- A fourth entry in the view toggle
- `src/components/landing/landing-graph-view.tsx`
- A d3 dependency (`d3-force`, `d3-selection`, `d3-zoom` — not all of d3)

## Out of scope

Editing from the graph, clustering algorithms, a timeline axis, saved camera
positions, and WebGL — unless the open question below says otherwise.

## Open questions

- **SVG force graph, or an actual 3D scene?** The reference is the former; the
  word used was the latter. Conservative default: **SVG force graph**, matching
  the reference, with the 3D version as a separate feature if genuinely wanted.
- **Include taxonomy edges?** Default: **no** for v1 — body links only, even
  though it looks sparser. A graph that says "these two things are both
  artifacts" is not interesting.
- Should the graph include external nodes (a linked book, a cited URL) as leaf
  nodes? Default: no.

## Test plan

1. Graph renders every public node with the correct shape per type.
2. Hover dims non-neighbours; click navigates to the right slug.
3. Reduced-motion renders a settled graph with no animation.
4. Under 600px, the index view is served instead.
5. With JS disabled, the index view is present in the HTML.
6. After GND-017: no draft slug appears in the payload at all.
