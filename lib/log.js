// The research log: data checks, flattening and month groups.
// The data is one YAML file per year in src/_data/log, newest entry first.
const FIELDS = new Set(["date", "text", "tag"]);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

// Returns a list of problems; an empty list means the log is valid.
export function validateLog(log) {
  const errors = [];
  for (const [year, entries] of Object.entries(log ?? {})) {
    if (!Array.isArray(entries)) {
      errors.push(`${year} must be a list of entries`);
      continue;
    }
    entries.forEach((e, i) => {
      const at = `${year}[${i}]`;
      for (const key of Object.keys(e ?? {})) if (!FIELDS.has(key)) errors.push(`${at} has unknown field ${key}`);
      const date = String(e?.date ?? "");
      if (!ISO_DATE.test(date) || Number.isNaN(Date.parse(date))) errors.push(`${at}.date must be YYYY-MM-DD`);
      else if (date.slice(0, 4) !== String(year)) errors.push(`${at} is dated ${date.slice(0, 4)} but is in the ${year} file`);
      else if (i > 0 && date > String(entries[i - 1].date)) errors.push(`${at} is newer than the entry above it; newest goes first`);
      if (typeof e?.text !== "string" || e.text.trim() === "") errors.push(`${at}.text is required`);
      if (typeof e?.tag !== "string" || !/^[a-z0-9-]+$/.test(e.tag)) errors.push(`${at}.tag must be one lower-case word`);
    });
  }
  return errors;
}

// Every entry, newest first, or one year's. Each gets its year, an id that is
// numbered from the oldest entry of its day (so adding entries on top never
// moves an id), and the address of its place on its year page.
export function logEntries(log, onlyYear) {
  return Object.keys(log ?? {})
    .filter((year) => onlyYear === undefined || year === String(onlyYear))
    .sort((a, b) => b.localeCompare(a))
    .flatMap((year) => {
      const entries = log[year];
      return entries.map((e, i) => {
        const n = entries.slice(i).filter((later) => later.date === e.date).length;
        const id = `log-${e.date}-${n}`;
        return { ...e, year, id, url: `/log/${year}/#${id}` };
      });
    });
}

// Entries under month headings such as "December 2026", in the order given.
export function byMonth(entries) {
  const groups = [];
  for (const e of entries) {
    const label = MONTH.format(new Date(`${e.date}T00:00:00Z`));
    if (groups.at(-1)?.label !== label) groups.push({ label, entries: [] });
    groups.at(-1).entries.push(e);
  }
  return groups;
}
