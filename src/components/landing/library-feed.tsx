"use client";

import { useCallback, useDeferredValue, useMemo, useState } from "react";
import { LayoutGrid, List, Search, X } from "lucide-react";
import IconWordSegmentedToggle from "@/components/landing/icon-word-segmented-toggle";
import LibraryItemCard from "@/components/landing/library-item-card";
import {
  itemHasLibraryTagPath,
  normalizeLibraryTagPath,
} from "@/lib/library-tag-paths";
import {
  LIBRARY_ITEM_TYPES,
  libraryItemSortTimestamp,
  type LibraryItem,
  type LibraryItemType,
} from "@/lib/library-item";

type LibraryViewMode = "grid" | "list";
type LibrarySortKey = "recent" | "title" | "author";

const VIEW_TOGGLE_OPTIONS = [
  { id: "grid" as const, label: "Grid", Icon: LayoutGrid },
  { id: "list" as const, label: "List", Icon: List },
];

const TYPE_LABELS: Record<LibraryItemType, string> = {
  book: "Books",
  article: "Articles",
  paper: "Papers",
  video: "Videos",
};

const SORT_OPTIONS: { id: LibrarySortKey; label: string }[] = [
  { id: "recent", label: "Recent" },
  { id: "title", label: "Title" },
  { id: "author", label: "Author" },
];

/** Neutral pill, same vocabulary as the tag pills in the feed cards. */
const FILTER_PILL_BASE =
  "rounded-md border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.1em] transition";
const FILTER_PILL_OFF =
  "border-gray-200/20 bg-gray-50/90 text-gray-700 hover:bg-gray-200/90 dark:border-white/[0.03] dark:bg-white/[0.04] dark:text-gray-300 dark:hover:bg-white/[0.08]";
const FILTER_PILL_ON =
  "border-primary-black/15 bg-primary-black text-primary-white dark:border-white/20 dark:bg-textDark dark:text-primary-black";

function searchableText(item: LibraryItem): string {
  return [item.title, item.author, item.note, ...(item.tags ?? [])]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function tagPathToChipLabel(path: string): string {
  const n = normalizeLibraryTagPath(path);
  const i = n.indexOf("/");
  const rest = i >= 0 ? n.slice(i + 1).trim() : n;
  return rest.replace(/-/g, " ");
}

/** Two-column masonry on md+, single column below — same split as the home grid. */
function LibraryMasonryGrid({
  items,
  onTagPathSelect,
}: {
  items: LibraryItem[];
  onTagPathSelect?: (path: string) => void;
}) {
  const { left, right } = useMemo(() => {
    const l: LibraryItem[] = [];
    const r: LibraryItem[] = [];
    items.forEach((item, i) => (i % 2 === 0 ? l : r).push(item));
    return { left: l, right: r };
  }, [items]);

  return (
    <>
      <div className="flex flex-col gap-5 sm:gap-6 md:hidden">
        {items.map((item) => (
          <div key={item.id} className="min-w-0">
            <LibraryItemCard item={item} onTagPathSelect={onTagPathSelect} />
          </div>
        ))}
      </div>
      <div className="hidden min-w-0 md:flex md:flex-row md:items-start md:gap-6">
        {[left, right].map((column, i) => (
          <div
            key={i}
            className="flex min-w-0 flex-1 flex-col gap-5 sm:gap-6"
          >
            {column.map((item) => (
              <div key={item.id} className="min-w-0">
                <LibraryItemCard
                  item={item}
                  onTagPathSelect={onTagPathSelect}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

interface LibraryFeedProps {
  items: LibraryItem[];
}

export default function LibraryFeed({ items: allItems }: LibraryFeedProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const isSearchRefreshing = searchQuery !== deferredSearchQuery;
  const [viewMode, setViewMode] = useState<LibraryViewMode>("grid");
  const [selectedTypes, setSelectedTypes] = useState<LibraryItemType[]>([]);
  const [recommendedOnly, setRecommendedOnly] = useState(false);
  const [sortKey, setSortKey] = useState<LibrarySortKey>("recent");
  const [tagPathFilter, setTagPathFilter] = useState<string | null>(null);

  /** Only offer type pills for types the data actually contains. */
  const availableTypes = useMemo(() => {
    const present = new Set(allItems.map((item) => item.type));
    return LIBRARY_ITEM_TYPES.filter((t) => present.has(t));
  }, [allItems]);

  const hasRecommended = useMemo(
    () => allItems.some((item) => item.recommended),
    [allItems]
  );

  const onTagPathSelect = useCallback((path: string) => {
    const next = normalizeLibraryTagPath(path);
    const lower = next.toLowerCase();
    setTagPathFilter((cur) =>
      cur && normalizeLibraryTagPath(cur).toLowerCase() === lower ? null : next
    );
  }, []);

  const toggleType = useCallback((type: LibraryItemType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  }, []);

  const afterType = useMemo(
    () =>
      selectedTypes.length === 0
        ? allItems
        : allItems.filter((item) => selectedTypes.includes(item.type)),
    [allItems, selectedTypes]
  );

  const afterRecommended = useMemo(
    () =>
      recommendedOnly ? afterType.filter((item) => item.recommended) : afterType,
    [afterType, recommendedOnly]
  );

  const afterTag = useMemo(() => {
    if (!tagPathFilter) return afterRecommended;
    const needle = normalizeLibraryTagPath(tagPathFilter).toLowerCase();
    return afterRecommended.filter((item) =>
      itemHasLibraryTagPath(item.tags, undefined, needle)
    );
  }, [afterRecommended, tagPathFilter]);

  const afterSearch = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();
    if (!q) return afterTag;
    return afterTag.filter((item) => searchableText(item).includes(q));
  }, [afterTag, deferredSearchQuery]);

  const items = useMemo(() => {
    const sorted = [...afterSearch];
    switch (sortKey) {
      case "title":
        return sorted.sort((a, b) => a.title.localeCompare(b.title));
      case "author":
        return sorted.sort((a, b) =>
          (a.author ?? "￿").localeCompare(b.author ?? "￿")
        );
      default:
        return sorted.sort((a, b) => libraryItemSortTimestamp(b) - libraryItemSortTimestamp(a));
    }
  }, [afterSearch, sortKey]);

  const emptyMessage =
    allItems.length === 0
      ? "Nothing in the library yet."
      : afterType.length === 0
        ? "No items of this kind."
        : afterRecommended.length === 0
          ? "Nothing recommended in this selection."
          : afterTag.length === 0
            ? "No items match this tag."
            : "No results match your search.";

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      {/* One scroll surface: sticky controls, cards flow below — as on home. */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain max-md:grow-0 max-md:flex-none max-md:overflow-visible max-md:min-h-0">
        {/* Right padding inside the scrollport so the scrollbar sits at the pane edge. */}
        <div className="max-md:pr-0 md:pr-[max(1rem,env(safe-area-inset-right))]">
          <div className="sticky top-0 z-20 border-b-0 pb-4 pt-[max(1rem,env(safe-area-inset-top))]">
            <div className="flex flex-col gap-2 rounded-2xl border-0 bg-primary-white/80 px-2 py-2 text-sm text-primary-black backdrop-blur-md dark:bg-zinc-900/55 sm:px-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                <div
                  role="search"
                  aria-label="Search library"
                  className="min-w-0 flex-1"
                >
                  <div className="flex min-w-0 items-center gap-2 rounded-xl bg-gray-100/85 px-3 py-2 dark:bg-zinc-800/80">
                    {tagPathFilter ? (
                      <span className="flex min-w-0 shrink items-center gap-1">
                        <span
                          id="library-tag-filter"
                          className="max-w-[min(12rem,40vw)] truncate rounded-md border border-gray-200/20 bg-gray-50/90 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.1em] text-gray-700 dark:border-white/[0.03] dark:bg-white/[0.04] dark:text-gray-300"
                          title={tagPathToChipLabel(tagPathFilter)}
                        >
                          {tagPathToChipLabel(tagPathFilter)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setTagPathFilter(null)}
                          className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-200/80 hover:text-primary-black dark:text-gray-400 dark:hover:bg-white/[0.08] dark:hover:text-textDark"
                          aria-label="Clear tag filter"
                        >
                          <X className="size-3.5" strokeWidth={2} aria-hidden />
                        </button>
                      </span>
                    ) : null}
                    <Search
                      className={
                        isSearchRefreshing
                          ? "size-4 shrink-0 animate-pulse text-gray-400 opacity-70 dark:text-white/40"
                          : "size-4 shrink-0 text-gray-400 dark:text-white/40"
                      }
                      aria-hidden
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search the library…"
                      className="min-w-0 flex-1 border-0 bg-transparent text-sm text-primary-black placeholder:text-gray-400 outline-none ring-0 dark:text-textDark dark:placeholder:text-gray-500"
                      aria-label="Search by title, author, note, or tag"
                      aria-describedby={
                        tagPathFilter ? "library-tag-filter" : undefined
                      }
                    />
                  </div>
                </div>
                <IconWordSegmentedToggle
                  className="w-full shrink-0 sm:w-auto sm:max-w-none"
                  options={VIEW_TOGGLE_OPTIONS}
                  value={viewMode}
                  onChange={(id) => setViewMode(id as LibraryViewMode)}
                  ariaLabel="Library layout"
                  showLabels={false}
                />
              </div>

              {allItems.length > 0 ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-1">
                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    role="group"
                    aria-label="Filter by kind"
                  >
                    {availableTypes.map((type) => {
                      const active = selectedTypes.includes(type);
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => toggleType(type)}
                          aria-pressed={active}
                          className={`${FILTER_PILL_BASE} ${active ? FILTER_PILL_ON : FILTER_PILL_OFF}`}
                        >
                          {TYPE_LABELS[type]}
                        </button>
                      );
                    })}
                    {hasRecommended ? (
                      <button
                        type="button"
                        onClick={() => setRecommendedOnly((v) => !v)}
                        aria-pressed={recommendedOnly}
                        className={`${FILTER_PILL_BASE} ${recommendedOnly ? FILTER_PILL_ON : FILTER_PILL_OFF}`}
                      >
                        Recommended
                      </button>
                    ) : null}
                  </div>

                  <div className="ml-auto flex items-center gap-1.5">
                    <label
                      htmlFor="library-sort"
                      className="font-mono text-[10px] uppercase tracking-[0.1em] text-primary-black/40 dark:text-textDark/45"
                    >
                      Sort
                    </label>
                    <select
                      id="library-sort"
                      value={sortKey}
                      onChange={(e) =>
                        setSortKey(e.target.value as LibrarySortKey)
                      }
                      className="cursor-pointer rounded-md border border-gray-200/20 bg-gray-50/90 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.1em] text-gray-700 outline-none dark:border-white/[0.03] dark:bg-white/[0.04] dark:text-gray-300"
                    >
                      {SORT_OPTIONS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          <section
            aria-label="Library items"
            aria-busy={isSearchRefreshing}
            className={
              isSearchRefreshing
                ? "relative z-0 min-w-0 px-0 transition-opacity duration-200 ease-out opacity-60 pointer-events-none"
                : "relative z-0 min-w-0 px-0 transition-opacity duration-200 ease-out opacity-100"
            }
          >
            {items.length === 0 ? (
              <p className="py-8 text-sm text-gray-500 dark:text-gray-400">
                {emptyMessage}
              </p>
            ) : viewMode === "list" ? (
              <ul className="flex flex-col gap-y-2">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex min-h-9 min-w-0 items-center"
                  >
                    <LibraryItemCard item={item} layout="list" />
                  </li>
                ))}
              </ul>
            ) : (
              <LibraryMasonryGrid
                items={items}
                onTagPathSelect={onTagPathSelect}
              />
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
