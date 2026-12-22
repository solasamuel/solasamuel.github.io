// Components rendered from JavaScript, as shortcodes. Each returns one line
// of HTML: inside a Markdown post, a line break could otherwise end the HTML
// block and let Markdown act on what follows.
import { escapeHtml } from "./escape.js";

// Every character Markdown or HTML could act on becomes a numeric entity, so
// the text is shown exactly as written and nothing in it can run, load or link.
const INERT = /[&<>"'`*_[\]()!:#~|\\{}=\n\r\t]/g;
const entity = (c) => `&#${c.charCodeAt(0)};`;

export function renderInert(content) {
  const text = String(content).replace(/^\r?\n/, "").replace(/\r?\n$/, "");
  return (
    '<figure class="inert">' +
    "<figcaption>Untrusted text · shown as written · not rendered · links and images disabled</figcaption>" +
    `<pre>${text.replace(INERT, entity)}</pre>` +
    "</figure>"
  );
}

const STATUS = { planned: "○", running: "◐", complete: "●" };

export function renderStatus(status) {
  const shape = STATUS[status];
  if (!shape) throw new Error(`unknown status "${status}" (use ${Object.keys(STATUS).join(", ")})`);
  return `<span class="status"><span aria-hidden="true">${shape}</span>${status}</span>`;
}

export function renderTable(table, number) {
  const highlight = new Set((table.highlight ?? []).map(([r, c]) => `${r},${c}`));
  const head = table.columns
    .map((col) => `<th scope="col"${col.numeric ? ' class="num"' : ""}>${escapeHtml(col.label)}</th>`)
    .join("");
  const body = table.rows
    .map((row, r) => {
      const cells = row.map((cell, c) => {
        if (c === 0) return `<th scope="row">${escapeHtml(cell)}</th>`;
        const classes = [table.columns[c]?.numeric && "num", highlight.has(`${r},${c}`) && "key"].filter(Boolean);
        return `<td${classes.length ? ` class="${classes.join(" ")}"` : ""}>${escapeHtml(cell)}</td>`;
      });
      return `<tr>${cells.join("")}</tr>`;
    })
    .join("");
  return (
    '<figure class="data-table">' +
    `<div class="data-table__scroll" tabindex="0" role="region" aria-label="Table ${number}">` +
    `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>` +
    "</div>" +
    `<figcaption>TABLE ${number} · ${escapeHtml(table.caption)}</figcaption>` +
    "</figure>"
  );
}
