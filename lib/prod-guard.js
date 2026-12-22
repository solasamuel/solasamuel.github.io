// Finds text that must never reach a production build: bracketed
// placeholders such as "[email to be supplied]" and the words
// "placeholder" and "lorem". Script and style bodies are skipped, and so
// are attribute names; attribute values are checked.

const BRACKETED = /\[[^\[\]<>\n]*[A-Za-z][^\[\]<>\n]*\]/g;
const WORDS = /\b(placeholder|lorem)\b/gi;

function visibleText(html) {
  return html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]*>/g, (tag) => {
      const values = [...tag.matchAll(/=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g)];
      return " " + values.map((m) => m[2] ?? m[3] ?? m[4]).join(" ") + " ";
    });
}

export function findPlaceholders(html) {
  const text = visibleText(html);
  const hits = [];
  for (const m of text.matchAll(BRACKETED)) hits.push({ i: m.index, s: m[0] });
  for (const m of text.matchAll(WORDS)) {
    if (!hits.some((h) => m.index >= h.i && m.index < h.i + h.s.length)) {
      hits.push({ i: m.index, s: m[0] });
    }
  }
  return hits.sort((a, b) => a.i - b.i).map((h) => h.s);
}
