// Search for the Writing pages, from the Pagefind index built with the site.
// Loaded only where the search field is; without scripts the field is hidden
// and the list stays. The index is fetched the first time someone searches.
const form = document.querySelector("[data-search]");

if (form) {
  const input = form.querySelector("input");
  const list = document.querySelector("[data-search-list]");
  const results = document.querySelector("[data-search-results]");
  const status = document.querySelector("[data-search-status]");
  const pillar = form.dataset.searchPillar;
  const where = pillar ? ` in ${form.dataset.searchPillarName}` : "";
  let pagefind;
  let timer;
  let latest = 0;

  const el = (tag, attrs = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    node.append(...children);
    return node;
  };

  // The excerpt comes back as text with the matching words in <mark>; it is
  // rebuilt from text nodes so nothing else in it can become markup.
  const excerpt = (html) => {
    const parsed = new DOMParser().parseFromString(html, "text/html").body;
    return [...parsed.childNodes].map((n) =>
      n.nodeName === "MARK" ? el("mark", {}, n.textContent) : document.createTextNode(n.textContent),
    );
  };

  const item = ({ url, meta, excerpt: text }) =>
    el("li", { class: "post-item" },
      el("div", { class: "post-item__meta" },
        el("time", { datetime: meta.iso }, meta.date),
        el("span", { class: "chip" }, meta.format)),
      el("div", { class: "post-item__body" },
        el("h2", {}, el("a", { class: "target target--flush", href: url }, meta.title)),
        el("p", { class: "post-item__summary" }, ...excerpt(text)),
        el("p", { class: "post-item__pillar" }, meta.pillar)));

  const matches = (n, q) =>
    `${n === 0 ? "No pieces match" : n === 1 ? "1 piece matches" : `${n} pieces match`} “${q}”${where}`;

  const show = (searching) => {
    results.hidden = !searching;
    list.hidden = searching;
  };

  async function run() {
    const q = input.value.trim();
    const n = ++latest;
    if (!q) {
      show(false);
      results.replaceChildren();
      status.textContent = "";
      return;
    }
    try {
      pagefind ??= await import("/pagefind/pagefind.js");
      const found = await pagefind.search(q, pillar ? { filters: { pillar } } : {});
      const data = await Promise.all(found.results.slice(0, 20).map((r) => r.data()));
      if (n !== latest) return; // a newer search has started
      results.replaceChildren(...data.map(item));
      show(true);
      status.textContent = matches(found.results.length, q);
    } catch {
      if (n !== latest) return;
      show(false);
      status.textContent = "Search is not available right now; the full list is below.";
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearTimeout(timer);
    run();
  });
  input.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(run, 150);
  });
}
