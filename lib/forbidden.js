// Scans text for terms the content rules forbid. `patterns` are
// { name, re } pairs; `terms` are plain strings matched as whole words,
// ignoring case. Returns { name, match, index } for each hit.
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function findForbidden(text, patterns, terms) {
  const hits = [];
  for (const { name, re } of patterns) {
    const global = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    for (const m of text.matchAll(global)) hits.push({ name, match: m[0], index: m.index });
  }
  for (const term of terms) {
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escape(term)}(?![\\p{L}\\p{N}])`, "giu");
    for (const m of text.matchAll(re)) hits.push({ name: "private term", match: m[0], index: m.index });
  }
  return hits.sort((a, b) => a.index - b.index);
}
