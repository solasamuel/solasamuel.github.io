import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { parse } from "node-html-parser";
import { filesWith } from "../support/html.js";
import { BUILDS, SEARCH_PAGES } from "./paths.js";

// The security policy is a meta tag, as GitHub Pages sets no headers for us.
// It allows the site's own files and, of inline scripts, only the theme
// script, named by the hash of its exact text.
const sha256 = (s) => `'sha256-${createHash("sha256").update(s, "utf8").digest("base64")}'`;

/** Directive name to its list of sources. */
const directives = (policy) =>
  Object.fromEntries(
    policy
      .split(";")
      .map((d) => d.trim().split(/\s+/))
      .filter(([name]) => name)
      .map(([name, ...sources]) => [name, sources]),
  );

describe.each(Object.entries(BUILDS))("%s build", (mode, dir) => {
  const pages = filesWith(dir, [".html"]).map(([f, src]) => [f, parse(src)]);

  describe.each(pages)("%s", (file, doc) => {
    const metas = doc.querySelectorAll('meta[http-equiv="Content-Security-Policy"]');
    const policy = directives(metas[0]?.getAttribute("content") ?? "");

    it("has exactly one security policy tag, in the head", () => {
      expect(metas).toHaveLength(1);
      expect(metas[0].parentNode.tagName).toBe("HEAD");
    });

    it("sets the policy before any script, style or link can load", () => {
      // A policy in a meta tag covers only what comes after it.
      const head = doc.querySelector("head").childNodes.filter((n) => n.nodeType === 1);
      const at = head.indexOf(metas[0]);
      expect(head.slice(0, at).map((n) => n.toString())).toEqual(['<meta charset="utf-8">']);
    });

    it("allows only the site's own files by default", () => {
      expect(policy["default-src"]).toEqual(["'self'"]);
    });

    it("allows each inline script by its hash, and only search pages any other script", () => {
      const inline = doc.querySelectorAll("script:not([src])").map((s) => sha256(s.innerHTML));
      expect(inline.length).toBeGreaterThan(0);
      // Search loads the site's own script and Pagefind's WebAssembly index
      // reader; WebAssembly needs 'wasm-unsafe-eval' (not 'unsafe-eval').
      const search = SEARCH_PAGES[mode].includes(file) ? ["'self'", "'wasm-unsafe-eval'"] : [];
      expect(policy["script-src"]).toEqual([...inline, ...search]);
    });

    it("never allows eval or inline code", () => {
      const sources = Object.values(policy).flat();
      expect(sources).not.toContain("'unsafe-eval'");
      expect(sources).not.toContain("'unsafe-inline'");
    });

    it("blocks plugins and stops the base address or form targets being changed", () => {
      expect(policy["object-src"]).toEqual(["'none'"]);
      expect(policy["base-uri"]).toEqual(["'self'"]);
      expect(policy["form-action"]).toEqual(["'self'"]);
    });

    it("names no other host and allows nothing unsafe", () => {
      const sources = Object.values(policy).flat();
      for (const s of sources) {
        expect(s).not.toMatch(/^(https?:|data:|blob:|\*|'unsafe-|'strict-dynamic')/i);
        expect(s).not.toMatch(/\.[a-z]{2,}$/i); // a bare host name
      }
    });

    it("uses no directive a meta tag cannot apply", () => {
      // Browsers ignore these in a meta tag; listing them would only mislead.
      for (const name of ["frame-ancestors", "report-uri", "report-to", "sandbox"]) {
        expect(policy).not.toHaveProperty(name);
      }
    });
  });
});
