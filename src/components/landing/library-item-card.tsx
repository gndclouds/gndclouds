"use client";

import { useState, type ReactNode } from "react";
import {
  BookOpen,
  FileText,
  Newspaper,
  Play,
  Star,
  type LucideIcon,
} from "lucide-react";
import LibraryTagsGrouped from "@/components/landing/library-tags-grouped";
import type { LibraryItem, LibraryItemType } from "@/lib/library-item";

/** Same flat card shell as the home feed (`LANDING_IMAGE_CARD_LINK`). */
const CARD_SHELL =
  "group box-border flex min-h-0 flex-col overflow-hidden rounded-2xl border border-primary-black/[0.08] bg-primary-white dark:border-white/[0.08] dark:bg-zinc-900";

const IMAGE_CORNER_MONO =
  "pointer-events-none absolute top-2.5 z-10 max-w-[48%] font-mono text-[10px] tracking-wide text-primary-black/40 tabular-nums dark:text-textDark/45";

const CARD_TAGS_CLASS =
  "mt-2 flex flex-wrap items-start gap-x-4 gap-y-2 text-gray-600 dark:text-gray-400";

const LIST_ROW_CLASS =
  "group flex w-full items-center justify-between gap-2 rounded-lg px-3 py-1.5 min-h-9 text-primary-black transition-[background-color,opacity] hover:bg-gray-100 dark:text-textDark dark:hover:bg-white/[0.06]";

/** Mono corner tags, in the same register as PRJCT / JRNL / LOG. */
const TYPE_CONFIG: Record<
  LibraryItemType,
  { shortLabel: string; Icon: LucideIcon; label: string }
> = {
  book: { shortLabel: "BOOK", Icon: BookOpen, label: "Book" },
  article: { shortLabel: "ARTCL", Icon: Newspaper, label: "Article" },
  paper: { shortLabel: "PAPER", Icon: FileText, label: "Paper" },
  video: { shortLabel: "VIDEO", Icon: Play, label: "Video" },
};

const STATUS_LABEL = {
  reading: "Reading",
  finished: "Finished",
  queued: "Queued",
} as const;

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}.${m}.${day}`;
}

/** Upper-right corner date, mirroring the feed cards. */
function cornerDate(item: LibraryItem): string {
  const raw = item.finishedAt ?? item.addedAt;
  return raw ? formatDate(raw) : "";
}

/**
 * Library covers come from arbitrary publisher hosts that the generating
 * project can change at any time, so this stays a plain `img` rather than
 * `next/image` — a new host must never break the page over a missing entry in
 * `next.config.mjs` `images.remotePatterns`.
 */
function CoverImage({ item }: { item: LibraryItem }) {
  const [failed, setFailed] = useState(false);
  const { Icon } = TYPE_CONFIG[item.type];

  if (!item.coverImage || failed) {
    return (
      <div
        className="flex aspect-[3/2] w-full items-center justify-center bg-primary-gray/60 dark:bg-zinc-800/90"
        aria-hidden
      >
        <Icon
          className="size-8 text-primary-black/15 dark:text-textDark/20"
          strokeWidth={1.5}
        />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={item.coverImage}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="max-h-[min(68vh,560px)] h-auto w-full object-contain dark:brightness-[0.88] dark:contrast-[1.05]"
    />
  );
}

function ProgressBar({ progress }: { progress: number }) {
  const pct = Math.round(progress * 100);
  return (
    <div className="mt-3">
      <div
        className="h-1 w-full overflow-hidden rounded-full bg-primary-black/[0.08] dark:bg-white/[0.08]"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Reading progress"
      >
        <div
          className="h-full rounded-full bg-primary-black/45 dark:bg-textDark/45"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-1 font-mono text-[10px] tabular-nums text-primary-black/40 dark:text-textDark/45">
        {pct}%
      </p>
    </div>
  );
}

function StatusChip({ item }: { item: LibraryItem }) {
  if (!item.status) return null;
  return (
    <span className="inline-block rounded-md border border-gray-200/20 bg-gray-50/90 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.1em] text-gray-700 dark:border-white/[0.03] dark:bg-white/[0.04] dark:text-gray-300">
      {STATUS_LABEL[item.status]}
    </span>
  );
}

/** Wraps in an external link only when the item has a url. */
function CardFrame({
  item,
  className,
  children,
}: {
  item: LibraryItem;
  className: string;
  children: ReactNode;
}) {
  if (!item.url) {
    return <div className={className}>{children}</div>;
  }
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noreferrer"
      className={className}
      data-umami-event="library-item-open"
    >
      {children}
    </a>
  );
}

function LibraryGridCard({
  item,
  onTagPathSelect,
}: {
  item: LibraryItem;
  onTagPathSelect?: (path: string) => void;
}) {
  const config = TYPE_CONFIG[item.type];
  const date = cornerDate(item);
  const showProgress =
    item.status === "reading" &&
    typeof item.progress === "number" &&
    item.progress > 0;

  return (
    <CardFrame item={item} className={CARD_SHELL}>
      <div className="p-3 pb-0">
        <div className="relative w-full shrink-0 overflow-hidden rounded-xl bg-primary-gray/60 dark:bg-zinc-800/90">
          <span className={`${IMAGE_CORNER_MONO} left-2.5`} aria-hidden>
            {config.shortLabel}
          </span>
          <span
            className={`${IMAGE_CORNER_MONO} right-2.5 text-right`}
            aria-hidden
          >
            {date}
          </span>
          <CoverImage item={item} />
        </div>
      </div>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-snug text-primary-black line-clamp-2 dark:text-textDark">
            {item.title}
          </h3>
          {item.recommended ? (
            <Star
              className="mt-0.5 size-3.5 shrink-0 fill-current text-secondary-yellow"
              aria-label="Recommended"
            />
          ) : null}
        </div>

        {item.author ? (
          <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
            {item.author}
          </p>
        ) : null}

        {item.note ? (
          <p className="mt-1.5 text-sm leading-relaxed text-gray-500 line-clamp-3 dark:text-gray-400">
            {item.note}
          </p>
        ) : null}

        {showProgress ? <ProgressBar progress={item.progress!} /> : null}

        <div className={CARD_TAGS_CLASS}>
          <StatusChip item={item} />
          {item.tags?.length ? (
            <LibraryTagsGrouped
              tags={item.tags}
              onTagPathSelect={onTagPathSelect}
            />
          ) : null}
        </div>
      </div>
    </CardFrame>
  );
}

function LibraryListRow({ item }: { item: LibraryItem }) {
  const config = TYPE_CONFIG[item.type];
  const date = cornerDate(item);

  return (
    <CardFrame item={item} className={LIST_ROW_CLASS}>
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <span
          className="inline-flex size-7 shrink-0 items-center justify-center text-primary-black/55 dark:text-textDark/55"
          aria-hidden
        >
          <config.Icon size={14} strokeWidth={2} />
        </span>
        <span className="min-w-0 truncate text-sm font-medium">
          {item.title}
        </span>
        {item.author ? (
          <span className="hidden min-w-0 shrink truncate text-sm text-gray-500 dark:text-gray-400 sm:inline">
            {item.author}
          </span>
        ) : null}
        {item.recommended ? (
          <Star
            className="size-3 shrink-0 fill-current text-secondary-yellow"
            aria-label="Recommended"
          />
        ) : null}
      </span>
      <span className="shrink-0 font-mono text-[10px] tabular-nums text-primary-black/40 dark:text-textDark/45">
        {date}
      </span>
    </CardFrame>
  );
}

interface LibraryItemCardProps {
  item: LibraryItem;
  layout?: "grid" | "list";
  onTagPathSelect?: (path: string) => void;
}

export default function LibraryItemCard({
  item,
  layout = "grid",
  onTagPathSelect,
}: LibraryItemCardProps) {
  if (layout === "list") {
    return <LibraryListRow item={item} />;
  }
  return <LibraryGridCard item={item} onTagPathSelect={onTagPathSelect} />;
}

export { TYPE_CONFIG as LIBRARY_TYPE_CONFIG };
