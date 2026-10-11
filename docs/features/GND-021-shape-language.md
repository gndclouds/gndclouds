---
id: GND-021
title: A shape per content type
status: proposed
area: [site]
priority: P1
effort: S
depends_on: []
owner: manual
---

# GND-021 — Shape language

## Goal

Each content type gets a primitive shape, used consistently everywhere a type
is indicated — cards, index rows, the graph, the nav. A reader learns the
vocabulary once and can then scan by shape rather than reading a label.

## Current state

Types are currently signalled three different ways at once:

| Type | Mono label | Icon | Colour |
|---|---|---|---|
| Project | `PRJCT` | `Box` | `#0068e2` blue |
| Journal | `JRNL` | `BookOpen` | `#fadc4b` yellow |
| Log | `LOG` | `ScrollText` | `#04b53b` green |
| Library | `BOOK` / `ARTCL` / `PAPER` / `VIDEO` | `BookOpen` / `Newspaper` / `FileText` / `Play` | `#b45e06` bronze |

Defined in `landing-item-card.tsx` (`TYPE_CONFIG`, `LIST_TYPE_ICON`),
`library-item-card.tsx` (`TYPE_CONFIG`), and
`landing-listing-sidebar-content.tsx` (`KIND_CONFIG`). Three sources, and they
already disagree — `KIND_CONFIG` has a `logs` entry that nothing uses.

## The counting problem

The idea was circles, triangles, squares for journals, projects, logs. But the
site has more than three types:

**journals · projects · logs · notes · fragments · studies · systems · library**

That is eight, and `/library` alone has four sub-kinds. Three primitives do not
cover it, and inventing eight distinct shapes produces a vocabulary nobody can
learn.

Two ways through, and this is the decision the feature turns on:

**A — Shapes for the three first-class types; everything else keeps an icon.**
Circle = journal, triangle = project, square = log. Honest about the hierarchy:
these three are in the nav and in the home feed; the rest are archive. Small,
coherent, immediately shippable.

**B — Collapse the content types first.** Eight types for an archive of 45
files is probably the actual problem; `notes`, `fragments`, `studies` and
`systems` may not be meaningfully distinct any more. Decide the taxonomy, then
assign shapes to what's left. Larger, and the better answer if the taxonomy is
genuinely overgrown.

Recommended: **A now**, and open GND-008 for B — don't let a shape decision
force a content-model decision.

## Design (option A)

| Type | Shape | Rationale |
|---|---|---|
| Journal | ● circle | continuous, recurring, undirected |
| Project | ▲ triangle | directed, has an apex, points somewhere |
| Log | ■ square | discrete, uniform, stackable |
| Library | ○ hollow circle | a journal-ish thing, but not mine |

- One shared `ContentTypeMark` component: inline SVG, `currentColor`,
  size-prop'd, `aria-hidden` with the type name exposed as text for screen
  readers.
- Shape carries the meaning; colour stays decorative, so the language works in
  greyscale and for colour-blind readers.
- **Collapse the three config objects into one** `src/lib/content-types.ts`
  exporting shape, label, colour and route per type. That consolidation is most
  of the value here, independent of shapes.
- The mono labels (`PRJCT`, `JRNL`) can stay in card corners — they're a
  different register and read as catalogue numbering.

## Data shape

None.

## UI surface

- `src/components/content-type-mark.tsx`
- `src/lib/content-types.ts` — single source of truth
- `landing-item-card.tsx`, `library-item-card.tsx`,
  `landing-listing-sidebar-content.tsx` all read from it

## Out of scope

Changing the content taxonomy (that's GND-008), and the graph view's use of
these shapes (GND-020 consumes this).

## Open questions

- **Option A or B?** Default: A.
- Does `library` deserve its own shape, or is it outside the vocabulary since
  it is other people's work? Default: hollow circle, to read as "related but
  not mine".
- Should shapes replace the lucide icons in the list view, or sit beside them?
  Default: replace — two type signals in one row is redundant.

## Test plan

1. Every type renders its shape identically in card, list, and index views.
2. Greyscale screenshot: all types still distinguishable.
3. Screen reader announces the type name, not "image".
4. No type-to-icon or type-to-colour map remains outside `content-types.ts`.
