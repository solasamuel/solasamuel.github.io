// Draws the site icon from the wordmark: "s/" in JetBrains Mono, light on the
// ink colour, with the slash in the dark theme's accent, so it reads on light
// and dark browser tabs. Writes src/favicon.ico (16 and 32 pixel PNGs) and
// src/apple-touch-icon.png (180 pixels). Run it after changing the
// wordmark or its colours: npm run favicon
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const mono = readFileSync("src/assets/fonts/jetbrains-mono-latin-500-normal.woff2").toString("base64");

// Square corners for the touch icon: phones round it themselves.
const html = (size, radius) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:"JetBrains Mono";font-weight:500;src:url(data:font/woff2;base64,${mono}) format("woff2")}
*{margin:0}
html,body{width:${size}px;height:${size}px;background:transparent}
body{display:flex;align-items:center;justify-content:center;background:#0F1A20;border-radius:${radius}px;
  font-family:"JetBrains Mono";font-weight:500;font-size:${Math.round(size * 0.62)}px;
  letter-spacing:-0.08em;color:#E8EEF1;line-height:1;padding-bottom:${Math.round(size * 0.04)}px;box-sizing:border-box}
span{color:#7FD1DE}
</style></head><body>s<span>/</span></body></html>`;

const browser = await chromium.launch();
async function draw(size, radius) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(html(size, radius));
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ type: "png", omitBackground: true });
  await page.close();
  return png;
}

/** An ICO file holding PNG images, as Windows Vista and every browser read. */
function ico(images) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(([size, png], i) => {
    const e = 6 + i * 16;
    header[e] = size;
    header[e + 1] = size;
    header.writeUInt16LE(1, e + 4); // colour planes
    header.writeUInt16LE(32, e + 6); // bits per pixel
    header.writeUInt32LE(png.length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images.map(([, png]) => png)]);
}

writeFileSync("src/favicon.ico", ico([[16, await draw(16, 3)], [32, await draw(32, 5)]]));
console.log("Wrote src/favicon.ico");
writeFileSync("src/apple-touch-icon.png", await draw(180, 0));
console.log("Wrote src/apple-touch-icon.png");
await browser.close();
