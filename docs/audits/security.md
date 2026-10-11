# Audit — security posture

Reviewed 2026-10-10.

## Clean

- **No `.env` file has ever been committed**, in the current tree or anywhere in
  history (`git log --all -- ".env*"` is empty). Secrets live in Vercel and in
  untracked local `.env.local` / `.env.production`.
- `.gitignore` correctly excludes `/public/db-assets/`, `public/assets/media/`,
  `.vercel`, `*.pem`, and `.env*`.
- Content repo `db` is **private**, and production reads it with a scoped
  `GITHUB_ACCESS_TOKEN` rather than making it public.

## Finding 0 — the local checkout is running a patched-away vulnerability

Discovered 2026-10-10 while retargeting remotes. The local working copy is
**14 commits behind** `web/preview`, and those commits include an August
security pass (`3aad2d5`, `2a65903`):

> Bump next 14.2.3 → 14.2.35 (last 14.x; patches **middleware auth bypass**,
> **cache poisoning**, and **Server Components DoS** advisories) … audit down
> from 280 findings to 26

| | |
|---|---|
| `package.json` locally | `^14.2.14` |
| `package.json` on `web/preview` | `^14.2.35` |
| Actually installed locally | **14.2.24** |
| `npm audit --omit=dev` locally | **57 vulnerabilities** — 3 critical, 23 high, 30 moderate, 1 low |

So the work already done to fix this never reached the machine it was done for.
**Pull before building anything**, and especially before GND-017: building
single-user auth on a Next.js version with a known *middleware auth bypass*
would undo the point of the feature.

## Findings

**1. A Vercel deploy hook is hardcoded in a committed file.**
`db/.github/workflows/trigger-vercel-build.yml` contains the full hook URL:

```
curl -X POST "https://api.vercel.com/v1/integrations/deploy/QmVWDtc…/WL4KrSLK…"
```

A deploy hook is a credential — anyone who can read it can trigger unlimited
production deploys (a cheap denial-of-wallet, and a way to force a deploy of
whatever is on `main`). db is private, so the blast radius is limited to people
with db access, but it should be a repository secret
(`${{ secrets.VERCEL_DEPLOY_HOOK }}`) and the current URL should be rotated,
because it has been sitting in git history.

**2. The library API has no authentication, by design.**
`library/docs/integrations/obsidian.md` states it plainly: *"No auth; the
tailnet is the trust boundary."* It listens on a Mac mini at
`f1.tailfd36a.ts.net:8443`. This is a reasonable design **as long as it is
never exposed**, and it has a direct consequence for this project: the website
cannot pull from it. Do not solve that by enabling Tailscale Funnel — that
would publish an unauthenticated read API over the whole library. Integration
must be push-only (GND-006).

**3. ~~The website repo is public and carries 1.1 GB of history.~~ Scanned —
clean.** 5,804 text blobs across 587 commits checked for GitHub, Anthropic,
OpenAI, AWS, Slack, GCP and GitLab token formats, private-key headers, Vercel
deploy hooks, and this project's own env var names.

One hit, and it is benign: an **expired AWS pre-signed S3 URL** pasted into
`posts/addressing-the-color-space.md`, a post deleted in `6d131af`
("Eleventy → NextJs"). Signed 2020-06-19 with `X-Amz-Expires=86400` — dead
since 2020-06-20. The `AKIAT73L…` in it is an access key **ID** (an
identifier, not a secret), and `X-Amz-Signature` is a derived HMAC that cannot
be reversed into the secret key.

No rotation needed. Full history was therefore safe to carry into
`gndclouds/web`, which it has been.

**4. Komorebi's `/api/mobile/*` routes are the model to copy carefully.**
They already exist and already authenticate (`mobile/signin`). When GND-007
adds a read endpoint for the website, it should get its own scoped key with
read-only access to published data — not reuse the mobile session path.

## Suggested order

1. Rotate the deploy hook, move it to a secret. *(small, real)*
2. Scan history for tokens before the `gndclouds/web` migration. *(small)*
3. Scoped read key for Komorebi when GND-007 is built. *(with that work)*
4. Leave the library API alone. Push, don't expose.
