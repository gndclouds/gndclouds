# Audit — machine and LLM readability

Reviewed 2026-10-10.

## What exists

- `src/app/sitemap.ts` — a real sitemap
- `src/app/api/projects/rss.xml` — the original projects-only feed
- **`src/lib/rss.ts` (135 lines) plus `feed.xml`, `journals/feed.xml` and
  `projects/feed.xml`** — a shared generator and three feeds, added in
  `be53955` (2026-08-08). *Present on `web/preview`; absent from the stale
  local checkout this audit was first written against.*
- `src/lib/content-routes.ts` — a route/content-type map the feeds share
- `metadataBase`, Open Graph and Twitter cards in `src/app/layout.tsx`
- Per-route `metadata` on the newer pages (`/library`, `/projects`, `/journals`)
- `src/app/opengraph-image.tsx` and `/projects/opengraph-image`

## What's missing

**1. No `robots.txt`.** Nothing states crawl policy — neither to allow nor to
restrict. Worth an explicit position now that there's a reason to care about
which agents read what (and GND-017 will introduce content that *shouldn't* be
crawled).

**2. No `llms.txt`.** The emerging convention for telling a model what a site
is, how it's organised, and where the canonical text lives. This site is almost
the ideal case for it: a structured archive of long-form markdown with stable
slugs.

**3. No JSON-LD anywhere.** Not one `application/ld+json` block in `src/`.
There's no machine-readable statement that Will is a `Person`, that a journal
entry is a `BlogPosting` with a `datePublished`, or that a project is a
`CreativeWork`. All of that is in frontmatter already — it just isn't emitted.

**4. ~~One RSS feed for six content types.~~ Partly done already.** Corrected
2026-10-10: `be53955` added a shared generator (`src/lib/rss.ts`) and feeds for
*everything*, journals, and projects. What remains is the long tail — logs,
notes, fragments, studies and systems — which should be cheap now that
`rss.ts` and `content-routes.ts` exist. Reduces this item from "build a feed
system" to "register five more routes".

**5. Site description is three words.** `"Will's corner of the internet"` is
the `description` for every page that doesn't override it — charming, and
useless to a machine deciding what this site is about.

## Why this matters more than usual here

The content is long-form, durable, heavily interlinked, and the author wants it
found and cited. The markdown is clean and the frontmatter is already
structured. The gap is purely in what gets emitted into the HTML. This is a
mechanical win, not a research project.

## Suggested order

1. `robots.txt` + a real site description. *(minutes)*
2. JSON-LD: `Person` on `/about` and the home page, `BlogPosting` on journal
   and log detail pages, `CreativeWork` on projects. Drive it from the
   frontmatter that already exists. *(small)*
3. RSS for the remaining five content types, reusing the existing
   `src/lib/rss.ts`. *(small — the generator already exists)*
4. `llms.txt` describing the archive's shape, generated so it can't rot.
5. Revisit once GND-017 lands — gated content must be excluded from the
   sitemap, the feeds, `llms.txt`, and OG previews.
