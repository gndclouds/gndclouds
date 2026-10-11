---
id: GND-018
title: Wikilinks resolve, and pages show what links back
status: proposed
area: [site, content]
priority: P1
effort: M
depends_on: []
owner: manual
---

# GND-018 — Links and backlinks

## Goal

The thing that makes Obsidian worth writing in — `[[linking]]` — survives the
trip to the website. A wikilink becomes a real anchor, and every page shows
what links *to* it. This is also the prerequisite for the graph view (GND-020).

## Current state

Wikilinks are currently **removed**, not resolved:

- `stripObsidianWikiLinksForPreview()` (`src/lib/markdown-to-card-plain-text.ts`)
  strips them for card previews — correct for previews.
- A past commit, *"Enhance markdown processing by removing empty Obsidian wiki
  links"*, confirms the direction of travel so far.
- `src/lib/library-tag-paths.ts` already normalises `[[…]]` and Windows slashes
  via `normalizeLibraryTagPath()` — the parsing primitive exists.
- Image wikilinks (`![[…]]`) *are* resolved, in `project-card-images.ts` and
  `MarkdownContent.tsx`.

So: image wikilinks work, text wikilinks are deleted.

## The honest size of the graph today

Measured across the db checkout (45 markdown files):

| | |
|---|---|
| Total `[[…]]` occurrences | 69 |
| Files with at least one | 32 |

But the frequency distribution shows most are **not** associations:

```
22  artifact      ← frontmatter `type:` values,
 7  Logs             not content-to-content links
 4  Fragments
 3  Journals
 2  SoilGrid      ← these are the real edges
 2  CarbonPlan
 1  Whole Earth Discipline
 1  tiny-garden-r1   … and ~15 more singletons
```

Real content-to-content edges: **roughly 20**. Worth stating plainly so nobody
expects an Obsidian-sized graph — the graph becomes interesting as more gets
published, which is the stated plan.

## Design

1. **Resolve at render.** A remark plugin (or a pre-pass in `MarkdownContent`)
   turns `[[Target]]` and `[[Target|label]]` into a link, using the same slug
   derivation the content loaders use (basename, `.md` stripped).
2. **Separate taxonomy from association.** A wikilink in `type:`,
   `categories:` or `tags:` frontmatter is a *classification* and belongs with
   the tag pills; a wikilink in the body is an *association* and belongs in the
   graph. Conflating them is what makes `artifact` look like the most connected
   node on the site.
3. **Unresolved links stay visible but inert.** Obsidian lets you link to a
   page that doesn't exist yet. Render those as plain text with a subtle
   affordance rather than a dead anchor — and never a 404.
4. **Build a link index once**, at build time, into
   `public/data/links.json`: `{ slug, outbound[], inbound[] }`. Both the
   backlinks section and GND-020 read it, and neither re-parses markdown.
5. **Respect visibility.** Once GND-017 lands, a link to a `draft` page must
   not leak its existence, and backlinks from gated pages must not appear to a
   logged-out visitor.

## Data shape

New generated file, same pattern as `feed.json`:

```jsonc
{
  "generatedAt": "…",
  "nodes": [{ "slug": "…", "type": "journal", "title": "…", "visibility": "public" }],
  "edges": [{ "from": "…", "to": "…", "kind": "body" }]   // body | tag | type
}
```

## UI surface

- Inline links in rendered markdown
- A "Linked from" block on detail pages, hidden when empty
- No new routes

## Out of scope

Transclusion (`![[page]]` of text), block references (`^block-id`), and
Obsidian canvas files. Graph rendering is GND-020.

## Open questions

- Should a body wikilink to a **tag** page count as an edge? Default: no,
  classify it as `kind: tag` and let the graph filter it out.
- Link text when a target's title differs from its filename — prefer the
  target's frontmatter `title`, or the literal link text? Default: literal
  text, because that is what Obsidian shows.

## Test plan

1. A journal with `[[CarbonPlan]]` in the body renders an anchor that resolves.
2. CarbonPlan's page lists that journal under "Linked from".
3. A link to a non-existent page renders as text, and the page still returns 200.
4. `type: [[Journals]]` in frontmatter produces **no** body edge.
5. `links.json` edge count matches a hand count on a small fixture.
6. After GND-017: a link to a draft page leaks neither title nor existence.
