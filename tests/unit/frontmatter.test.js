import { describe, expect, it } from "vitest";
import { validatePost } from "../../lib/frontmatter.js";
import { validPost } from "../support/sample-post.js";

const REQUIRED = [
  "title", "standfirst", "summary", "date", "updated", "pillar", "format",
  "shows", "does_not_show", "limitations",
];

describe("validatePost", () => {
  it("accepts a complete post", () => {
    expect(validatePost(validPost())).toEqual([]);
  });

  it("accepts every optional field", () => {
    const post = {
      ...validPost(),
      doi: "10.5281/zenodo.1234567",
      corrections: [{ date: new Date("2027-02-01"), note: "Fixed a figure." }],
      draft: true,
    };
    expect(validatePost(post)).toEqual([]);
  });

  it.each(REQUIRED)("rejects a post without %s", (field) => {
    const post = validPost();
    delete post[field];
    expect(validatePost(post)).toEqual([`${field} is required`]);
  });

  it.each(["title", "standfirst", "summary", "shows", "does_not_show", "limitations"])(
    "rejects a blank %s",
    (field) => {
      expect(validatePost({ ...validPost(), [field]: "  " })).toEqual([`${field} is required`]);
    },
  );

  it("rejects an unknown pillar or format", () => {
    expect(validatePost({ ...validPost(), pillar: "ai" })).toEqual([
      "pillar must be one of security, instruments, private-ai",
    ]);
    expect(validatePost({ ...validPost(), format: "essay" })).toEqual([
      "format must be one of benchmark, engineering, research, talk",
    ]);
  });

  it("rejects dates that are not dates, and an update before publication", () => {
    expect(validatePost({ ...validPost(), date: "soon" })).toEqual(["date must be a date (YYYY-MM-DD)"]);
    expect(validatePost({ ...validPost(), updated: new Date("2027-01-01") })).toEqual([
      "updated must not be before date",
    ]);
  });

  it("rejects malformed corrections", () => {
    expect(validatePost({ ...validPost(), corrections: "none" })).toEqual([
      "corrections must be a list of { date, note }",
    ]);
    expect(validatePost({ ...validPost(), corrections: [{ date: new Date("2027-02-01") }] })).toEqual([
      "corrections[0].note is required",
    ]);
  });

  it("rejects a chart that names no table, or a table without chart labels", () => {
    expect(validatePost({ ...validPost(), chart: "missing" })).toEqual([
      'chart names table "missing", which this post does not have',
    ]);
    const post = validPost();
    delete post.tables.speeds.chart;
    expect(validatePost(post)).toEqual(['chart table "speeds" has no chart labels']);
  });

  it("rejects a non-boolean draft and a non-text doi", () => {
    expect(validatePost({ ...validPost(), draft: "yes" })).toEqual(["draft must be true or false"]);
    expect(validatePost({ ...validPost(), doi: 123 })).toEqual(["doi must be text"]);
  });

  it("rejects unknown fields, so a misspelling is caught", () => {
    expect(validatePost({ ...validPost(), does_not_shows: "x" })).toEqual(["unknown field does_not_shows"]);
  });

  it("allows Eleventy's own fields", () => {
    expect(validatePost({ ...validPost(), layout: "x", permalink: "/y/", tags: ["z"] })).toEqual([]);
  });
});
