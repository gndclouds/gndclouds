/**
 * Library schema + parsing, with no Node built-ins, so client components can
 * import the types and constants without pulling `fs` into the browser bundle.
 * The file read lives in `src/queries/library.ts`.
 */

export const LIBRARY_ITEM_TYPES = ["book", "article", "paper", "video"] as const;
export type LibraryItemType = (typeof LIBRARY_ITEM_TYPES)[number];

export const LIBRARY_ITEM_STATUSES = [
  "reading",
  "finished",
  "queued",
] as const;
export type LibraryItemStatus = (typeof LIBRARY_ITEM_STATUSES)[number];

export interface LibraryItem {
  /** Stable across regenerations — used as the React key and for dedupe. */
  id: string;
  title: string;
  author?: string;
  /** Where the item lives. Cards link out when present. */
  url?: string;
  type: LibraryItemType;
  /** Absolute URL or a path under `/public`. Rendered via a plain `img`. */
  coverImage?: string;
  status?: LibraryItemStatus;
  /** 0–1. Only rendered when `status` is `reading`. */
  progress?: number;
  /** A sentence or two in your own words; shown as the card excerpt. */
  note?: string;
  /** Freeform, or namespaced (`topic/sensing`) to match the rest of the site. */
  tags?: string[];
  addedAt?: string;
  finishedAt?: string;
  recommended?: boolean;
}

export interface LibraryData {
  /** ISO timestamp written by the generating project; null when unknown. */
  generatedAt: string | null;
  /** Free label for whatever produced the file, e.g. `"obsidian-export"`. */
  source: string | null;
  items: LibraryItem[];
}

export const EMPTY_LIBRARY: LibraryData = {
  generatedAt: null,
  source: null,
  items: [],
};

function asTrimmedString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

function asIsoDateString(value: unknown): string | undefined {
  const raw = asTrimmedString(value);
  if (!raw) return undefined;
  const ts = new Date(raw).getTime();
  return Number.isNaN(ts) ? undefined : raw;
}

function asStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const out: string[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    const tag = asTrimmedString(entry);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
  }
  return out.length > 0 ? out : undefined;
}

/** Accepts `0.42` as well as `42` so the upstream can use either convention. */
function asProgress(value: unknown): number | undefined {
  const n = typeof value === "string" ? Number(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n) || n < 0) return undefined;
  const fraction = n > 1 ? n / 100 : n;
  return Math.min(Math.max(fraction, 0), 1);
}

function asItemType(value: unknown): LibraryItemType | undefined {
  const raw = asTrimmedString(value)?.toLowerCase();
  if (!raw) return undefined;
  // Tolerate the plurals Readwise-style exports tend to emit.
  const singular = raw.replace(/s$/, "");
  return LIBRARY_ITEM_TYPES.find((t) => t === singular);
}

function asItemStatus(value: unknown): LibraryItemStatus | undefined {
  const raw = asTrimmedString(value)?.toLowerCase();
  if (!raw) return undefined;
  return LIBRARY_ITEM_STATUSES.find((s) => s === raw);
}

/**
 * Coerce one raw record. Returns null for anything unusable so a single bad
 * entry in a regenerated file drops out instead of breaking the whole page.
 */
export function normalizeLibraryItem(raw: unknown): LibraryItem | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;

  const title = asTrimmedString(record.title);
  if (!title) return null;

  const type = asItemType(record.type);
  if (!type) return null;

  const id =
    asTrimmedString(record.id) ??
    asTrimmedString(record.url) ??
    `${type}-${title}`;

  const status = asItemStatus(record.status);
  const progress = asProgress(record.progress);

  return {
    id,
    title,
    author: asTrimmedString(record.author),
    url: asTrimmedString(record.url),
    type,
    coverImage: asTrimmedString(record.coverImage),
    status,
    // A finished item is implicitly complete even when progress is absent.
    progress: status === "finished" ? (progress ?? 1) : progress,
    note: asTrimmedString(record.note),
    tags: asStringArray(record.tags),
    addedAt: asIsoDateString(record.addedAt),
    finishedAt: asIsoDateString(record.finishedAt),
    recommended: record.recommended === true,
  };
}

/** `finishedAt` wins over `addedAt`; 0 when neither is usable. */
export function libraryItemSortTimestamp(item: LibraryItem): number {
  const raw = item.finishedAt ?? item.addedAt;
  if (!raw) return 0;
  const ts = new Date(raw).getTime();
  return Number.isNaN(ts) ? 0 : ts;
}

/** Drop repeat ids, keeping the first (newest after sorting). */
function dedupeById(items: LibraryItem[]): LibraryItem[] {
  const seen = new Set<string>();
  const out: LibraryItem[] = [];
  for (const item of items) {
    const key = item.id.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

/**
 * Turn already-parsed JSON into a {@link LibraryData}. Accepts either the
 * wrapped `{ generatedAt, items }` shape or a bare array of items.
 */
export function parseLibraryData(parsed: unknown): LibraryData {
  const wrapper =
    parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;

  const hasItemsArray = Array.isArray(wrapper?.items);
  if (!Array.isArray(parsed) && !hasItemsArray) {
    console.error("library.json has no `items` array; rendering empty library.");
    return EMPTY_LIBRARY;
  }

  const rawItems = Array.isArray(parsed)
    ? parsed
    : (wrapper!.items as unknown[]);

  const normalized = rawItems
    .map(normalizeLibraryItem)
    .filter((item): item is LibraryItem => item !== null)
    .sort((a, b) => libraryItemSortTimestamp(b) - libraryItemSortTimestamp(a));

  const skipped = rawItems.length - normalized.length;
  if (skipped > 0) {
    console.warn(
      `library.json: skipped ${skipped} item(s) missing a title or a valid type (${LIBRARY_ITEM_TYPES.join(", ")}).`
    );
  }

  return {
    generatedAt: asIsoDateString(wrapper?.generatedAt) ?? null,
    source: asTrimmedString(wrapper?.source) ?? null,
    items: dedupeById(normalized),
  };
}
