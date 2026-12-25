# Design reference

The visual design for this site. These files are the reference to build
against; they are not part of the published site and must be excluded from
the build output.

## Contents

- `pages/` — one static HTML file per page, with all styles inline. Open
  them in a browser and resize the window: the phone layout is the same
  file at 390px wide.
  - `home.html`, `post.html`, `writing.html`, `log.html`, `research.html`,
    `work.html`, `about.html`, `talks.html` (empty state),
    `disclosure.html` (the Corrections page uses the same template),
    `404.html`
  - `home-dark.html`, `post-dark.html` — the dark theme
  - `style-sheet.html` — colour tokens with contrast ratios, type scale,
    spacing and every component
  - `build-notes.html` — how each page is produced, post front matter,
    URL structure, where JavaScript is used and its fallbacks
- `screenshots/` — full-page PNGs of each page at 1440px, and at 390px for
  the main pages.
- `fonts/` — the four self-hosted font files the site uses (Inter 400 and
  700, JetBrains Mono 400 and 500, Latin subset, WOFF2) with their
  licences (SIL Open Font License).

## Refreshed 25 Dec 2026

The pages and screenshots were brought in line with the built site: the menu
order, Home, Work (with JALINGO as the test target), Research, the full
research log, the contact email and the footer. Writing still shows six
pieces and Home the latest of them: that is the intended end state, not what
is published.

## Notes for implementation

- Styles are written inline on elements in these files because of how the
  mockup was produced. The site should use one hand-written stylesheet
  with the same values.
- Colours are CSS custom properties defined at the top of each file under
  `.t-light` and `.t-dark`. In the site they belong on `:root`, following
  `prefers-color-scheme`, with a `data-theme` override.
- The mockup uses font weights 500 and 600 in places. Only 400 and 700
  ship for Inter, so those map to 400 or 700.
- The chart on the post page is drawn with boxes here. In the site it is
  one inline SVG generated at build time from the post's data table.
- Links between pages point at the sibling `.html` files here. The real
  URL structure is in `build-notes.html`.
- Text in square brackets is a placeholder. Dates marked "placeholder"
  are not real publication dates.
