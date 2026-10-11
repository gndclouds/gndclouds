---
id: GND-016
title: Split the profile README from the website source
status: in-progress
area: [infra, docs]
priority: P0
effort: M
depends_on: []
owner: manual
---

# GND-016 — Split the profile README from the website source

## Goal

The website source becomes private, and `github.com/gndclouds` still shows a
README that reads like a person rather than a deployment guide.

## Why it has to be a split

`gndclouds/gndclouds` is the GitHub **profile** repo: the name matches the
username, so its `README.md` renders on the profile page. GitHub renders that
only from a **public** repo. So "make the website private" and "fix my profile
README" cannot both be satisfied in one repo — flipping this repo to private
would silently stop the profile README from rendering.

Hence: profile README stays here and public; the site moves to a private repo.

## Current state

Done:

- `gndclouds/web` created, **private**.
- **History migrated, full depth.** All five branches (`main`, `preview`,
  `master`, `gndclouds/Audit`, `gndclouds/rss`) pushed; `main` HEAD matches
  `origin/main` exactly (`48aaf74`), 574 commits reachable, oldest commit
  `c62a550` 2020-09-04 "Initial commit". Default branch set to `main`.
  `.gitmodules` travelled, so the private db submodule resolves.
- **History scanned for secrets — clean.** 5,804 text blobs across 587 commits
  checked against GitHub/Anthropic/OpenAI/AWS/Slack/GCP/GitLab token patterns,
  private-key headers, Vercel deploy hooks, and the project's own env var
  names. One hit, benign: an **expired AWS pre-signed S3 URL** in
  `posts/addressing-the-color-space.md` (deleted in `6d131af`
  "Eleventy → NextJs"). Signed 2020-06-19 with `X-Amz-Expires=86400`, so dead
  since 2020-06-20. `AKIA…` there is an access key *ID*, not a secret, and a
  signature cannot be reversed into one. No action needed.
- `README.md` rewritten as an identity-first profile README, built from
  `src/components/landing/bio2026.tsx` (the most recent bio).
- The old setup README preserved verbatim at `docs/DEPLOYMENT.md`.

Not done:

- **Vercel still builds from `gndclouds/gndclouds`**, and `gndclouds.earth`
  still serves from that project. Nothing about the live site has changed.
- **Uncommitted work is not in the new repo.** 51 changed paths in the working
  tree — all of `docs/`, the rewritten `README.md`, and in-progress edits to
  `src/queries/*` and several components. The migration mirrored *committed
  history only*. Commit and push to `web` when ready.

## Design

Target end state:

| Repo | Visibility | Holds |
|---|---|---|
| `gndclouds/gndclouds` | public | `README.md` only |
| `gndclouds/web` | private | the website; `db` as a submodule |
| `gndclouds/db` | private | content + assets |

## Migration steps

Ordered so the live site is never broken, and reversible until step 5.

1. ~~**Scan history for secrets.**~~ **Done — clean.** Details above.
2. ~~**Decide: fresh history or full history.**~~ **Decided 2026-10-10: carry
   full history.** The site publishes the owner's work, and at points in time
   the full revision history of a published piece is needed — provenance, and
   being able to show when something was written and how it changed. That use
   outweighs the 1.1 GB. The weight is addressed at its source instead, by
   fixing the sync plugin's per-file commits
   (see [integrations/obsidian.md](../integrations/obsidian.md)).
3. ~~**Push to `gndclouds/web`.**~~ **Done** — all branches, full history,
   `.gitmodules` included.
4. **Add a Vercel project** for `gndclouds/web`, copy every environment
   variable (`GITHUB_ACCESS_TOKEN`, `GIT_USERNAME`, `GIT_ACCESS_TOKEN`,
   `ARENA_ACCESS_KEY`, `BLUESKY_*`, …), and deploy to a preview URL. Verify
   images load — that is the thing most likely to break, because it depends on
   the private submodule and the asset proxy.
5. **Move the domain** `gndclouds.earth` to the new project. *Point of no
   return.*
6. **Update the deploy hook** in `db/.github/workflows/trigger-vercel-build.yml`
   to the new project's hook, and move it to a secret while there (that file
   currently hardcodes the credential).
7. **Strip `gndclouds/gndclouds`** down to `README.md` — and keep it public.
8. Archive or delete the old Vercel project.

## Out of scope

Any change to how content is authored or stored. db is untouched.

## Open questions

- Does anything link to the public repo's source (a blog post, a talk, a
  README elsewhere)? Those links will 404 for everyone once it is stripped.

## Resolved

- **Full history, not fresh** (2026-10-10). Reason above. One consequence: any
  secret ever committed travels to the new repo, so step 1's scan is now a
  prerequisite rather than a nice-to-have.

## Test plan

1. Preview deploy of `gndclouds/web` renders `/`, `/projects`, `/library`,
   `/journals` with images — proves the private submodule and asset proxy work
   under the new project.
2. A push to `db/main` triggers a build of the new project.
3. `github.com/gndclouds` still shows the profile README after the old repo is
   stripped.
4. `gndclouds.earth` serves from the new project; the old project can be
   stopped without the site going down.
