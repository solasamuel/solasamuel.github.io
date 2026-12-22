import { describe, expect, it } from "vitest";
import { parse } from "node-html-parser";
import { renderChart } from "../../lib/chart.js";
import { SPEEDS } from "../support/sample-post.js";

const render = (table = SPEEDS) => parse(renderChart(table));

describe("renderChart", () => {
  it("draws one inline SVG inside a figure, with the caption numbered", () => {
    const doc = render();
    expect(doc.querySelectorAll("figure.chart-frame")).toHaveLength(1);
    expect(doc.querySelectorAll("svg.chart")).toHaveLength(1);
    expect(doc.querySelector("figcaption").textContent).toBe(
      "FIGURE 1 · Same figures as Table 1. Reading speeds up about sixfold; writing hardly changes.",
    );
  });

  it("gives the chart a text alternative with every value", () => {
    const svg = render().querySelector("svg");
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-label")).toBe(
      "Bar chart. Prompt processing: CPU about 6.5 tokens per second, Vulkan about 40. Generation: CPU about 2.5, Vulkan about 3.0.",
    );
  });

  it("draws one bar per row in each group, scaled to the largest value", () => {
    const rects = render().querySelectorAll("rect");
    expect(rects.map((r) => r.getAttribute("width"))).toEqual(["10.08%", "62%", "3.88%", "4.65%"]);
    expect(rects.map((r) => r.getAttribute("class"))).toEqual([
      "chart__bar chart__bar--0", "chart__bar chart__bar--1",
      "chart__bar chart__bar--0", "chart__bar chart__bar--1",
    ]);
  });

  it("labels groups, bars and values directly, with no hover-only information", () => {
    const doc = render();
    const texts = doc.querySelectorAll("text").map((t) => t.textContent);
    expect(texts).toEqual([
      "Prompt processing", "CPU", "~6.5", "Vulkan", "~40",
      "Generation", "CPU", "~2.5", "Vulkan", "~3.0",
      "tokens per second (longer is faster)",
    ]);
    expect(doc.querySelectorAll("title, [onmouseover], [onmouseenter]")).toHaveLength(0);
  });

  it("uses no inline styles, so it is allowed by the security policy", () => {
    expect(renderChart(SPEEDS)).not.toMatch(/style\s*=/);
  });

  it("escapes text from the post", () => {
    const table = structuredClone(SPEEDS);
    table.chart.series = ["<b>CPU</b>", "Vulkan & co"];
    const html = renderChart(table);
    expect(html).toContain("&lt;b&gt;CPU&lt;/b&gt;");
    expect(html).toContain("Vulkan &amp; co");
    expect(html).not.toContain("<b>");
  });

  it("refuses values that are not numbers", () => {
    const table = structuredClone(SPEEDS);
    table.rows[0][1] = "fast";
    expect(() => renderChart(table)).toThrow(/not a number: "fast"/);
  });

  it("refuses a table whose chart labels do not match its shape", () => {
    const table = structuredClone(SPEEDS);
    table.chart.series = ["CPU"];
    expect(() => renderChart(table)).toThrow(/one series label per row/);
  });
});
