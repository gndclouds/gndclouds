# Website docs

Planning, feature specs, and audits for `gndclouds.earth`. Format mirrors
[`library/docs`](https://github.com/gndclouds/library) so the two projects read
the same way.

Start with [PROJECT.md](PROJECT.md) for background context before changing
anything.

## Layout

```
docs/
├── PROJECT.md            background context — read this first
├── DEPLOYMENT.md         env vars, front matter requirements (was the root README)
├── STORAGE_RECOMMENDATIONS.md   why public/data/*.json instead of a database
├── features/             one spec per feature, GND-XXX ids
├── audits/               findings with numbers, and suggested order
├── integrations/         contracts with the other repos (library, komorebi, db)
└── templates/
    └── feature-spec.md
```

## Feature ids

Every feature gets a stable `GND-XXX` id, used in branch names
(`feature/GND-017-visibility`) and commit messages.

## Status vocabulary

| Status | Meaning |
|---|---|
| `proposed` | spec written, not started |
| `partially-built` | some of it already exists (spec says what and where) |
| `in-progress` | actively being built |
| `testing` | built, being verified |
| `done` | verified end to end |

## Index

| ID | Feature | Area | Status |
|---|---|---|---|
| [GND-016](features/GND-016-repo-split.md) | Split the profile README from the website source | infra, docs | in-progress |
| [GND-017](features/GND-017-visibility-and-auth.md) | Three visibility states, and a login that unlocks the detailed archive | site, content, infra | proposed |
| [GND-018](features/GND-018-links-and-backlinks.md) | Wikilinks resolve, and pages show what links back | site, content | proposed |
| [GND-019](features/GND-019-index-view.md) | A dense catalogue index as a third view | site | proposed |
| [GND-020](features/GND-020-graph-view.md) | A graph view of the archive | site | proposed |
| [GND-021](features/GND-021-shape-language.md) | A shape per content type | site | proposed |
| [GND-022](features/GND-022-bases-as-views.md) | Obsidian Bases define the website's views | content, site, integration | proposed |

### Not yet specced

Named so the ids are stable and the intent isn't lost. Each needs a spec before
it is built.

| ID | Feature | Area | Note |
|---|---|---|---|
| GND-001 | Living bio — facts as data, not JSX | site, content | **12** `bioXXXX.tsx` files; the org list is duplicated in `bio2026.tsx` and `home-landing.tsx` while `cv.json` already exists unused as the source |
| GND-002 | A `/now` surface | site | Falls out of GND-001 |
| GND-003 | Twitter source + crosspost dedupe | feed | There is **no dedupe logic anywhere** today; adding Twitter alongside Bluesky would double every crossposted item. External sources are **fetched at build** (decided), so dedupe lives in `generate-feed.ts` and matches on content, not note id |
| GND-004 | Library → push into db | integration | Library is tailnet-only with no auth and no Funnel, so it must push. `/library` already reads `public/data/library.json`; the producer doesn't exist. **`gndclouds/obsidian-library-sync` already mirrors library into the vault** — likely a shorter path than a new job. See [integrations/library.md](integrations/library.md) |
| GND-005 | Komorebi read API + scoped key | integration | Komorebi is public Next.js on Neon and already has authenticated `/api/mobile/*` routes (`feed`, `journal`, `library`) to extend |
| GND-006 | Log vs progressive-change item model | content, feed | The distinction between a small update and a published log; needed before work content lands at volume |
| GND-007 | Work-publishing pipeline | content | **Deferred** at the owner's request (2026-10-10) |
| GND-008 | Collapse the content taxonomy | content | Eight types for 45 files: journals, projects, logs, notes, fragments, studies, systems, library. See GND-021's counting problem — and GND-022, which turns this into a content decision rather than a refactor |
| GND-009 | Asset pipeline fixes | infra | Per [audits/assets.md](audits/assets.md). Root cause is the sync plugin: **1,903 commits for 275 files**, binaries re-committed up to 10× |
| GND-010 | Security hardening | infra | Per [audits/security.md](audits/security.md) — deploy hook first |
| GND-011 | Shell consistency pass | site | Per [audits/consistency.md](audits/consistency.md) — 14 legacy, 11 bespoke of 34 routes |
| GND-012 | Machine/LLM readability | site | Per [audits/llm-readability.md](audits/llm-readability.md) — no robots.txt, no JSON-LD. RSS infrastructure already exists (`src/lib/rss.ts`); 5 content types still need registering |
| GND-013 | Sharing — per-item OG images, share affordances | site | |
| GND-014 | Local publishing app | infra | A launchable local app for managing content; the "own publishing platform" idea |

## Integrations

| Contract | Covers |
|---|---|
| [library.md](integrations/library.md) | Reading data. Library is tailnet-only and unauthenticated, so it **pushes**; the website never calls it |
| [obsidian.md](integrations/obsidian.md) | The authoring side. **The vault that produces this content was not found on this machine** — resolve before designing sync tooling |

## Audits

| Audit | Headline |
|---|---|
| [assets.md](audits/assets.md) | ~1.4 GB on disk; `.git` is **1.1 GB** against 36 MB tracked; only 225 files, so a handful of heavy ones |
| [security.md](audits/security.md) | **The local checkout runs Next 14.2.24 with 57 vulns (3 critical); the fix shipped in August and was never pulled.** History scanned — no secret ever committed ✓. A Vercel deploy hook **is** hardcoded in db's workflow. Library API is unauthenticated by design — push, don't expose |
| [consistency.md](audits/consistency.md) | 34 routes, 3 generations: 3 current, **14 legacy**, 11 bespoke |
| [llm-readability.md](audits/llm-readability.md) | No `robots.txt`, no `llms.txt`, **no JSON-LD anywhere**. RSS is partly done — a shared generator plus 3 feeds landed in August; 5 content types still lack one |

## The one thing to fix first

`published: false` in frontmatter **does nothing**. It is computed in every
content query and never filtered on. `3-artifacts/workshop-cafe/workshop-cafe.md`
is marked unpublished and returns HTTP 200 while appearing in `/projects`.
Details and the fix in [GND-017](features/GND-017-visibility-and-auth.md).
