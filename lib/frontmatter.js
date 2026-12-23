// Checks a post's front matter against the content model. Returns a list of
// problems; an empty list means the post is valid. The build stops on any.
export const PILLARS = ["security", "instruments", "private-ai"];
export const FORMATS = ["benchmark", "engineering", "research", "talk"];

const TEXT = ["title", "standfirst", "summary", "shows", "does_not_show", "limitations"];
const DATES = ["date", "updated"];
const REQUIRED = ["title", "standfirst", "summary", "date", "updated", "pillar", "format", "shows", "does_not_show", "limitations"];
const OPTIONAL = ["doi", "corrections", "chart", "tables", "draft"];
const ELEVENTY = ["layout", "permalink", "tags", "eleventyExcludeFromCollections"];
const KNOWN = new Set([...REQUIRED, ...OPTIONAL, ...ELEVENTY]);

const isDate = (v) => v instanceof Date && !Number.isNaN(v.getTime());
const blank = (v) => v === undefined || v === null || (typeof v === "string" && v.trim() === "");

export function validatePost(data) {
  const errors = [];

  for (const key of Object.keys(data)) if (!KNOWN.has(key)) errors.push(`unknown field ${key}`);

  for (const key of REQUIRED) {
    if (blank(data[key])) errors.push(`${key} is required`);
  }
  for (const key of TEXT) {
    if (!blank(data[key]) && typeof data[key] !== "string") errors.push(`${key} must be text`);
  }
  for (const key of DATES) {
    if (!blank(data[key]) && !isDate(data[key])) errors.push(`${key} must be a date (YYYY-MM-DD)`);
  }
  if (isDate(data.date) && isDate(data.updated) && data.updated < data.date) {
    errors.push("updated must not be before date");
  }
  if (!blank(data.pillar) && !PILLARS.includes(data.pillar)) {
    errors.push(`pillar must be one of ${PILLARS.join(", ")}`);
  }
  if (!blank(data.format) && !FORMATS.includes(data.format)) {
    errors.push(`format must be one of ${FORMATS.join(", ")}`);
  }

  if (data.doi !== undefined && typeof data.doi !== "string") errors.push("doi must be text");
  if (data.draft !== undefined && typeof data.draft !== "boolean") errors.push("draft must be true or false");

  if (data.corrections !== undefined) {
    if (!Array.isArray(data.corrections)) {
      errors.push("corrections must be a list of { date, note }");
    } else {
      data.corrections.forEach((c, i) => {
        if (!c || !isDate(c.date)) errors.push(`corrections[${i}].date must be a date (YYYY-MM-DD)`);
        if (!c || blank(c.note)) errors.push(`corrections[${i}].note is required`);
      });
    }
  }

  if (data.chart !== undefined) {
    const table = data.tables?.[data.chart];
    if (!table) errors.push(`chart names table "${data.chart}", which this post does not have`);
    else if (!table.chart) errors.push(`chart table "${data.chart}" has no chart labels`);
  }

  return errors;
}
