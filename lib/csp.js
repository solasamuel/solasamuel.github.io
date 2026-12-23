// The Content Security Policy, written into every page as a meta tag (GitHub
// Pages sets no headers for us). Only the site's own files load; the one
// inline script is allowed by the hash of its exact text, so editing
// lib/head-script.js updates the policy with it.
import { createHash } from "node:crypto";
import { HEAD_SCRIPT } from "./head-script.js";

export const scriptHash = (source) =>
  `'sha256-${createHash("sha256").update(source, "utf8").digest("base64")}'`;

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src ${scriptHash(HEAD_SCRIPT)}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");
