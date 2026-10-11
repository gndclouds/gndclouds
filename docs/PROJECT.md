# The website — background context

Context an agent (or a future me) needs before changing anything here. Not a
setup guide; that's [DEPLOYMENT.md](DEPLOYMENT.md).

## What this is

`gndclouds.earth` is a public archive and a showcase. It is the front end for
writing that happens somewhere else — in Obsidian — and it is deliberately not
a CMS. Nothing is authored in this repo.

## The two repos, and why

| Repo | Visibility | Holds |
|---|---|---|
| `gndclouds/gndclouds` | **public** | Only the GitHub profile README |
| `gndclouds/web` | private | The website source (this code) |
| `gndclouds/db` | private | All content + assets, as a submodule at `src/app/db` |

`gndclouds/gndclouds` must stay public and keep that exact name, because
GitHub renders a profile README only from a public repo whose name matches the
username. That constraint is the whole reason the site source moved to
`gndclouds/web` rather than this repo simply being flipped to private.

## The content pipeline

```
Obsidian vault
    │  (manual: write, then commit)
    ▼
gndclouds/db  (private)  ── journals/ 3-artifacts/ 1-logs/ assets/
    │  push to main
    ▼
.github/workflows/trigger-vercel-build.yml  ── POST to a Vercel deploy hook
    │
    ▼
Vercel build of gndclouds/web
    │  submodule checkout + move-assets.js
    ▼
gndclouds.earth
```

Two things about this are worth knowing before you touch it:

- **`3-artifacts/` is what the site calls "projects."** The mapping lives in
  `src/lib/artifacts-paths.ts` (`ARTIFACTS_DB_DIRECTORY`) and
  `repoPathForContentType()` in `src/queries/content-loader.ts`. A directory
  named `projects/` also exists in db and is nearly empty. Don't be fooled.
- **Content is read two different ways.** In development, from the local
  filesystem. In production, over the GitHub Contents API, because db is
  private. Both paths live in `src/queries/content-loader.ts`, switched on
  `NEXT_PUBLIC_CONTENT_MODE`. A change that works locally can still fail in
  production, and vice versa.

## Generated data files

Some content does not come from markdown. It is generated out-of-band, written
to `public/data/*.json`, committed, and read from disk at request time behind
`export const revalidate`. No external API is ever called during a build —
that rule exists because a Readwise fetch used to time builds out.

| File | Written by | Read by |
|---|---|---|
| `feed.json` | `scripts/generate-feed.ts`, monthly cron | `/feed` |
| `library.json` | an external project (see [integrations/library.md](integrations/library.md)) | `/library` |
| `cv.json`, `social.json`, … | by hand, so far | `/cv`, footer |

The reasoning behind JSON-on-disk over a database is in
[STORAGE_RECOMMENDATIONS.md](STORAGE_RECOMMENDATIONS.md).

## Design language

The current generation of pages is a viewport-tall split: an intro panel on the
left, a sticky search bar and a two-column masonry of cards on the right. It
exists on `/`, `/projects`, and `/library` only. Fourteen other routes are
still on the previous generation (`CollectionHero`) and eleven are bespoke —
see [audits/consistency.md](audits/consistency.md).

Shared pieces worth reusing rather than reinventing:

- `src/components/landing/landing-listing-sidebar-content.tsx` — the left panel
- `src/components/landing/landing-item-card.tsx` — feed cards (journal/log/project)
- `src/components/landing/library-item-card.tsx` — library cards
- `src/components/landing/library-tags-grouped.tsx` — tag pills
- `src/lib/library-tag-paths.ts` — namespaced tag paths (`topic/x`, `skill/x`)

Colour and type tokens are in `tailwind.config.ts`. Use the tokens
(`primary-black`, `primary-gray`, `secondary-yellow`, …), not raw Tailwind
palette colours — the older pages use raw `bg-blue-600` and that is the thing
being migrated away from.

## Standing constraints

1. **Never call an external API during a build.** Generate to
   `public/data/*.json` out-of-band instead.
2. **db is private.** Anything that reads content in production goes through
   the Contents API with `GITHUB_ACCESS_TOKEN`, or through the asset proxy.
3. **The library API cannot be reached from the website.** It runs on a Mac
   mini over Tailscale with no auth and no Funnel — the tailnet is its trust
   boundary. Integration is push-only.
4. **Assets are large and duplicated.** ~1.4 GB on disk today. Think before
   adding more. See [audits/assets.md](audits/assets.md).
5. **Obsidian is the authoring environment.** Wikilinks, frontmatter, and
   `assets/` relative paths all have to keep working. Features that would
   require authoring in a web form are the wrong shape for this project.
