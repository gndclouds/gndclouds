"use client";

import LandingSiteFooter from "@/components/landing/landing-site-footer";
import LandingListingSidebarContent from "@/components/landing/landing-listing-sidebar-content";
import LibraryFeed from "@/components/landing/library-feed";
import type { LibraryItem } from "@/lib/library-item";

interface LibraryLandingProps {
  items: LibraryItem[];
  title: string;
  description: string;
  /** Rendered under the entry count, e.g. "Updated 4 Oct 2026". */
  metaLine?: string;
}

/**
 * `/library` in the home layout: viewport-tall split columns, intro panel on
 * the left, sticky search + cards on the right. Same chrome as HomeLanding's
 * `projects` variant, with library-specific cards in the right column.
 */
export default function LibraryLanding({
  items,
  title,
  description,
  metaLine,
}: LibraryLandingProps) {
  return (
    <main className="min-h-screen w-full flex flex-col overflow-x-hidden bg-primary-gray text-primary-black font-inter max-md:overflow-y-auto md:h-[100dvh] md:max-h-[100dvh] md:min-h-0 md:overflow-hidden dark:bg-backgroundDark dark:text-textDark">
      <div className="flex min-h-0 flex-1 flex-col max-md:flex-none md:flex-row">
        {/* Left: intro — scrolls inside a viewport-tall column on md+ */}
        <div className="flex w-full max-w-full flex-col bg-primary-gray md:min-h-0 md:w-1/3 md:min-w-0 md:overflow-hidden px-4 py-4 sm:p-6 max-md:pb-0 md:pt-4 md:pb-4 md:pl-2 md:pr-2 dark:bg-backgroundDark">
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-primary-white max-md:flex-none dark:bg-[#242424] px-6 py-8 sm:px-7 sm:py-9 text-gray-800 dark:text-textDark">
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain [scrollbar-gutter:stable]">
              <LandingListingSidebarContent
                kind="library"
                title={title}
                description={description}
                entryCount={items.length}
                metaLine={metaLine}
              />
            </div>

            <div className="relative z-10 shrink-0 bg-primary-white pt-2 dark:bg-[#242424] sm:pt-3">
              <LandingSiteFooter variant="default" embedded className="mt-0" />
            </div>
          </div>
        </div>

        {/* Right: sticky search + cards */}
        <div className="flex min-h-0 max-md:min-h-0 w-full max-w-full flex-1 flex-col px-4 pb-0 pt-0 sm:px-6 md:w-2/3 md:min-w-0 md:pb-0 md:pl-4 md:pr-0">
          <LibraryFeed items={items} />
        </div>
      </div>
    </main>
  );
}
