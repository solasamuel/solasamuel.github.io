import { describe, expect, it } from "vitest";
import { findForbidden } from "../../lib/forbidden.js";
import { GENERIC_PATTERNS } from "../support/forbidden-terms.js";

const w = (...p) => p.join("");

describe("findForbidden", () => {
  it("passes the site's real copy", () => {
    const copy = [
      "Sola Samuel, independent research · United Kingdom",
      "A browser extension estimating per-page carbon emissions entirely client-side.",
      "About 17,000 lines, 346 test cases; searches 10,000 vectors of 1,024 dimensions in 15 ms.",
      "Open to collaboration, review and speaking.",
      "Fixed a regression affecting adaptive thinking (issue #28635).",
      "one 8 GB DDR4-1866 module in channel A; 6.7 GiB visible",
    ].join("\n");
    expect(findForbidden(copy, GENERIC_PATTERNS, [])).toEqual([]);
  });

  it.each([
    ["phone number", w("Call 07", "700 900", "123")],
    ["phone number", w("+44 ", "20 7946 ", "0958")],
    ["visa", w("Holds a ", "vi", "sa")],
    ["salary", w("Expected ", "sal", "ary")],
    ["pounds amount", w("£", "70k")],
    ["founder", w("Co-", "foun", "der of a startup")],
    ["open to work", w("Open ", "to ", "work")],
    ["user count", w("used by 12,", "000 users")],
  ])("catches %s", (name, sample) => {
    expect(findForbidden(sample, GENERIC_PATTERNS, []).map((h) => h.name)).toContain(name);
  });

  it("catches private terms case-insensitively, as whole words", () => {
    const terms = [w("Exa", "mpleville")];
    expect(findForbidden(w("Based in exa", "mpleville."), GENERIC_PATTERNS, terms)).toHaveLength(1);
    expect(findForbidden(w("Exa", "mplevilles"), GENERIC_PATTERNS, terms)).toEqual([]);
  });
});
