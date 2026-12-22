// Every address the site must have, and the ones a later step still has to
// build. Each step removes its pages from PENDING; a test fails if a pending
// page already exists, so this list cannot go stale.
export const REQUIRED_URLS = [
  "/",
  "/writing/",
  "/writing/security/",
  "/writing/instruments/",
  "/writing/private-ai/",
  "/log/",
  "/log/2026/",
  "/research/",
  "/work/",
  "/talks/",
  "/about/",
  "/disclosure/",
  "/corrections/",
  "/404.html",
  "/feed.xml",
  "/log/feed.xml",
  "/sitemap.xml",
];

export const PENDING = new Set([
  // step 4
  "/log/",
  "/log/2026/",
  "/log/feed.xml",
  // step 5
  "/research/",
  "/work/",
  "/talks/",
  "/about/",
  "/disclosure/",
  "/corrections/",
  "/404.html",
]);
