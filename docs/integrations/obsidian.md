# Obsidian → db

What is actually known about the authoring side of the pipeline, and what
isn't. Surveyed 2026-10-10.

## The pipeline, as confirmed by the owner

**An Obsidian plugin pushes from the vault to `gndclouds/db`.** That is the
vault → db step. The plugin itself is not on this machine and is not in a
public repo, so it could not be read directly — but its fingerprint is all over
db's history, and that fingerprint is a finding (below).

**External sources are fetched at build time, not mirrored into the vault.**
Decided 2026-10-10: architecture A. `scripts/generate-feed.ts` keeps calling
Are.na, Bluesky, GitHub and Unsplash itself. The mirror plugins stay a vault
convenience rather than becoming the website's ingest path.

One consequence worth carrying into GND-003: because crossposts are never
co-located as notes, **dedupe has to happen in `generate-feed.ts`**, matching
Twitter against Bluesky on content rather than on a shared note id.

## Finding: one commit per file is what is inflating db

db's history has the signature of per-file writes through the GitHub Contents
API — `Update <filename>`, one file per commit, plus periodic
`Merge content updates`:

| | |
|---|---|
| Commits | **1,903** |
| Files currently tracked | **275** |
| Ratio | ~7 commits per file |
| Distinct committers | 1 (`Will Felker <gndclouds@icloud.com>`) |

And binaries are re-committed repeatedly:

```
10 ×  content/assets/IMG_0204.jpg
10 ×  content/assets/Hello, I'm a House.002.jpeg
10 ×  content/assets/Hello, I'm a House.001.jpeg
 8 ×  content/assets/RGB-Histogram-from-ResearchGate.png
12 ×  journals/a-missing-layer-in-physical-ai.md
```

**Every re-commit of a binary stores a complete new blob.** Git deltas text
well and JPEG/PNG badly, so ten commits of one photo is roughly ten copies in
history forever. This is the mechanism behind db's 586 MB, and it is the thing
to fix in the plugin — see [../audits/assets.md](../audits/assets.md).

Note also that the heavy paths are `content/assets/…`, an **older layout** that
no longer exists in the working tree. So a large share of the weight is history
for files the site cannot even serve any more.

### What to change in the plugin

1. **Batch a sync into one commit** via the Git Trees API rather than one
   commit per file. Biggest single win, and it makes a sync atomic.
2. **Skip unchanged files.** Compare the local blob hash against the remote
   before writing; a no-op push should produce no commit. Much of the 7:1 ratio
   is likely re-uploading identical bytes.
3. **Never re-commit an unchanged binary.** Same check, but it matters far more
   here because of the blob cost.
4. Consider keeping heavy media out of db entirely (see the assets audit).

## An open gap: the authoring vault was not found

The db repo has **no `.obsidian` directory**, so it is not itself a vault. Two
vaults exist on this machine, and **neither holds the website's content**:

| Vault | Markdown files | Contents |
|---|---|---|
| `~/Documents/interstitial/docs/interstitial` | 1 | `Welcome.md` |
| `~/Developer/sandbox/ObsidianSandBox/ObsidianDevelopment` | 935 | plugin-development sandbox — `arena/`, `library/`, `plex/`, `days-since/`, `Travel/` |

Neither contains `journals/` or `3-artifacts/`. So the vault that produces the
website's content is elsewhere — another machine, iCloud, or Obsidian Sync —
and the Obsidian → db step could not be audited.

**This needs answering before GND-022 or any sync tooling is designed**, since
both depend on where bases and notes actually live.

## What the vault side already has

The sandbox vault shows a mature plugin practice. Installed community plugins:

```
table-editor-obsidian, reader-for-obsidian, travel-history, plex-watchlist-sync
```

Plugins under development here:

| Plugin | Version | Relevance |
|---|---|---|
| `arena-mirror-obsidian` | 0.0.1 | mirrors Are.na **into** the vault |
| `readwise-mirror-obsidian` | 1.0.0 | mirrors Readwise **into** the vault |
| `note-reader` | 1.0.0 | |
| `days-since` | 2.0.3 | |
| `travel-history` | 1.0.0 | |
| `agents-for-obsidian` | 1.0.0 | agent tooling in the vault |
| `updatedAt-obsidian` | — | maintains an `updatedAt` property |
| `dataview` | 0.5.67 | the Bases predecessor — query views over frontmatter |

Two things follow from this list.

### 1. The mirror plugins stay vault-side — decided

`arena-mirror-obsidian` and `readwise-mirror-obsidian` pull external sources
*into the vault*. The alternative was to make that the website's ingest path.

**Decided: fetch at build (A).** `generate-feed.ts` keeps calling the sources
directly, and the mirrors remain a vault convenience. GND-003's dedupe
therefore lives in the feed generator.

There is one exception worth noting, because it is already built:
**`gndclouds/obsidian-library-sync`** (private, last pushed 2026-08-26) —
*"mirrors a gndclouds/library instance into the vault."* Library data already
reaches the vault. Since library cannot be pulled from Vercel at all (no auth,
no Funnel — see [library.md](library.md)), that existing plugin may be a
shorter path to `/library` than writing a new push job: library → vault → db →
website, reusing the sync that already works. Flagged on GND-004.

### 2. `updatedAt-obsidian` is a dependency of the sync story

A property maintained automatically on edit is exactly what an incremental sync
needs. Library learned this the hard way: its `LIB-022` spec documents that a
`notes` table with no `updated_at` meant corrected highlights produced *no
observable change* to any consumer, so the Obsidian vault would keep a stale
quote forever. The same failure is available here if db sync keys off anything
less reliable.

## The db → website half, which is known

```
db/main push
  └─ .github/workflows/trigger-vercel-build.yml
       └─ POST to a hardcoded Vercel deploy hook   ← credential in git; see audits/security.md
            └─ Vercel build (submodule checkout + move-assets.js)
```

See [../PROJECT.md](../PROJECT.md) for the content-type mapping
(`3-artifacts/` is what the site calls projects) and the dual read paths
(filesystem in dev, GitHub Contents API in production).

## Questions to resolve

1. **Where is the authoring vault?** Everything else depends on this.
2. Is db a folder *inside* that vault, a separate copy, or a git repo the vault
   writes into?
3. How does content get from vault to db today — manual copy, a script, a
   symlink, Obsidian Git?
4. Mirror-into-vault (B) or fetch-at-build (A) for external sources?
