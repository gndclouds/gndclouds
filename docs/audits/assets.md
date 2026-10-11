# Audit — the asset pipeline

Measured 2026-10-10 on a local checkout.

## What's there

| Path | Size | Tracked? |
|---|---|---|
| `src/app/db/assets` | 642 MB | in db (private) |
| `public/db-assets` | 677 MB | gitignored — copied at build by `move-assets.js` |
| `public/assets` | 111 MB | partly; only `public/assets/media/` is ignored |
| `.git` (this repo) | **1.1 GB** | — |
| Actually-tracked bytes under `public/` | 36 MB | yes |

So roughly **1.4 GB of assets on disk**, with db's assets duplicated into
`public/db-assets` on every build.

## The findings

**1. It is only 225 files.** This is not death by a thousand cuts; it is a
handful of heavy objects. Files over 5 MB include several `.mp4` screen
recordings (`CleanShot …mp4`, `…-Arc-Riff - AI Prompt Engineering Canvas 1.mp4`),
an animated GIF, and `Flexplan_2024.pdf`. Compressing or offloading the top
twenty files would move most of the number.

**2. `.git` is 1.1 GB against 36 MB of tracked `public/`.** That ratio means the
history, not the working tree, is the weight — assets that were committed
directly in the 2023 content-layer era and later deleted (git history shows
`old_content/` and `content/blogs/` removals). The objects are still in every
clone. A fresh clone of the website pays for assets nobody can see.

**3. One headshot is 6 MB** (`public/me/2024_headshot.jpeg`), with five more
between 2 and 4 MB. These are tracked, in the public repo, and served as-is.

**4. The duplication is structural.** `move-assets.js` copies db's `assets/`
into `public/db-assets/` so Next can serve them. In production there is also an
asset *proxy* (`/api/asset-proxy`) that fetches from the private db over the
GitHub API. Two mechanisms for the same job, and the copy is the expensive one.

**5. The root cause is in the sync plugin, not the website.** db has **1,903
commits for 275 files** — the signature of per-file writes through the GitHub
Contents API. Binaries are re-committed up to **10 times** each
(`IMG_0204.jpg`, `Hello, I'm a House.002.jpeg`), and every re-commit of a JPEG
stores a full new blob because git cannot delta compress it. Most of the heavy
paths are under `content/assets/…`, a layout that no longer exists in the
working tree — so much of db's 586 MB is history for files the site can no
longer serve. Fixes belong in the plugin and are listed in
[../integrations/obsidian.md](../integrations/obsidian.md).

## Options, roughly in order of payoff

1. **Stop carrying history into new clones.** The move to `gndclouds/web`
   (GND-016) is the natural moment: start that repo without the 1.1 GB of dead
   objects rather than mirroring history. One-time, large win.
2. **Compress the top twenty.** Re-encode the `.mp4`s, convert the GIF, run the
   headshots through something lossy. No architecture change.
3. **Decide between copy and proxy**, rather than running both.
4. **Batch the plugin's commits and skip unchanged files.** Stops the bleeding
   at the source; without it, every other fix is temporary.
5. **Move heavy media out of git entirely** — Vercel Blob is already a
   dependency in the Komorebi project, so there's precedent. Biggest change,
   biggest ceiling.

## Not a finding

No secrets in assets; no `.env` ever tracked (see [security.md](security.md)).
