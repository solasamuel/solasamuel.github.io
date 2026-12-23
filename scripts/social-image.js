// Draws the site-wide link-preview card, src/assets/social.png (1200 by 630),
// from the site's own text, tokens and fonts. Run it after changing the
// site title or description: npm run social-image
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { load as loadYaml } from "js-yaml";

const OUT = "src/assets/social.png";
const site = loadYaml(readFileSync("src/_data/site.yml", "utf8"));

const font = (family, weight, file) => {
  const data = readFileSync(`src/assets/fonts/${file}`).toString("base64");
  return `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${data}) format("woff2")}`;
};

const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const [name, tail] = ["sola samuel", " / independent research"];

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${font("Inter", 400, "inter-latin-400-normal.woff2")}
${font("Inter", 700, "inter-latin-700-normal.woff2")}
${font("JetBrains Mono", 500, "jetbrains-mono-latin-500-normal.woff2")}
*{margin:0;box-sizing:border-box}
html,body{width:1200px;height:630px}
body{background:#F6F8F9;color:#0F1A20;font-family:Inter;display:flex;flex-direction:column;
  justify-content:space-between;padding:72px 80px;border-top:12px solid #0B5563}
.mark{font-family:"JetBrains Mono";font-weight:500;font-size:30px}
.mark span{color:#0B5563}
.statement{font-weight:700;font-size:54px;line-height:1.14;letter-spacing:-0.01em;max-width:1000px}
.foot{display:flex;justify-content:space-between;border-top:2px solid #B8C4CA;padding-top:22px;
  font-family:"JetBrains Mono";font-weight:500;font-size:22px;color:#3A4A52;letter-spacing:0.04em}
</style></head><body>
<div class="mark">${name}<span>${tail}</span></div>
<div class="statement">${escape(site.description)}</div>
<div class="foot"><span>${escape(site.byline)}</span><span>${escape(new URL(site.url).host)}</span></div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: OUT, type: "png" });
await browser.close();
console.log(`Wrote ${OUT}`);
