// Draws the link-preview cards (1200 by 630 PNG) from the site's own text,
// tokens and fonts:
//   src/assets/social.png        the site card, used by every page but posts
//   src/social/<post>.png        one card per post, drafts included
//   src/social/cards.json        the text drawn on each post card
// Run it after adding a post or changing a post's title, pillar or format, or
// the site's title, description, byline or address: npm run social-image
// The build checks the record against each post (see lib/social-cards.js).
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { load as loadYaml } from "js-yaml";
import { cardText } from "../lib/social-cards.js";

const POSTS = "src/writing/posts";
const site = loadYaml(readFileSync("src/_data/site.yml", "utf8"));
const host = new URL(site.url).host;

const font = (family, weight, file) => {
  const data = readFileSync(`src/assets/fonts/${file}`).toString("base64");
  return `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${data}) format("woff2")}`;
};
const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const STYLE = `
${font("Inter", 400, "inter-latin-400-normal.woff2")}
${font("Inter", 700, "inter-latin-700-normal.woff2")}
${font("JetBrains Mono", 500, "jetbrains-mono-latin-500-normal.woff2")}
*{margin:0;box-sizing:border-box}
html,body{width:1200px;height:630px}
body{background:#F6F8F9;color:#0F1A20;font-family:Inter;display:flex;flex-direction:column;
  justify-content:space-between;padding:72px 80px;border-top:12px solid #0B5563}
.mark{font-family:"JetBrains Mono";font-weight:500;font-size:30px}
.mark span{color:#0B5563}
.middle{display:flex;flex-direction:column;justify-content:center;flex:1;min-height:0;margin:32px 0}
.kicker{font-family:"JetBrains Mono";font-weight:500;font-size:24px;color:#0B5563;letter-spacing:0.04em;margin-bottom:20px}
.kicker+.statement{text-wrap:balance}
.statement{font-weight:700;font-size:54px;line-height:1.14;letter-spacing:-0.01em;max-width:1000px}
.foot{display:flex;justify-content:space-between;border-top:2px solid #B8C4CA;padding-top:22px;
  font-family:"JetBrains Mono";font-weight:500;font-size:22px;color:#3A4A52;letter-spacing:0.04em}`;

const card = (middle) => `<!doctype html><html><head><meta charset="utf-8"><style>${STYLE}</style></head><body>
<div class="mark">sola samuel<span> / independent research</span></div>
<div class="middle">${middle}</div>
<div class="foot"><span>${escape(site.byline)}</span><span>${escape(host)}</span></div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });

async function draw(html, path, { fit = false } = {}) {
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  if (fit) {
    // Long titles step down in size until they fit; past 36px, stop.
    const size = await page.evaluate(() => {
      const middle = document.querySelector(".middle");
      const title = document.querySelector(".statement");
      for (let px = 64; px >= 36; px -= 2) {
        title.style.fontSize = `${px}px`;
        if (middle.scrollHeight <= middle.clientHeight) return px;
      }
      return 0;
    });
    if (!size) throw new Error(`${path}: the title does not fit on the card`);
  }
  await page.screenshot({ path, type: "png" });
  console.log(`Wrote ${path}`);
}

await draw(card(`<div class="statement">${escape(site.description)}</div>`), "src/assets/social.png");

rmSync("src/social", { recursive: true, force: true });
mkdirSync("src/social");
const records = {};
for (const file of readdirSync(POSTS).filter((f) => f.endsWith(".md")).sort()) {
  const data = loadYaml(readFileSync(`${POSTS}/${file}`, "utf8").split(/^---$/m)[1]);
  const pillar = site.pillars.find((p) => p.key === data.pillar);
  const text = cardText({ ...data, pillar }, site);
  const slug = file.replace(/\.md$/, "");
  const middle = `<div class="kicker">${escape(text.kicker)}</div><div class="statement">${escape(text.title)}</div>`;
  await draw(card(middle), `src/social/${slug}.png`, { fit: true });
  records[slug] = text;
}
writeFileSync("src/social/cards.json", `${JSON.stringify(records, null, 2)}\n`);
console.log("Wrote src/social/cards.json");

await browser.close();
