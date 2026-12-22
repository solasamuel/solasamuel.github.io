// A small static server for tests that behaves like GitHub Pages:
// "/path/" serves "/path/index.html", "/path" redirects to "/path/" when that
// folder exists, and anything missing gets 404.html with status 404.
// Usage: node scripts/serve.js [folder] [port]
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve(process.argv[2] ?? "_site");
const port = Number(process.argv[3] ?? 8181);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".ico": "image/x-icon",
};

createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const path = normalize(decodeURIComponent(url.pathname));
  let file = join(root, path);
  if (!file.startsWith(root)) {
    res.writeHead(403).end();
    return;
  }
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!path.endsWith("/")) {
      res.writeHead(301, { Location: path + "/" }).end();
      return;
    }
    file = join(file, "index.html");
  }
  if (existsSync(file) && statSync(file).isFile()) {
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
    return;
  }
  const notFound = join(root, "404.html");
  res.writeHead(404, { "Content-Type": TYPES[".html"] });
  res.end(existsSync(notFound) ? readFileSync(notFound) : "Not found");
}).listen(port, () => console.log(`Serving ${root} at http://localhost:${port}/`));
