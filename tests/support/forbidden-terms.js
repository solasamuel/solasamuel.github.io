// Terms that must never appear on the site, built from the content rules.
// Sensitive words are assembled from parts so this file does not contain
// them verbatim. Private terms (names of places and organisations) are never
// in the repository: they come from the FORBIDDEN_TERMS environment variable
// or a git-ignored .forbidden-terms file, one per line.
import { existsSync, readFileSync } from "node:fs";

const w = (...parts) => parts.join("");

export const GENERIC_PATTERNS = [
  // phone numbers, UK and international, and tel: links
  {
    name: "phone number",
    re: /(?:\+\d{1,3}[\s-]?\(?0?\)?[\s-]?\d{2,4}|\(?\b0\d{2,4}\)?)[\s-]?\d{3,4}[\s-]?\d{3,4}\b/,
  },
  { name: "tel link", re: new RegExp(w("t", "el:"), "i") },
  // immigration or visa status
  { name: "visa", re: new RegExp(`\\b${w("vi", "sa")}s?\\b`, "i") },
  { name: "immigration", re: new RegExp(`\\b${w("immig", "ration")}\\b`, "i") },
  { name: "sponsorship", re: new RegExp(`\\b${w("spon", "sorship")}\\b`, "i") },
  { name: "right to work", re: new RegExp(w("right ", "to ", "work"), "i") },
  // salary
  { name: "salary", re: new RegExp(`\\b${w("sal", "ary")}\\b`, "i") },
  { name: "per annum", re: new RegExp(w("per ", "annum"), "i") },
  { name: "pounds amount", re: /£\s?\d/ },
  // target job titles and job seeking
  { name: "open to work", re: new RegExp(w("open ", "to ", "(work|roles|opportunities)"), "i") },
  { name: "job title", re: new RegExp(w("job ", "title"), "i") },
  // companies founded
  { name: "founder", re: new RegExp(`\\b(co-?)?${w("foun", "d")}(er|ed)\\b`, "i") },
  // employer and its clients, projects and user counts
  { name: "my employer", re: new RegExp(w("my ", "employer"), "i") },
  { name: "user count", re: /\b\d[\d,.]*\s*(k|m|thousand|million)?\+?\s*(users|customers|clients)\b/i },
];

export function privateTerms() {
  const raw =
    process.env.FORBIDDEN_TERMS ??
    (existsSync(".forbidden-terms") ? readFileSync(".forbidden-terms", "utf8") : "");
  return raw
    .split(/\r?\n|,/)
    .map((t) => t.trim())
    .filter((t) => t && !t.startsWith("#"));
}
