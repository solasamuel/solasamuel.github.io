// Builds the Pagefind search index from the published posts, after Eleventy
// has written the site. Only posts are indexed, given to Pagefind one by one
// (with no page marked, Pagefind would index every page). With no posts no
// index is written, and the Writing pages show no search field.
import { readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import * as pagefind from "pagefind";

// Pagefind's ready-made interfaces; the site uses its own small script.
const UNUSED = /(-ui\.(js|css)|-highlight\.js)$/;

/** Indexes the given pages ({ url, content }) into <outputDir>/pagefind. */
export async function buildSearchIndex(outputDir, pages) {
  const out = join(outputDir, "pagefind");
  rmSync(out, { recursive: true, force: true });
  if (!pages.length) return 0;
  const { index, errors } = await pagefind.createIndex();
  try {
    if (errors.length) throw new Error(errors.join("\n"));
    for (const { url, content } of pages) {
      const added = await index.addHTMLFile({ url, content });
      if (added.errors.length) throw new Error(`${url}: ${added.errors.join("\n")}`);
    }
    const written = await index.writeFiles({ outputPath: out });
    if (written.errors.length) throw new Error(written.errors.join("\n"));
  } finally {
    await pagefind.close();
  }
  for (const f of readdirSync(out)) if (UNUSED.test(f)) rmSync(join(out, f));
  return pages.length;
}
