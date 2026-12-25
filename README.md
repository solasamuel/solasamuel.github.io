# solasamuel.github.io

Source for the personal site and research blog of Sola Samuel, independent
research. It is a static site built with [Eleventy](https://www.11ty.dev/)
from Nunjucks templates and Markdown, and published with GitHub Pages.

The output is plain HTML and CSS. There is no server code, no client-side
framework and no request to any other host when a page is viewed. Every page
works with JavaScript turned off; search on the Writing pages needs it.

## Requirements

- Node.js 24 (see `.nvmrc`) and npm.
- For the browser tests, Chromium for Playwright:
  `npx playwright install chromium` (once).

## Running it

```sh
npm ci              # install the pinned dependencies
npm run dev         # build and serve at http://localhost:8080, rebuilding on change
npm run build       # build to _site/ (drafts included, for previewing)
npm run build:prod  # production build: empties _site, leaves drafts out, fails on any placeholder
npm test            # unit and build tests (Vitest)
npm run test:e2e    # browser tests on the built site (Playwright, axe)
npm run check       # build, then every test; this is what CI runs
npm run test:linux  # every browser test in the same Linux image as CI (needs Docker); run before merging
npm run test:visual # just the screenshot comparisons, in that image
npm run favicon       # redraw the site icon after changing the wordmark or its colours
npm run social-image  # redraw the link-preview cards (see "Link previews and printing")
```

## Layout

```
src/                  site source (Eleventy input)
  _data/              site metadata, log entries, experiments, projects, talks (YAML)
  _includes/          layouts and component macros
  assets/             the one stylesheet, fonts, images
  writing/posts/      one Markdown file per post
lib/                  small modules used by the build, unit-tested
scripts/              build and test helpers
tests/                unit/, build/ (Vitest) and e2e/ (Playwright)
design/               the visual design reference; never built or published
```

## Adding a post

Create `src/writing/posts/<slug>.md`. The slug becomes the address
`/writing/<slug>/`. Every field below except the optional ones is required;
the build stops with a message naming any that are missing or invalid.

```yaml
---
title: The headline
standfirst: One or two sentences under the headline.
summary: One line for the writing list.
date: 2027-01-09          # first published
updated: 2027-01-09       # last meaningful change
pillar: private-ai        # security | instruments | private-ai
format: benchmark         # benchmark | engineering | research | talk
shows: One sentence on what the evidence supports.
does_not_show: One sentence on what a reader must not conclude.
limitations: A short paragraph.
# optional
doi: 10.5281/zenodo.0000000   # leave out and the cite block is omitted
corrections:
  - date: 2027-02-01
    note: What was wrong, and what it now says.
chart: speeds             # name of a data table in this post to draw as a chart
draft: true               # built for preview, left out of production
---
```

Reading time is worked out from the text. Write the body in Markdown below
the front matter. A closing `## References` section is placed after the
limitations box, as the design shows.

### Tables and charts

Give a post's data as a named table in its front matter, then place it in
the body with `{% datatable "speeds" %}`. Tables are numbered in the order
the front matter lists them. To draw one as a bar chart, name it in
`chart:`, add chart labels to the table, and put `{% chart %}` where the
chart goes. The chart is drawn as SVG at build time; the table stays on the
page beside it.

```yaml
chart: speeds
tables:
  speeds:
    caption: AMD FX-9800P with Radeon R7 graphics
    columns:
      - { label: Configuration }
      - { label: Prompt tok/s, numeric: true }
      - { label: Generation tok/s, numeric: true }
    rows:
      - ["CPU, 3 threads", "~6.5", "~2.5"]
      - ["Vulkan, all layers", "~40", "~3.0"]
    highlight: [[1, 1]]          # row, column of a figure to emphasise
    chart:
      groups: [Prompt processing, Generation]   # one per numeric column
      series: [CPU, Vulkan]                     # one per row
      unit: tokens per second
      axis: tokens per second (longer is faster)
      caption: Same figures as Table 1.
```

### Code and untrusted text

A fenced code block with a language (`` ```shell ``) gets the language bar.
To show untrusted text, such as an attack payload, exactly as written and
never rendered:

```
{% inert %}{% raw %}
text shown as written, links and images disabled
{% endraw %}{% endinert %}
```

Post bodies pass through Nunjucks before Markdown, so any `{{` or `{%` in a
code block or payload must sit inside `{% raw %}…{% endraw %}`.

## Adding a research log entry

Log entries live in one file per year, `src/_data/log/<year>.yml`, newest
first. Add an entry to the top of the current year's file:

```yaml
- date: 2026-12-22
  text: What was done and observed.
  tag: benchmark
```

A new year needs a new file; its page `/log/<year>/` appears on the next
build. Entries are not edited afterwards. Correct a mistake in a later entry.

Each entry gets a link such as `/log/2026/#log-2026-12-22-1`, numbered from the
oldest entry of that day, which is what the log feed points to. Adding entries
on top never changes an existing link, but editing or deleting an old entry
can. The build stops if an entry has a bad date, an empty text, a tag that is
not one lower-case word, or is out of order.

## Security policy and scripts

Every page carries a Content Security Policy in a `<meta>` tag (GitHub Pages
sets no headers): only the site's own files load, and the one inline script,
the theme script in `lib/head-script.js`, is allowed by the hash of its text.
The hash is worked out at build time in `lib/csp.js`, so editing the script
needs no other change. Any other inline script, inline style or file from
another host is blocked by the browser, and the tests fail if one is added.

## Search

The Writing pages have a search field, from a [Pagefind](https://pagefind.app/)
index of the published posts that every build writes to `_site/pagefind/`
(see `lib/search-index.js`). Only posts are indexed, and with no published
post there is no index and no field. The field is run by
`src/assets/js/search.js`, the only script besides the theme script; it
fetches the index the first time someone searches. Without scripts the field
is hidden and the full list stays. On these pages the security policy also
allows the site's own scripts and `'wasm-unsafe-eval'`, which Pagefind's
WebAssembly needs; it never allows `eval()` or inline code.

## Site icon

`src/favicon.ico` (16 and 32 pixels) and `src/apple-touch-icon.png` (180
pixels) are "s/" from the wordmark, light on the ink colour with the slash in
the accent. They are published at the root of the site and linked from every
page. `npm run favicon` draws them.

## Link previews and printing

Each post has its own preview card in its Open Graph tags: its pillar and
format, its title, the byline and the site's address, drawn into
`src/social/<post>.png`. Every other page uses the site card,
`src/assets/social.png`. Run `npm run social-image` after adding a post or
changing a post's title, pillar or format, or the site's title, description,
byline or address; commit what it writes. `src/social/cards.json` records the
text on each card, and a production build stops if a post's card is missing
or no longer matches it (other builds warn and use the site card). A card is
published only with its post, so a draft's card never goes out. Posts print on white with navigation left out and link
addresses written out, whichever theme is in use.

## The design and the site

`design/` is the visual reference, refreshed on 25 Dec 2026 to match the site:
the menu order (pages with the most to show first), Home's lead and its
"Other open-source projects" list, the dated status line on Research, JALINGO
on Work as the test target, and the Source link in the footer. The tests
compare Work, Research, Talks, About, Disclosure and the 404 page with their
design pages word for word.

The design shows the intended end state, so the site differs from it where
that state has not been reached:

- The design's Writing page lists six pieces and Home shows the latest. The
  site lists what is published. With nothing published, Writing shows no
  filter row and points to the log and to Work.
- A pillar card links to its writing once the pillar has a published piece;
  until then it links to `elsewhere` in `src/_data/site.yml`.

Things to keep in step by hand:

- Research's status line and its `status_date` are in
  `src/pages/research.njk`: update both when an experiment starts or
  finishes. A planned experiment says once that nothing is published yet;
  `outputs` in `src/_data/research.yml` is shown from "running" onwards.
- JALINGO's entry in `src/_data/projects.yml` (`target`) says only what the
  research log records.
- An instrument with no `cite` in `src/_data/projects.yml` has no citation
  box.

## Deploying

`.github/workflows/deploy.yml` publishes to GitHub Pages after every check
passes. It is off until turned on; see `DEPLOY.md` for the settings, the
switch and adding a custom domain.

## Placeholders

Anything not yet known is written as bracketed text, for example
`[link to be supplied]`, and listed in `PLACEHOLDERS.md`. A production build
fails while a placeholder remains on a published page.

## Licence

Code: MIT, see `LICENSE`. Content: all rights reserved, see `CONTENT.md`.
