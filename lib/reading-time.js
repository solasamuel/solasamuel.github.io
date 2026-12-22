// Minutes to read a post's rendered HTML, at 200 words a minute, rounded up.
// Markup and the contents of scripts, styles and SVG are not counted.
export const WORDS_PER_MINUTE = 200;

export function readingMinutes(html) {
  const text = String(html)
    .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}
