---
id: GND-017
title: Three visibility states, and a login that unlocks the detailed archive
status: proposed
area: [site, content, infra]
priority: P0
effort: L
depends_on: []
owner: manual
---

# GND-017 — Visibility states and a gated archive

## Goal

Publish far more out of Obsidian than is currently public, by letting a page be
one of three things: open to everyone, visible only after logging in, or not
served at all. Logged in, `gndclouds.earth` becomes the detailed archive; logged
out, it stays the curated public face. Gated pages can be shown to someone
deliberately, which makes the site usable for showcasing work.

## Current state — and a live gap

**`published: false` does nothing today.** Every content query computes it:

```ts
published: metadata.published !== false,  // queries/journals.ts:95, projects.ts:94,
                                          // logs.ts:77, notes.ts, studies.ts,
                                          // fragments.ts, cv.ts, newsletters.ts
```

…and **nothing ever filters on it.** Verified against the one piece of content
that uses the flag, `3-artifacts/workshop-cafe/workshop-cafe.md`:

| Check | Result |
|---|---|
| `GET /project/workshop-cafe` | **HTTP 200** — fully readable |
| Appears in the `/projects` listing | **yes** |
| In `sitemap.xml` | no |

So the field is parsed, carried on the type, surfaced in listings, and ignored.
Anything marked `published: false` in Obsidian is on the public internet. This
should be fixed on its own, ahead of any login work.

There are **no auth dependencies** in `package.json` — no next-auth, jose, iron
-session, or cookie library. This is greenfield.

## Design

### The three states

One frontmatter key, defaulting to the safest useful value:

```yaml
visibility: public   # public | gated | draft
```

| State | Logged out | Logged in | Listings | Sitemap / RSS / llms.txt | OG preview |
|---|---|---|---|---|---|
| `public` | full | full | yes | yes | yes |
| `gated` | teaser (title, date, type) | full | yes, marked | **no** | title only |
| `draft` | 404 | full | no | no | no |

Keep reading `published: false` as an alias for `draft` so existing frontmatter
keeps working, and so the fix above is not a breaking change.

### Why `gated` shows a teaser rather than a 404

A hard 404 makes the archive invisible and unshareable. A teaser means a link
can be sent to someone, the page says *what* it is, and the body is behind a
login. It also means the link doesn't rot.

### Rendering consequence — the important one

Most routes are statically prerendered today (`○ (Static)` in the build
output). **A gated page cannot be statically prerendered**, because the static
HTML would contain the body and be served from the CDN to anyone. Gated routes
must render dynamically with the session checked server-side, and the body must
never be sent to a logged-out client — not hidden with CSS, not fetched and
filtered in the browser. Expect a measurable build/runtime shape change on the
affected routes, and keep `public` routes static.

### Auth shape

**Single-user, decided 2026-10-10** — the owner is the only person who will log
in. Smallest honest version: one secret in an environment variable, a signed httpOnly session
cookie, a `/login` route, and a `getSession()` helper read in server
components. No user table, no provider, no account recovery.

If it ever needs to be more than one person, Komorebi's `web/` already runs
Auth.js with a Drizzle adapter and is the in-house precedent to copy.

## Data shape

Frontmatter only; no JSON schema change:

```yaml
visibility: public | gated | draft   # new; optional, defaults to public
published: true | false              # retained as an alias: false -> draft
```

## API surface

- `POST /api/auth/login` — accepts the passphrase, sets the session cookie
- `POST /api/auth/logout` — clears it
- `lib/session.ts` — `getSession()` for server components, `requireSession()`
  for gated loaders

## UI surface

- `/login`
- A persistent, quiet indicator when logged in, and a way out
- A teaser card and teaser detail state for `gated`
- Listings mark gated items rather than hiding them

## Out of scope

Multi-user accounts, per-page ACLs, sharing links that bypass login, comments,
and anything that writes content from the browser. Authoring stays in Obsidian.

## Open questions

- **Does `gated` need a bypass link** for showing something to a person who
  shouldn't have to log in? A signed, expiring URL is a well-understood pattern
  but it is a second access path to keep correct. Default: no, not in v1.
- Should `gated` content be searchable from the logged-out search box? Default:
  no — titles only leak less.

## Resolved

- **Single-user** (2026-10-10). One passphrase, a signed httpOnly cookie, no
  user store, no provider. Komorebi's Auth.js setup remains the in-house
  precedent if this ever needs more than one account.

## Test plan

1. **The fix, first:** a `draft` page 404s, and is absent from every listing,
   the sitemap, and all feeds. Re-run against `workshop-cafe`.
2. A `gated` page logged out returns a teaser whose HTML **does not contain the
   body text** — assert on the raw response, not the rendered view.
3. The same URL logged in returns the full body.
4. `public` routes are still statically prerendered after the change.
5. Gated slugs appear in neither `sitemap.xml`, nor RSS, nor `llms.txt`.
6. A tampered or expired session cookie is rejected.
