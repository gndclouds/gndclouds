"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Box, Library, ScrollText } from "lucide-react";

const KIND_CONFIG = {
  projects: { badge: "Project", Icon: Box, color: "#0068e2" },
  journals: { badge: "Journal", Icon: BookOpen, color: "#fadc4b" },
  logs: { badge: "Log", Icon: ScrollText, color: "#04b53b" },
  library: { badge: "Library", Icon: Library, color: "#b45e06" },
} as const;

export type LandingListingSidebarKind = keyof typeof KIND_CONFIG;

const SECTION_NAV = [
  { label: "Journals", href: "/journals", umami: "listing-nav-journals" },
  { label: "Projects", href: "/projects", umami: "listing-nav-projects" },
  { label: "Logs", href: "/logs", umami: "listing-nav-logs" },
  { label: "Library", href: "/library", umami: "listing-nav-library" },
] as const;

interface LandingListingSidebarContentProps {
  kind: LandingListingSidebarKind;
  title: string;
  description: string;
  entryCount: number;
  /** e.g. `/api/projects/rss.xml` */
  rssHref?: string;
  /** Small line under the entry count, e.g. "Updated 4 Oct 2026". */
  metaLine?: string;
  /** Rendered below the section nav. */
  children?: ReactNode;
}

/**
 * The left column of a listing page: back link, kind badge, title, blurb,
 * entry count, and the section nav. Shared by HomeLanding's `projects`
 * variant and `/library` so the two columns stay visually identical.
 */
export default function LandingListingSidebarContent({
  kind,
  title,
  description,
  entryCount,
  rssHref,
  metaLine,
  children,
}: LandingListingSidebarContentProps) {
  const config = KIND_CONFIG[kind];

  return (
    <>
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-600 transition-colors hover:text-primary-black dark:text-gray-400 dark:hover:text-textDark"
        data-umami-event={`listing-back-home-${kind}`}
      >
        <ArrowLeft className="size-4 shrink-0" aria-hidden />
        Home
      </Link>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200/90 bg-primary-gray/80 px-2.5 py-1 text-xs font-medium text-primary-black dark:border-gray-600 dark:bg-zinc-800/80 dark:text-textDark">
          <span
            className="inline-flex size-6 items-center justify-center rounded-full"
            style={{ backgroundColor: `${config.color}24` }}
          >
            <config.Icon
              size={14}
              style={{ color: config.color }}
              aria-hidden
            />
          </span>
          {config.badge}
        </span>
      </div>

      <h1 className="text-2xl font-semibold leading-tight tracking-tight text-gray-900 dark:text-textDark sm:text-3xl">
        {title}
      </h1>

      <p className="mt-4 text-base leading-relaxed text-gray-600 dark:text-gray-400 sm:text-lg">
        {description}
      </p>

      <p className="mt-6 text-sm tabular-nums text-gray-500 dark:text-gray-500">
        {entryCount} {entryCount === 1 ? "entry" : "entries"}
      </p>

      {metaLine ? (
        <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
          {metaLine}
        </p>
      ) : null}

      {rssHref ? (
        <p className="mt-4">
          <a
            href={rssHref}
            className="text-sm font-medium text-primary-black underline underline-offset-2 hover:text-gray-800 dark:text-textDark dark:hover:text-white"
            data-umami-event="listing-rss"
          >
            RSS feed
          </a>
        </p>
      ) : null}

      <nav
        aria-label="Main sections"
        className="mt-8 border-t border-gray-200/90 pt-8 dark:border-gray-600/50"
      >
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {SECTION_NAV.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="text-base font-medium text-gray-800 transition-colors hover:text-primary-black dark:text-textDark dark:hover:text-white sm:text-lg"
                data-umami-event={item.umami}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {children}
    </>
  );
}
