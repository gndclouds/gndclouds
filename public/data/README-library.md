# `library.json` contract

`/library` renders whatever is in `public/data/library.json`. The site never
calls a reading-list API at request time — it reads this file from disk and
revalidates every 5 minutes (`export const revalidate = 300` in
`src/app/library/page.tsx`), the same arrangement `public/data/feed.json` uses.

An external project owns this file. To update the library, write the file and
commit it. Nothing else needs to change.

## Shape

```jsonc
{
  "generatedAt": "2026-10-04T09:12:00.000Z", // ISO; shown as "Updated …". Optional.
  "source": "my-updater",                    // Free label. Optional.
  "items": [ /* LibraryItem */ ]
}
```

A bare top-level array (`[ /* LibraryItem */ ]`) is also accepted.

### `LibraryItem`

| Field         | Type                                        | Required | Notes                                                              |
| ------------- | ------------------------------------------- | -------- | ------------------------------------------------------------------ |
| `id`          | `string`                                    | no       | Stable key. Falls back to `url`, then `type-title`.                |
| `title`       | `string`                                    | **yes**  | Item is dropped without it.                                        |
| `type`        | `"book" \| "article" \| "paper" \| "video"`  | **yes**  | Item is dropped if unrecognized. Plurals are tolerated.            |
| `author`      | `string`                                    | no       |                                                                    |
| `url`         | `string`                                    | no       | Card links out when present, otherwise renders unlinked.           |
| `coverImage`  | `string`                                    | no       | Absolute URL or a `/public` path. Any host works — plain `<img>`.  |
| `status`      | `"reading" \| "finished" \| "queued"`        | no       | Drives the status chip and the progress bar.                       |
| `progress`    | `number`                                    | no       | `0`–`1`, or `0`–`100`. Only shown while `reading`.                 |
| `note`        | `string`                                    | no       | Your own words; used as the card excerpt.                          |
| `tags`        | `string[]`                                  | no       | Freeform, or namespaced (`topic/x`, `skill/x`) to match the site.  |
| `addedAt`     | `string`                                    | no       | Any `Date`-parseable string. Sort key.                             |
| `finishedAt`  | `string`                                    | no       | Preferred over `addedAt` for sorting when present.                 |
| `recommended` | `boolean`                                   | no       | Surfaces a star and powers the "Recommended" filter.               |

## Guarantees

The loader in `src/queries/library.ts` is defensive on purpose, since this file
arrives from outside the repo:

- Unparseable JSON, a missing file, or a missing `items` array → empty library,
  logged, page still renders.
- An item without a usable `title` or `type` is skipped and counted in a warning
  rather than breaking the render.
- Items are deduped by `id` and sorted by `finishedAt ?? addedAt`, newest first.
- `finished` items with no `progress` are treated as complete.

## Previewing with sample data

`library.example.json` is a filled-in file in this exact shape. To see the page
populated locally:

```sh
cp public/data/library.example.json public/data/library.json
```

Reset it to `{ "generatedAt": null, "source": null, "items": [] }` before
committing, unless the real file is ready.
