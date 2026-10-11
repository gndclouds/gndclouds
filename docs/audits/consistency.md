# Audit — page consistency

Inventory taken 2026-10-10: every `page.tsx` under `src/app`, grouped by which
shell it renders.

## The count

34 routes, three generations running side by side.

| Generation | Count | Routes |
|---|---|---|
| **Current** split-column shell | 3 | `/`, `/projects` (`HomeLanding`), `/library` (`LibraryLanding`) |
| **Legacy** `CollectionHero` | **14** | `/logs`, `/notes`, `/fragments`, `/studies`, `/systems`, `/tags`, `/tag/[slug]`, `/cv`, `/people`, `/photography`, `/newsletters`, `/collections`, `/arena`, `/arenagram`, `/watch-list` |
| Detail pages (`LandingDetailPage`) | 2 | `/journal/[slug]`, `/project/[slug]` |
| One-off shells | 3 | `/journals` (`JournalGallery`→`LandingListingShell`), `/portfolio` (`PortfolioBento`), `/feed` (`FeedWithFilter`) |
| **Bespoke**, no shared shell | **11** | `/about`, `/archive`, `/decks`, `/decks/[slug]`, `/design/background`, `/links`, `/fragment/[slug]`, `/log/[slug]`, `/note/[slug]`, `/research/[slug]`, `/study/[slug]`, `/system/[slug]` |

## What it looks like to a visitor

The three current pages share a viewport-tall split, tokenised colours, dark
mode, a sticky search field, and a grid/list toggle. The fourteen legacy pages
have a 200px grey hero, raw `bg-blue-600` filter pills, no dark-mode treatment,
and their own pagination. `/journals` and `/logs` are the most visible of
these — they're in the main nav, so the inconsistency is on the primary path.

## Structural notes

- `LandingListingShell` (`src/components/landing/landing-listing-shell.tsx`)
  looks like the current generation but is used by exactly one caller,
  `JournalGallery`. `HomeLanding` and `LibraryLanding` do *not* use it; they use
  `landing-listing-sidebar-content.tsx`. Two components, one job.
- Detail pages are split: `/journal/[slug]` and `/project/[slug]` get
  `LandingDetailPage`; `/log/[slug]`, `/note/[slug]`, `/study/[slug]`,
  `/system/[slug]`, `/fragment/[slug]`, `/research/[slug]` are each bespoke.
  Six content types, two of them styled.
- Several legacy routes may simply be dead (`/collections`, `/photography`,
  `/archive`, `/links`). Deleting is cheaper than migrating — worth deciding
  per route before any mass migration.

## Suggested order

1. **Decide what to delete.** Possibly a third of these routes.
2. **Migrate the two in the nav**: `/journals` and `/logs`.
3. **Unify detail pages** onto `LandingDetailPage` — six types, one component.
4. **Collapse `LandingListingShell`** into `landing-listing-sidebar-content`.
5. Leave the long tail on `CollectionHero` until it's clear they're staying.
