import { readFile } from "fs/promises";
import path from "path";
import { EMPTY_LIBRARY, parseLibraryData } from "@/lib/library-item";

/**
 * The library is a reading list generated outside this repo and committed to
 * `public/data/library.json` (same pattern as `public/data/feed.json`). Nothing
 * here calls an external API at request time, so a slow or dead upstream can
 * never stall a build. See `public/data/README-library.md` for the contract.
 *
 * Server-only: the schema and parsing live in `@/lib/library-item` so client
 * components can import the types without pulling `fs` into the bundle.
 */

export {
  LIBRARY_ITEM_TYPES,
  LIBRARY_ITEM_STATUSES,
  type LibraryItem,
  type LibraryItemType,
  type LibraryItemStatus,
  type LibraryData,
} from "@/lib/library-item";

const LIBRARY_JSON_PATH = path.join(
  process.cwd(),
  "public",
  "data",
  "library.json"
);

export async function getLibraryData() {
  let fileContent: string;
  try {
    fileContent = await readFile(LIBRARY_JSON_PATH, "utf-8");
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error
        ? (error as NodeJS.ErrnoException).code
        : undefined;
    if (code !== "ENOENT") {
      console.error("Error reading library.json:", error);
    }
    return EMPTY_LIBRARY;
  }

  try {
    return parseLibraryData(JSON.parse(fileContent));
  } catch (error) {
    console.error("library.json is not valid JSON:", error);
    return EMPTY_LIBRARY;
  }
}
