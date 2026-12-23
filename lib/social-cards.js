// Link-preview cards for posts. npm run social-image draws one 1200 by 630
// PNG per post into src/social/<slug>.png and records the text it drew in
// src/social/cards.json, so the build can tell when a card no longer
// matches its post. Cards are copied into the output only for posts that are
// built, so a draft's card is never published.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

export const CARD_FOLDER = "social";
const FIELDS = ["kicker", "title", "byline", "host"];

/** The text on a post's card. `post.pillar` is the pillar's entry in site.yml. */
export function cardText(post, site) {
  return {
    kicker: `${post.pillar.short} · ${post.format}`,
    title: post.title,
    byline: site.byline,
    host: new URL(site.url).host,
  };
}

/** The card's text alternative: its text in reading order. */
export const cardAlt = (t) => `${t.kicker}. ${t.title}. ${t.byline}, ${t.host}.`;

/** The drawn cards' records, by post slug; empty when there are none. */
export function cardRecords(inputDir) {
  const file = join(inputDir, CARD_FOLDER, "cards.json");
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
}

/** "ok", "missing" (no image or no record) or "stale" (the text has changed). */
export function cardStatus(inputDir, slug, text) {
  const record = cardRecords(inputDir)[slug];
  if (!record || !existsSync(join(inputDir, CARD_FOLDER, `${slug}.png`))) return "missing";
  return FIELDS.every((k) => record[k] === text[k]) ? "ok" : "stale";
}

/**
 * Copies each built post's card into <output>/assets/social/, if the page
 * uses it, after emptying that folder (Eleventy does not empty the output).
 * `posts` are Eleventy results: { url, content }.
 */
export function copyCards(inputDir, outputDir, posts) {
  const folder = join(outputDir, "assets", CARD_FOLDER);
  rmSync(folder, { recursive: true, force: true });
  for (const { url, content } of posts) {
    const slug = url.split("/").filter(Boolean).pop();
    if (!content.includes(`/assets/${CARD_FOLDER}/${slug}.png"`)) continue;
    mkdirSync(folder, { recursive: true });
    copyFileSync(join(inputDir, CARD_FOLDER, `${slug}.png`), join(folder, `${slug}.png`));
  }
}

/**
 * A post's card from its Eleventy data, as { image, alt }, or null to use
 * the site card. With `strict` (production builds), a missing or out-of-date
 * card stops the build; otherwise it warns and falls back.
 */
export function postCard(data, { strict = false } = {}) {
  const slug = data.page.fileSlug;
  const pillar = data.site.pillars.find((p) => p.key === data.pillar);
  if (!pillar) return null;
  const text = cardText({ title: data.title, pillar, format: data.format }, data.site);
  const status = cardStatus(data.eleventy.directories.input, slug, text);
  if (status === "ok") return { image: `/assets/${CARD_FOLDER}/${slug}.png`, alt: cardAlt(text) };
  const problem = `The link-preview card for ${slug} is ${status === "stale" ? "out of date" : "missing"}: run npm run social-image`;
  if (strict) throw new Error(problem);
  console.warn(`[social] ${problem}`);
  return null;
}
