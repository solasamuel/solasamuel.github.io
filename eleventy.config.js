import { readdirSync, readFileSync } from "node:fs";
import { load as loadYaml } from "js-yaml";
import { renderChart } from "./lib/chart.js";
import { renderInert, renderStatus, renderTable } from "./lib/components.js";
import { escapeHtml } from "./lib/escape.js";
import { validatePost } from "./lib/frontmatter.js";
import { contentSecurityPolicy } from "./lib/csp.js";
import { buildSearchIndex } from "./lib/search-index.js";
import { copyCards, postCard } from "./lib/social-cards.js";
import { HEAD_SCRIPT } from "./lib/head-script.js";
import { byMonth, logEntries, validateLog } from "./lib/log.js";
import { readingMinutes } from "./lib/reading-time.js";

const PRODUCTION = process.env.ELEVENTY_ENV === "production";

// Dates are calendar days, so they are formatted in UTC: a YAML date such as
// 2026-12-22 is midnight UTC and must not shift to the day before.
const fmt = (options) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" });
const DAY_MONTH_YEAR = fmt({ day: "numeric", month: "short", year: "numeric" });
const DAY_MONTH = fmt({ day: "numeric", month: "short" });

const isPost = (inputPath) => /\/writing\/posts\/[^/]+\.md$/.test(inputPath);

// The post's own front matter, read from the file, so validation sees only
// what the author wrote and not data inherited from the site.
// js-yaml 5 reads YAML 1.2, which has no date type, so YYYY-MM-DD values in
// the date fields are turned into dates here.
function frontMatter(inputPath) {
  const source = readFileSync(inputPath, "utf8");
  const m = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const data = m ? (loadYaml(m[1]) ?? {}) : {};
  const toDate = (v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00Z`) : v);
  for (const key of ["date", "updated"]) data[key] = toDate(data[key]);
  if (Array.isArray(data.corrections)) {
    for (const c of data.corrections) if (c && typeof c === "object") c.date = toDate(c.date);
  }
  for (const key of ["date", "updated"]) if (data[key] === undefined) delete data[key];
  return data;
}

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z]+;|&#\d+;/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-");

export default function (eleventyConfig) {
  eleventyConfig.setServerOptions({ port: 8080 });

  // Eleventy skips whatever .gitignore lists by default. The input is only
  // src/, where nothing is ignored, and the fixture builds in the tests copy
  // src/ under .cache/, which .gitignore does list; so it is turned off.
  // node_modules and the output folder are still skipped by Eleventy itself.
  eleventyConfig.setUseGitIgnore(false);

  eleventyConfig.addDataExtension("yml,yaml", (contents) => loadYaml(contents));
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  // The site icon sits at the root, where browsers and phones look for it.
  eleventyConfig.addPassthroughCopy({ "src/favicon.ico": "favicon.ico", "src/apple-touch-icon.png": "apple-touch-icon.png" });

  // Posts: the build stops on invalid front matter, drafts included, and
  // drafts are left out of production builds entirely.
  eleventyConfig.addPreprocessor("posts", "md", (data) => {
    const inputPath = data.page.inputPath;
    if (!isPost(inputPath)) return;
    const errors = validatePost(frontMatter(inputPath));
    if (errors.length) {
      throw new Error(`Invalid front matter in ${inputPath}:\n  - ${errors.join("\n  - ")}`);
    }
    if (data.draft && PRODUCTION) return false;
  });

  // Each post's link-preview card (posts.11tydata.js asks for it).
  eleventyConfig.addGlobalData("postCard", () => (data) => postCard(data, { strict: PRODUCTION }));

  eleventyConfig.addCollection("posts", (api) =>
    api
      .getAll()
      .filter((item) => isPost(item.inputPath))
      .sort((a, b) => a.date - b.date),
  );

  // Markdown: code fences get the language bar, and headings get ids so the
  // post's "On this page" list can link to them.
  eleventyConfig.amendLibrary("md", (md) => {
    md.renderer.rules.fence = (tokens, idx) => {
      const token = tokens[idx];
      const lang = token.info.trim().split(/\s+/)[0];
      const bar = lang ? `<div class="code-block__lang">${escapeHtml(lang)}</div>` : "";
      return `<div class="code-block">${bar}<pre tabindex="0"><code>${escapeHtml(token.content)}</code></pre></div>\n`;
    };
    const heading = md.renderer.rules.heading_open ?? ((t, i, o, e, self) => self.renderToken(t, i, o));
    md.renderer.rules.heading_open = (tokens, idx, options, env, self) => {
      const token = tokens[idx];
      if (["h2", "h3"].includes(token.tag) && !token.attrGet("id")) {
        const text = tokens[idx + 1].children.map((c) => c.content).join("");
        token.attrSet("id", slugify(text));
      }
      return heading(tokens, idx, options, env, self);
    };
  });

  // The theme script is written into every page exactly as lib/head-script.js
  // has it, so the hash in the security policy always matches.
  eleventyConfig.addShortcode("headScript", () => HEAD_SCRIPT);
  eleventyConfig.addShortcode("contentSecurityPolicy", (search) => contentSecurityPolicy({ search: !!search }));

  // The search index and the posts' link-preview cards, from the posts just written.
  // (`directories.output` follows --output; `dir.output` does not.)
  eleventyConfig.on("eleventy.after", async ({ directories, results }) => {
    const posts = results.filter((r) => r.inputPath.includes("/writing/posts/") && r.url);
    await buildSearchIndex(directories.output, posts);
    copyCards(directories.input, directories.output, posts);
  });

  // Post components. `chart` draws the table the post's front matter names;
  // `datatable` numbers tables in the order the front matter lists them.
  eleventyConfig.addShortcode("datatable", function (name) {
    const tables = this.ctx?.tables ?? {};
    if (!tables[name]) throw new Error(`datatable: no table named "${name}" in ${this.page.inputPath}`);
    return renderTable(tables[name], Object.keys(tables).indexOf(name) + 1);
  });
  eleventyConfig.addShortcode("chart", function () {
    const name = this.ctx?.chart;
    const table = this.ctx?.tables?.[name];
    if (!table) throw new Error(`chart: front matter names no chart table in ${this.page.inputPath}`);
    return renderChart(table);
  });
  eleventyConfig.addPairedShortcode("inert", (content) => renderInert(content));
  eleventyConfig.addShortcode("status", (status) => renderStatus(status));

  eleventyConfig.addFilter("dateDisplay", (d) => DAY_MONTH_YEAR.format(new Date(d)));
  eleventyConfig.addFilter("dateShort", (d) => DAY_MONTH.format(new Date(d)));
  eleventyConfig.addFilter("dateIso", (d) => new Date(d).toISOString().slice(0, 10));
  eleventyConfig.addFilter("year", (d) => new Date(d).getUTCFullYear());
  eleventyConfig.addFilter("dateRfc822", (d) => new Date(d).toUTCString());

  // Root-relative links and images made absolute, for feed readers.
  eleventyConfig.addFilter("absoluteLinks", (html, base) =>
    String(html).replace(/\b(href|src)="\/(?!\/)/g, `$1="${base}/`),
  );

  // "1 piece", "2 pieces".
  eleventyConfig.addFilter("plural", (n, one, many) => `${n} ${n === 1 ? one : many}`);

  // Published posts, newest first, optionally only one pillar's.
  eleventyConfig.addFilter("newestFirst", (posts, pillar) =>
    [...(posts ?? [])].reverse().filter((p) => !pillar || p.data.pillar === pillar),
  );
  eleventyConfig.addFilter("readingMinutes", (html) => readingMinutes(html));

  // The first item in a list whose `attr` equals `value`.
  eleventyConfig.addFilter("findBy", (list, attr, value) => (list ?? []).find((x) => x[attr] === value));

  // Headings of a rendered post, for its "On this page" list.
  eleventyConfig.addFilter("toc", (html) =>
    [...String(html).matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)].map((m) => ({
      id: m[1],
      text: m[2].replace(/<[^>]+>/g, "").trim(),
    })),
  );

  // Splits a rendered post at a closing "References" heading, so the template
  // can place the limitations box before the references, as the design does.
  eleventyConfig.addFilter("splitReferences", (html) => {
    const at = String(html).indexOf('<h2 id="references">');
    return at < 0 ? [html, ""] : [html.slice(0, at), html.slice(at)];
  });

  // All log entries, newest year first, each year's file order kept.
  // Research log entries, newest first, optionally one year's. Home uses
  // this on every build, so a mistake in the log data stops the build.
  eleventyConfig.addFilter("logEntries", (log, year) => {
    const errors = validateLog(log);
    if (errors.length) throw new Error(`Invalid research log data:\n  - ${errors.join("\n  - ")}`);
    return logEntries(log, year);
  });
  eleventyConfig.addFilter("byMonth", byMonth);

  // Every correction to a published post, newest first, with its post.
  eleventyConfig.addFilter("allCorrections", (posts) =>
    (posts ?? [])
      .flatMap((post) => (post.data.corrections ?? []).map((c) => ({ ...c, post })))
      .sort((a, b) => new Date(b.date) - new Date(a.date)),
  );

  // The years that have a log file, newest first, for the year pages.
  eleventyConfig.addGlobalData("logYears", () =>
    readdirSync("src/_data/log")
      .filter((f) => /^\d{4}\.ya?ml$/.test(f))
      .map((f) => f.slice(0, 4))
      .sort((a, b) => b.localeCompare(a)),
  );

  // Projects that appear in Home's "Also built" list, in their set order.
  eleventyConfig.addFilter("alsoBuilt", (projects) =>
    [...projects.other, ...projects.contributions]
      .filter((p) => p.also)
      .sort((a, b) => a.also.order - b.also.order),
  );

  return {
    dir: {
      input: "src",
      includes: "_includes",
      data: "_data",
      output: "_site",
    },
    templateFormats: ["njk", "md", "11ty.js"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
