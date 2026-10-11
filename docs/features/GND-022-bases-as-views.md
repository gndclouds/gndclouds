---
id: GND-022
title: Obsidian Bases define the website's views
status: proposed
area: [content, site, integration]
priority: P1
effort: L
depends_on: []
owner: manual
---

# GND-022 — Bases as the view definition

## Goal

A view configured in Obsidian renders the same way on the website. Build a
Bases view in the vault — these notes, filtered this way, sorted like that,
shown as a table or as cards — and `gndclouds.earth` serves it. Adding or
changing a view stops being a code change.

## Why this is bigger than a view feature

The site currently hardcodes one query module per content type, and they are
near-identical. Measured:

| Module | Lines |
|---|---|
| `notes.ts` | 198 |
| `newsletters.ts` | 142 |
| `journals.ts` | 130 |
| `projects.ts` | 119 |
| `logs.ts` | 114 |
| `cv.ts` | 105 |
| `fragments.ts` | 96 |
| `studies.ts` | 96 |
| `systems.ts` | 96 |
| **Total** | **1,096** |

And the boilerplate is literally repeated:

| Repeated line | In how many |
|---|---|
| `published: metadata.published !== false` | **9 of 9** |
| `getMarkdownFilePaths(…)` | **9 of 9** |
| `matter(content)` | **9 of 9** |
| `stripObsidianWikiLinksForPreview(…)` | **9 of 9** |

A base is a declaration of exactly what those modules do imperatively: *which
notes, filtered how, sorted how, showing which properties.* So this feature is
really **one generic loader plus N declarative files**, and the 1,096 lines
collapse. It also makes GND-008 (collapsing the taxonomy) a content decision
rather than a refactor — a type stops being a TypeScript module and becomes a
filter.

That is the actual prize. The matching-views part is the user-facing half.

## Current state

- **No `.base` files exist** anywhere on this machine. Greenfield: no migration
  cost, and nothing proven either.
- **Installed Obsidian is 1.7.7**, which predates Bases. Upgrading is a
  prerequisite — check Settings → About for the version that has it, since this
  has moved fast and the docs no longer state a minimum.
- **Dataview v0.5.67 is installed** — Bases' predecessor, doing the same job.
  Any existing Dataview queries in the vault are the de facto spec for what the
  first bases should be.
- The **Properties core plugin is disabled** (`"properties": false`) in both
  vaults found on disk. Bases is property-driven, so that wants turning on.
- The site already has the three renderers a base needs: grid (masonry), list,
  and — once GND-019 lands — a table/index.

## The syntax, as verified

Top-level keys of a `.base` file, from the Obsidian docs:

```
filters      conditions narrowing the dataset for every view
formulas     computed properties available to all views
properties   per-property config (e.g. displayName)
summaries    custom summary formulas
views        the list of view definitions
```

A view object carries: `type`, `name`, `limit`, `filters`, `groupBy`,
`groupOrder`, `order` (the properties shown, i.e. columns), and `summaries`.
Documented view types include `table` and `kanban`; the docs do not enumerate
the full set, and plugins can add more.

## Design

### The mapping

| Base view `type` | Website view | Notes |
|---|---|---|
| `table` | index view (GND-019) | `order` becomes the columns |
| `cards` | grid / masonry | the current default |
| `list` | list view | already exists |
| `kanban` | — | no web equivalent; ignore rather than fake |

Unknown types render as the list view rather than erroring.

### What the website reads

Bases live in db alongside content, so they arrive through the existing
pipeline with no new transport:

```
db/views/*.base   →  content-loader  →  one generic loader  →  grid | list | index
```

A base's `name` gives the route (`/view/<slug>`) and the sidebar title. Views
inside a base become the view toggle for that route.

### The filter subset — this is the cost centre

Obsidian's filter expressions support functions (`file.hasTag()`,
`contains()`, comparisons, `and`/`or`/`not`). Reimplementing all of it in
TypeScript is the bulk of the work and the part most likely to drift.

Support a **documented subset**, and say so out loud:

- `and` / `or` / `not` nesting
- `property == value`, `!=`, `>`, `<`, `>=`, `<=`
- `contains(...)` over a list property
- `file.hasTag(...)`
- `property` exists / is empty

Anything outside the subset: **skip the view, log which expression was
rejected, and render the other views in the base.** Never silently return the
wrong set of notes — a filter that fails open would publish things a filter was
meant to exclude, which after GND-017 is a privacy question, not a cosmetic
one.

### Visibility interaction

Once GND-017 lands, the base's filters and the visibility rules both apply, and
**visibility wins**. A base that selects a `draft` note must not surface it.
Enforce that after the base filter, not inside it, so no base can opt out.

## Data shape

New in db:

```
db/views/
├── journals.base
├── projects.base
└── reading.base
```

No `public/data/*.json` change. Bases are parsed at build time, like markdown.

## API surface

None.

## UI surface

- `/view/[slug]` — a base-defined listing, reusing `LandingListingSidebarContent`
- One generic loader in `src/queries/` replacing the per-type modules
- `src/lib/base-file.ts` — parser + filter evaluator for the supported subset

## Out of scope

Writing bases from the website, `formulas`, `summaries`, `groupBy` in v1,
kanban, and embedded ```base code blocks inside notes (file-level bases only).

## Open questions

- **Do bases replace the hardcoded types, or sit alongside them?** Replacing is
  where the 1,096-line win is, but it moves the site's routing into db, so a
  bad commit in a content repo can change the site's shape. Conservative
  default: **alongside first** — ship `/view/[slug]` from bases while
  `/journals` etc. stay hardcoded, then migrate type by type once the
  evaluator is trusted.
- **Is coupling the site to a young format wise?** Bases is new and its syntax
  may still move. Mitigation: parse a subset, fail soft, and keep the parser in
  one file. Worth deciding deliberately rather than by accident.
- Which existing Dataview queries in the vault should become the first bases?
  They are the best available spec.
- Should a base be able to set the *shape* mark (GND-021) and the card style,
  or is that the website's call? Default: website's call.

## Test plan

1. A `.base` with one `table` view renders at `/view/<slug>` with exactly the
   notes Obsidian shows for that view — compared by hand against the vault.
2. The same base's `cards` view renders the masonry grid with the same set.
3. A filter using an unsupported function causes that view to be skipped with
   a log, while the base's other views still render.
4. Changing a filter in the vault and pushing db changes the website's output
   with no code change. This is the whole feature.
5. After GND-017: a base whose filter matches a `draft` note does not surface
   it, and its absence is not inferable from a count.
6. A malformed `.base` file does not fail the build.
