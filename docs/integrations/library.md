# Library → the website

How reading data gets from the `library` project onto `/library`.

## The constraint that decides the architecture

The library API is **unauthenticated by design**. From its own integration
contract:

> No auth; the tailnet is the trust boundary.

It listens on a Mac mini at `f1.tailfd36a.ts.net:8443` (locally
`127.0.0.1:3202`), and Tailscale Funnel is deliberately not used.

So the website — which builds on Vercel, outside the tailnet — **cannot pull
from it**, and the fix is *not* to expose it. Enabling Funnel would publish an
unauthenticated read API over the entire reading history.

**Therefore: library pushes. The website never calls library.**

## The contract

The website already reads `public/data/library.json` on a 5-minute
revalidate. The schema, the field table, and the tolerances are documented in
[`public/data/README-library.md`](../../public/data/README-library.md). That
file is the contract; this one is the architecture.

The loader is deliberately forgiving — bad JSON, a missing file, or a missing
`items` array all degrade to an empty library with a log rather than a failed
build.

## What has to be built

A job inside the `library` project that:

1. Queries its own `/api/v1` (it already has an incremental sync surface —
   `LIB-022`, and `GET /api/v1/sync/items`).
2. Projects the result into the `LibraryItem` shape.
3. Writes `library.json` and commits it to a repo the website builds from.

Open: **which repo does it commit to** — `gndclouds/web` directly, or `db`
(where all other content lives, and which already triggers a deploy on push)?
`db` is more consistent with everything else and gets the deploy trigger for
free; it also means db stops being purely Obsidian-authored.

## State

- Website side: **done**. `/library` renders from the file; the file is
  currently `{ "items": [] }`.
- Library side: **not started.** Tracked as GND-004.
