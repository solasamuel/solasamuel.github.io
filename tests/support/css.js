// Reads custom properties out of the stylesheet, grouped by selector, with
// rules inside @media blocks keyed as "@media (...) selector".
export function tokenBlocks(css) {
  const blocks = {};
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const read = (body, prefix) => {
    const rule = /([^{}]+)\{([^{}]*)\}/g;
    for (const m of body.matchAll(rule)) {
      const selector = (prefix + m[1].trim()).replace(/\s+/g, " ");
      const props = {};
      for (const p of m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);?/g)) props[p[1]] = p[2].trim();
      if (Object.keys(props).length) blocks[selector] = { ...blocks[selector], ...props };
    }
  };
  const media = /@media\s*([^{]+)\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g;
  read(clean.replace(media, ""), "");
  for (const m of clean.matchAll(media)) read(m[2], `@media ${m[1].trim()} `);
  return blocks;
}
