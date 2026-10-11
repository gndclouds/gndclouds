---
id: GND-019
title: A dense catalogue index as a third view
status: proposed
area: [site]
priority: P1
effort: S
depends_on: []
owner: manual
---

# GND-019 — The index view

## Goal

A third view alongside grid and list: a dense, numbered, reverse-chronological
catalogue of everything. Scannable in one screen rather than scrolled through.

## Reference

[satoshiwatanabe.org](https://satoshiwatanabe.org/) — read 2026-10-10. What it
actually does:

- A **numbered list**, not cards and not a table. Sequential ids `000`–`078`.
- Four parts per row: **id · client/org · title · year**.
- Reverse chronological, newest first.
- Tight line spacing, minimal whitespace — deliberately a catalogue, not a feed.
- **Uniform rows**: no visual differentiation between kinds of work.
- No filtering or sorting controls at all.

The thing to steal is the density and the numbering. The thing *not* to steal
is the uniformity — this site has six content types and they need to stay
distinguishable (GND-021).

## Current state

`src/components/landing/landing-tabs-with-cards.tsx` already has the mechanism:
a `viewMode` state (`"grid" | "list"`) driven by `IconWordSegmentedToggle`, with
`VIEW_TOGGLE_OPTIONS` and a `LandingItemCard layout="list"` path.
`library-feed.tsx` duplicates the same pattern. Adding a third mode is an
extension, not new architecture.

The existing `list` mode is already fairly dense — icon, title, date — so this
is closer to a refinement of it than a wholly new view.

## Design

Add `"index"` to the view toggle. A row is:

```
007   Interstitial        Soil carbon as a public utility        2026
006   Archetype AI        Newton demo console                    2026
005   —                   On making the unseen seen              2025
```

- **Numbering is positional**, derived from the sorted set, not stored. It
  renumbers as content is added. This matters: a stored id would have to be
  maintained by hand in frontmatter, which is exactly the manual burden being
  removed elsewhere.
- **Org column** comes from the `companies` / `org` frontmatter already
  normalised by `normalizeCompanyStrings()`. Em dash when absent.
- **Type** is carried by the shape mark from GND-021 rather than a word, which
  keeps the row narrow.
- Monospace, tabular numerals, and the existing
  `font-mono text-[10px] tabular-nums` register the cards already use in their
  corners.
- Rows link out exactly as the other views do, and respect GND-017 visibility.

## Data shape

None. Reads the same items the grid and list views read.

## UI surface

- `VIEW_TOGGLE_OPTIONS` gains a third option in both
  `landing-tabs-with-cards.tsx` and `library-feed.tsx`
- A new `layout="index"` branch in `landing-item-card.tsx`

## Out of scope

Column sorting, a resizable table, CSV export. If sorting is wanted, the
existing sort control covers it.

## Open questions

- Should the index be the **default** view on `/projects`? The reference site
  uses it as the only view. Default: no — grid stays the default, index is
  opt-in and remembered per viewer.
- Does the number need to be stable across visits (i.e. stored)? Default: no,
  positional. Revisit only if someone wants to cite "project 014".

## Test plan

1. Toggling to index renders one row per item, numbered from the full set.
2. Rows are reverse-chronological and the numbering is contiguous.
3. An item with no org renders an em dash, not an empty column.
4. Choice of view survives a reload.
5. At phone width the row stays on one line without horizontal page scroll.
