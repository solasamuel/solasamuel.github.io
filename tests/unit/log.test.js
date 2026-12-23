import { describe, expect, it } from "vitest";
import { byMonth, logEntries, validateLog } from "../../lib/log.js";

const LOG = {
  2026: [
    { date: "2026-12-22", text: "Third.", tag: "jalingo" },
    { date: "2026-12-22", text: "Second.", tag: "benchmark" },
    { date: "2026-12-21", text: "First of the 21st.", tag: "llmtap" },
    { date: "2026-11-30", text: "November.", tag: "research" },
  ],
  2027: [{ date: "2027-01-02", text: "New year.", tag: "hardware" }],
};

describe("logEntries", () => {
  it("flattens every year, newest first", () => {
    expect(logEntries(LOG).map((e) => e.text)).toEqual(["New year.", "Third.", "Second.", "First of the 21st.", "November."]);
  });

  it("can keep to one year", () => {
    expect(logEntries(LOG, "2026")).toHaveLength(4);
    expect(logEntries(LOG, 2027).map((e) => e.year)).toEqual(["2027"]);
  });

  it("numbers entries within a day from the oldest, so ids never move when entries are added on top", () => {
    expect(logEntries(LOG).map((e) => e.id)).toEqual([
      "log-2027-01-02-1",
      "log-2026-12-22-2",
      "log-2026-12-22-1",
      "log-2026-12-21-1",
      "log-2026-11-30-1",
    ]);
    const added = { 2026: [{ date: "2026-12-22", text: "Fourth.", tag: "x" }, ...LOG[2026]] };
    expect(logEntries(added).slice(1, 3).map((e) => e.id)).toEqual(["log-2026-12-22-2", "log-2026-12-22-1"]);
  });

  it("links each entry to its place on its year page", () => {
    expect(logEntries(LOG)[1].url).toBe("/log/2026/#log-2026-12-22-2");
  });

  it("does not change the data it is given", () => {
    const before = JSON.stringify(LOG);
    logEntries(LOG);
    expect(JSON.stringify(LOG)).toBe(before);
  });
});

describe("byMonth", () => {
  it("groups entries under month headings, newest first", () => {
    const groups = byMonth(logEntries(LOG));
    expect(groups.map((g) => [g.label, g.entries.length])).toEqual([
      ["January 2027", 1],
      ["December 2026", 3],
      ["November 2026", 1],
    ]);
  });
});

describe("validateLog", () => {
  it("accepts the sample log", () => {
    expect(validateLog(LOG)).toEqual([]);
  });

  it.each([
    [{ 2026: [{ date: "22/12/2026", text: "x", tag: "a" }] }, "2026[0].date must be YYYY-MM-DD"],
    [{ 2026: [{ date: "2026-12-22", text: " ", tag: "a" }] }, "2026[0].text is required"],
    [{ 2026: [{ date: "2026-12-22", text: "x", tag: "Two words" }] }, "2026[0].tag must be one lower-case word"],
    [{ 2026: [{ date: "2027-01-01", text: "x", tag: "a" }] }, "2026[0] is dated 2027 but is in the 2026 file"],
    [{ 2026: [{ date: "2026-12-21", text: "x", tag: "a" }, { date: "2026-12-22", text: "y", tag: "a" }] }, "2026[1] is newer than the entry above it; newest goes first"],
    [{ 2026: [{ date: "2026-12-22", text: "x", tag: "a", extra: 1 }] }, "2026[0] has unknown field extra"],
    [{ 2026: "not a list" }, "2026 must be a list of entries"],
  ])("rejects %j", (log, message) => {
    expect(validateLog(log)).toEqual([message]);
  });
});
