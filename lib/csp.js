// The Content Security Policy, written into every page as a meta tag (GitHub
// Pages sets no headers for us). Only the site's own files load; the one
// inline script is allowed by the hash of its exact text, so editing
// lib/head-script.js updates the policy with it. Pages with search may also
// run the site's own search script and Pagefind's WebAssembly index reader,
// which needs 'wasm-unsafe-eval' (it does not allow eval()).
import { createHash } from "node:crypto";
import { HEAD_SCRIPT } from "./head-script.js";

export const scriptHash = (source) =>
  `'sha256-${createHash("sha256").update(source, "utf8").digest("base64")}'`;

export function contentSecurityPolicy({ search = false } = {}) {
  const scripts = [scriptHash(HEAD_SCRIPT), ...(search ? ["'self'", "'wasm-unsafe-eval'"] : [])];
  return [
    "default-src 'self'",
    `script-src ${scripts.join(" ")}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}
