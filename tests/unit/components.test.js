import { describe, expect, it } from "vitest";
import { parse } from "node-html-parser";
import { renderInert, renderStatus, renderTable } from "../../lib/components.js";
import { SPEEDS } from "../support/sample-post.js";

describe("inert payload block", () => {
  const payload = [
    "%% [EXAMPLE PAYLOAD TEXT, SYNTHETIC] %%",
    "![](http://canary.test/[CANARY-ID])",
    "",
    "[click me](https://example.test/x) <script>alert(1)</script> <img src=x onerror=y>",
    "<https://autolink.test> **bold** & `code`",
  ].join("\n");
  const html = renderInert(payload);
  const doc = parse(html);

  it("labels the text as untrusted", () => {
    expect(doc.querySelector("figcaption").textContent).toBe(
      "Untrusted text · shown as written · not rendered · links and images disabled",
    );
  });

  it("renders no element from the payload", () => {
    expect(doc.querySelectorAll("a, img, script, strong, code")).toHaveLength(0);
    expect(doc.querySelectorAll("*").map((e) => e.tagName)).toEqual(["FIGURE", "FIGCAPTION", "PRE"]);
  });

  it("shows the payload exactly as written", () => {
    expect(doc.querySelector("pre").textContent).toBe(payload);
  });

  it("leaves no Markdown syntax for a later Markdown pass to act on", () => {
    expect(html).not.toMatch(/!\[|\]\(|\*\*|`|<https?:|https?:\/\//);
  });

  it("is a single line, so a blank line in the payload cannot end the block", () => {
    expect(html).not.toContain("\n");
  });
});

describe("status label", () => {
  it.each([
    ["planned", "○"],
    ["running", "◐"],
    ["complete", "●"],
  ])("%s shows its shape and its word", (status, shape) => {
    const el = parse(renderStatus(status)).querySelector(".status");
    expect(el.textContent).toBe(`${shape}${status}`);
    expect(el.querySelector('[aria-hidden="true"]').textContent).toBe(shape);
  });

  it("refuses an unknown status", () => {
    expect(() => renderStatus("paused")).toThrow(/unknown status "paused"/);
  });
});

describe("data table", () => {
  const doc = parse(renderTable(SPEEDS, 1));

  it("has column and row headers", () => {
    expect(doc.querySelectorAll('thead th[scope="col"]').map((t) => t.textContent)).toEqual([
      "Configuration", "Prompt tok/s", "Generation tok/s",
    ]);
    expect(doc.querySelectorAll('tbody th[scope="row"]').map((t) => t.textContent)).toEqual([
      "CPU, 3 threads", "Vulkan, all layers",
    ]);
  });

  it("aligns numbers and marks the highlighted figure", () => {
    expect(doc.querySelectorAll("td.num").map((t) => t.textContent)).toEqual(["~6.5", "~2.5", "~40", "~3.0"]);
    expect(doc.querySelectorAll("td.key").map((t) => t.textContent)).toEqual(["~40"]);
  });

  it("is captioned with its number, and the scroll area can be reached by keyboard", () => {
    expect(doc.querySelector("figcaption").textContent).toBe("TABLE 1 · AMD FX-9800P with Radeon R7 graphics");
    const scroll = doc.querySelector(".data-table__scroll");
    expect(scroll.getAttribute("tabindex")).toBe("0");
    expect(scroll.getAttribute("role")).toBe("region");
    expect(scroll.getAttribute("aria-label")).toBe("Table 1");
  });

  it("escapes cell text and is a single line", () => {
    const table = structuredClone(SPEEDS);
    table.rows[0][0] = "<i>CPU</i>";
    const html = renderTable(table, 1);
    expect(html).toContain("&lt;i&gt;CPU&lt;/i&gt;");
    expect(html).not.toContain("\n");
  });
});
