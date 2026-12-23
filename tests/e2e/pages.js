// Every page the browser tests visit. Each step adds its pages here.
export const POSTS = ["/writing/integrated-gpu-prompt-speed/"];

export const WRITING = ["/writing/", "/writing/security/", "/writing/instruments/", "/writing/private-ai/"];

export const LOG = ["/log/", "/log/2026/"];

export const SECTIONS = ["/research/", "/work/", "/talks/", "/about/", "/disclosure/", "/corrections/", "/404.html"];

export const PAGES = ["/", ...WRITING, ...LOG, ...SECTIONS, ...POSTS];

export const WIDTHS = [390, 1440];

// System setting, and a stored choice that overrides it (null for none).
export const THEMES = [
  { name: "light", scheme: "light", stored: null, bg: "rgb(246, 248, 249)" },
  { name: "dark", scheme: "dark", stored: null, bg: "rgb(14, 21, 25)" },
  { name: "stored dark over light system", scheme: "light", stored: "dark", bg: "rgb(14, 21, 25)" },
  { name: "stored light over dark system", scheme: "dark", stored: "light", bg: "rgb(246, 248, 249)" },
];

/** Applies a theme before any page script runs. */
export async function useTheme(page, theme) {
  await page.emulateMedia({ colorScheme: theme.scheme });
  if (theme.stored) {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme.stored);
  }
}
