import { describe, expect, it } from "vitest";
import { findPlaceholders } from "../../lib/prod-guard.js";

describe("findPlaceholders", () => {
  it("passes clean pages", () => {
    expect(findPlaceholders("<p>Prompt processing about 40 tokens a second.</p>")).toEqual([]);
  });

  it("allows numeric citation brackets and empty brackets", () => {
    expect(findPlaceholders("<p>As shown [1] and [2, 3]; arrays look like [].</p>")).toEqual([]);
  });

  it("finds bracketed placeholders in text", () => {
    expect(findPlaceholders("<p>Write to [email to be supplied] today.</p>")).toEqual([
      "[email to be supplied]",
    ]);
  });

  it("finds bracketed placeholders in attribute values", () => {
    expect(findPlaceholders('<a href="mailto:[EMAIL TO BE SUPPLIED]">x</a>')).toEqual([
      "[EMAIL TO BE SUPPLIED]",
    ]);
  });

  it("finds the words placeholder and lorem in any case", () => {
    expect(findPlaceholders("<p>9 Jan 2027 (Placeholder)</p><p>Lorem ipsum</p>")).toEqual([
      "Placeholder",
      "Lorem",
    ]);
  });

  it("ignores attribute names, so a placeholder attribute itself is not a hit", () => {
    expect(findPlaceholders('<input type="search" placeholder="e.g. redaction">')).toEqual([]);
  });

  it("ignores script and style bodies", () => {
    const html = '<style>[data-theme="dark"]{color:red}</style><script>a[0]=1</script><p>ok</p>';
    expect(findPlaceholders(html)).toEqual([]);
  });
});
