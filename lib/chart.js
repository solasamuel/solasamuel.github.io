// Draws a post's data table as a horizontal bar chart in inline SVG, at build
// time. Each numeric column is a group; each row is a bar in every group.
// Bars, labels and values are drawn directly, and the chart carries a text
// alternative with every value. Widths are percentages and text sizes are
// fixed, so the chart fits any width without shrinking its text. Colours and
// type come from the stylesheet through classes, never inline styles.
import { escapeHtml } from "./escape.js";

const LABEL_WIDTH = 72; // px kept for the bar labels
const LONGEST_BAR = 62; // % of the width for the largest value, leaving room for its label
const BAR = 24;
const GAP = 8;
const GROUP_GAP = 12;
const GROUP_TITLE = 21;

function parseValue(raw) {
  const m = String(raw).trim().match(/^(~)?(-?\d+(?:\.\d+)?)$/);
  if (!m) throw new Error(`chart value is not a number: "${raw}"`);
  return { approx: Boolean(m[1]), digits: m[2], value: Number(m[2]), text: String(raw).trim() };
}

const percent = (n) => `${Number(n.toFixed(2))}%`;

export function renderChart(table) {
  const { groups, series, unit, axis, caption } = table.chart ?? {};
  const numeric = table.columns.map((c, i) => (c.numeric ? i : -1)).filter((i) => i >= 0);
  if (!groups || groups.length !== numeric.length) {
    throw new Error("chart needs one group label per numeric column");
  }
  if (!series || series.length !== table.rows.length) {
    throw new Error("chart needs one series label per row");
  }
  const values = numeric.map((col) => table.rows.map((row) => parseValue(row[col])));
  const max = Math.max(...values.flat().map((v) => v.value));

  const alt =
    "Bar chart. " +
    groups
      .map(
        (g, gi) =>
          `${g}: ` +
          series
            .map((s, si) => {
              const v = values[gi][si];
              return `${s} ${v.approx ? "about " : ""}${v.digits}${gi === 0 && si === 0 && unit ? ` ${unit}` : ""}`;
            })
            .join(", "),
      )
      .join(". ") +
    ".";

  const parts = [];
  let y = 0;
  groups.forEach((group, gi) => {
    if (gi > 0) y += GROUP_GAP;
    parts.push(`<text class="chart__group" x="0" y="${y + 15}">${escapeHtml(group)}</text>`);
    y += GROUP_TITLE + GAP;
    series.forEach((name, si) => {
      const v = values[gi][si];
      const width = percent((v.value / max) * LONGEST_BAR);
      parts.push(
        `<text class="chart__label" x="0" y="${y + 17}">${escapeHtml(name)}</text>` +
          `<svg x="${LABEL_WIDTH}" y="${y}" overflow="visible">` +
          `<rect class="chart__bar chart__bar--${si}" x="0" y="0" width="${width}" height="${BAR}"/>` +
          `<text class="chart__value" x="${width}" dx="10" y="17">${escapeHtml(v.text)}</text>` +
          "</svg>",
      );
      y += BAR + GAP;
    });
  });
  parts.push(
    `<line class="chart__axis" x1="${LABEL_WIDTH}" x2="100%" y1="${y + 0.5}" y2="${y + 0.5}"/>` +
      // Starts at the left edge, not under the bars, so it fits a phone-width chart.
      `<text class="chart__axis-label" x="0" y="${y + 8 + 15}">${escapeHtml(axis ?? "")}</text>`,
  );
  const height = y + 8 + GROUP_TITLE;

  return (
    '<figure class="chart-frame">' +
    `<svg class="chart" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(alt)}" width="100%" height="${height}">` +
    parts.join("") +
    "</svg>" +
    `<figcaption>FIGURE 1 · ${escapeHtml(caption ?? "")}</figcaption>` +
    "</figure>"
  );
}
