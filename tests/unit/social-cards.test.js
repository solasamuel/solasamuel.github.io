import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cardAlt, cardStatus, cardText } from "../../lib/social-cards.js";

// A post's link-preview card shows its pillar and format, its title, the
// byline and the site's address. The cards are drawn by a script and kept in
// src/social/ with a record of the text on each, so a build can tell when a
// card no longer matches its post.
const site = { byline: "Sola Samuel, independent research", url: "https://example.test" };
const post = { title: "A title", pillar: { short: "Private AI" }, format: "benchmark" };

describe("cardText", () => {
  it("is the pillar and format, the title, the byline and the host", () => {
    expect(cardText(post, site)).toEqual({
      kicker: "Private AI · benchmark",
      title: "A title",
      byline: "Sola Samuel, independent research",
      host: "example.test",
    });
  });
});

describe("cardAlt", () => {
  it("reads the card's text in order", () => {
    expect(cardAlt(cardText(post, site))).toBe(
      "Private AI · benchmark. A title. Sola Samuel, independent research, example.test.",
    );
  });
});

describe("cardStatus", () => {
  const folder = (record, withImage = true) => {
    const dir = mkdtempSync(join(tmpdir(), "cards-"));
    mkdirSync(join(dir, "social"));
    if (record) writeFileSync(join(dir, "social/cards.json"), JSON.stringify(record));
    if (withImage) writeFileSync(join(dir, "social/a-post.png"), "png");
    return dir;
  };
  const text = cardText(post, site);

  it("is ok when the image exists and its record matches the post", () => {
    expect(cardStatus(folder({ "a-post": text }), "a-post", text)).toBe("ok");
  });

  it("is missing when there is no image or no record", () => {
    expect(cardStatus(folder({ "a-post": text }, false), "a-post", text)).toBe("missing");
    expect(cardStatus(folder({}), "a-post", text)).toBe("missing");
    expect(cardStatus(folder(null), "a-post", text)).toBe("missing");
  });

  it("is stale when any of the text has changed since it was drawn", () => {
    for (const key of Object.keys(text)) {
      expect(cardStatus(folder({ "a-post": { ...text, [key]: "old" } }), "a-post", text)).toBe("stale");
    }
  });
});
