import { BookOpen, Box, Library, ScrollText, type LucideIcon } from "lucide-react";

/**
 * GND-021 — one source of truth for what a content type looks like.
 *
 * Shape carries the meaning so the vocabulary survives greyscale and
 * colour-blindness; colour is decorative. Previously this lived in three
 * places that had already drifted apart (`landing-item-card.tsx` TYPE_CONFIG,
 * `landing-item-card.tsx` LIST_TYPE_ICON, and `landing-listing-sidebar-content.tsx`
 * KIND_CONFIG, which carried a `logs` entry nothing used).
 */

/** The primitive drawn by `ContentTypeMark`. */
export type ContentTypeShape = "circle" | "triangle" | "square" | "ring";

export interface ContentTypeConfig {
  /** Sidebar badge / list label. */
  label: string;
  /** Mono catalogue tag in a card's top-left corner. */
  shortLabel: string;
  shape: ContentTypeShape;
  /** Decorative only — never the sole carrier of meaning. */
  color: string;
  /** Detail route prefix; `null` when items link out instead. */
  routePrefix: string | null;
  /** Retained so list rows can fall back to an icon where a shape reads poorly. */
  Icon: LucideIcon;
}

export const CONTENT_TYPES = {
  journal: {
    label: "Journal",
    shortLabel: "JRNL",
    // Continuous, recurring, undirected.
    shape: "circle",
    color: "#fadc4b",
    routePrefix: "/journal",
    Icon: BookOpen,
  },
  project: {
    label: "Project",
    shortLabel: "PRJCT",
    // Directed — it has an apex and points somewhere.
    shape: "triangle",
    color: "#0068e2",
    routePrefix: "/project",
    Icon: Box,
  },
  log: {
    label: "Log",
    shortLabel: "LOG",
    // Discrete, uniform, stackable.
    shape: "square",
    color: "#04b53b",
    routePrefix: "/log",
    Icon: ScrollText,
  },
  library: {
    label: "Library",
    shortLabel: "LIB",
    // Journal-ish, but not mine — hence hollow.
    shape: "ring",
    color: "#b45e06",
    routePrefix: null,
    Icon: Library,
  },
} as const satisfies Record<string, ContentTypeConfig>;

export type ContentTypeKey = keyof typeof CONTENT_TYPES;

export function getContentType(key: ContentTypeKey): ContentTypeConfig {
  return CONTENT_TYPES[key];
}

/** `/journal/my-slug`, or null for types that link out (library). */
export function getContentTypeHref(
  key: ContentTypeKey,
  slug: string
): string | null {
  const prefix = CONTENT_TYPES[key].routePrefix;
  return prefix ? `${prefix}/${slug}` : null;
}
