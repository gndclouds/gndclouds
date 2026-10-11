import type { Metadata } from "next";
import LibraryLanding from "@/components/landing/library-landing";
import { getLibraryData } from "@/queries/library";

const DESCRIPTION =
  "Books, papers, articles, and talks worth keeping — what I'm reading now and what stuck.";

export const metadata: Metadata = {
  title: "Library",
  description: DESCRIPTION,
  openGraph: {
    title: "Library",
    description: DESCRIPTION,
    url: "/library",
  },
  twitter: {
    title: "Library",
    description: DESCRIPTION,
  },
};

/**
 * `public/data/library.json` is written by an external project and committed,
 * so re-check it periodically rather than baking it in at build time.
 */
export const revalidate = 300;

function formatUpdated(generatedAt: string | null): string | undefined {
  if (!generatedAt) return undefined;
  const d = new Date(generatedAt);
  if (Number.isNaN(d.getTime())) return undefined;
  return `Updated ${d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}`;
}

export default async function LibraryPage() {
  const { items, generatedAt } = await getLibraryData();

  return (
    <LibraryLanding
      items={items}
      title="Library"
      description={DESCRIPTION}
      metaLine={formatUpdated(generatedAt)}
    />
  );
}
