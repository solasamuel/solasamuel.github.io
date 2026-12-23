import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { parse } from "node-html-parser";
import { filesWith } from "../support/html.js";
import { BUILDS } from "./paths.js";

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

describe.each(Object.entries(BUILDS))("%s build", (_mode, dir) => {
  const pages = filesWith(dir, [".html"]).map(([f, src]) => [f, parse(src)]);

  describe.each(pages)("%s", (_file, doc) => {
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

    it("allows each inline script by its hash, and no other script", () => {
      const hashes = doc.querySelectorAll("script").map((s) => sha256(s.innerHTML));
      expect(hashes.length).toBeGreaterThan(0);
      expect(policy["script-src"]).toEqual(hashes);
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
