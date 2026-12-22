import { load as loadYaml } from "js-yaml";
import { HEAD_SCRIPT } from "./lib/head-script.js";

// Dates are calendar days, so they are formatted in UTC: a YAML date such as
// 2026-12-22 is midnight UTC and must not shift to the day before.
const fmt = (options) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" });
const DAY_MONTH_YEAR = fmt({ day: "numeric", month: "short", year: "numeric" });
const DAY_MONTH = fmt({ day: "numeric", month: "short" });

export default function (eleventyConfig) {
  eleventyConfig.setServerOptions({ port: 8080 });

  eleventyConfig.addDataExtension("yml,yaml", (contents) => loadYaml(contents));
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });

  // The theme script is written into every page exactly as lib/head-script.js
  // has it, so the hash in the security policy always matches.
  eleventyConfig.addShortcode("headScript", () => HEAD_SCRIPT);

  eleventyConfig.addFilter("dateDisplay", (d) => DAY_MONTH_YEAR.format(new Date(d)));
  eleventyConfig.addFilter("dateShort", (d) => DAY_MONTH.format(new Date(d)));
  eleventyConfig.addFilter("dateIso", (d) => new Date(d).toISOString().slice(0, 10));

  // All log entries, newest year first, each year's file order kept.
  eleventyConfig.addFilter("logEntries", (log) =>
    Object.keys(log ?? {})
      .sort((a, b) => b.localeCompare(a))
      .flatMap((year) => log[year]),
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
