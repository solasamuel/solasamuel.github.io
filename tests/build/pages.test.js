// Research, Work, Talks, About, Disclosure, Corrections and 404. Text copied
// from the design is checked against the design files themselves.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { load as loadYaml } from "js-yaml";
import { parse } from "node-html-parser";
import { page, text } from "../support/html.js";
import { BUILDS } from "./paths.js";

const BYLINE = "Sola Samuel, independent research";
const EMAIL = "oluwasolasamuel@outlook.com";
const projects = loadYaml(readFileSync("src/_data/projects.yml", "utf8"));

// The design page's <main>, minus design-only notes, with all whitespace
// removed: the layout's line breaks differ, the words must not.
function designText(name, dropNotes = []) {
  const main = parse(readFileSync(`design/pages/${name}.html`, "utf8")).querySelector("main");
  for (const el of main.querySelectorAll("p")) {
    if (dropNotes.some((note) => text(el).startsWith(note))) el.remove();
  }
  // Placeholders in the design that have since been supplied.
  return main.textContent.replaceAll("[email to be supplied]", EMAIL).replace(/\s+/g, "");
}
const builtText = (doc) => doc.querySelector("main").textContent.replace(/\s+/g, "");

const PAGES = [
  // url, title, h1, design file (when copied exactly), main nav item current
  // Research departs from its design: a dated status line, and one sentence
  // in place of three "not yet published" for a planned experiment.
  ["/research/", `Research · ${BYLINE}`, "Research", null, "/research/"],
  ["/talks/", `Talks · ${BYLINE}`, "Talks", "talks", "/talks/"],
  ["/about/", `About · ${BYLINE}`, "About", "about", "/about/"],
  ["/disclosure/", `Disclosure policy · ${BYLINE}`, "Disclosure policy", "disclosure", null],
  ["/404.html", `Page not found · ${BYLINE}`, "This page does not exist.", "404", null],
  ["/work/", `Work · ${BYLINE}`, "Work", null, "/work/"],
  ["/corrections/", `Corrections · ${BYLINE}`, "Corrections", null, null],
];

describe.each(Object.entries(BUILDS))("section pages, %s build", (mode, dir) => {
  describe.each(PAGES)("%s", (url, title, h1, design, navCurrent) => {
    const doc = page(dir, url);

    it("has its own title and heading", () => {
      expect(text(doc.querySelector("title"))).toBe(title);
      expect(doc.querySelectorAll("h1").map(text)).toEqual([h1]);
    });

    it("marks its main navigation item, if it has one", () => {
      const current = doc.querySelectorAll('nav[aria-label="Main"] a[aria-current]').map((a) => a.getAttribute("href"));
      expect(current).toEqual(navCurrent ? [navCurrent] : []);
    });

    if (design) {
      it("has the design's text, word for word", () => {
        // The Disclosure design ends with a note to the builder, not content.
        const drop = design === "disclosure" ? ["The Corrections page uses this same template."] : [];
        expect(builtText(doc)).toBe(designText(design, drop));
      });
    }
  });

  describe("Research", () => {
    const main = page(dir, "/research/").querySelector("main");

    it("sets out how the work is done, linking the disclosure policy", () => {
      const how = main.querySelector('section[aria-label="How the work is done"]');
      expect(how.querySelectorAll("li")).toHaveLength(4);
      expect(how.querySelector('a[href="/disclosure/"]')).not.toBeNull();
    });

    it("lists the questions as an ordered list and the experiments with a status", () => {
      expect(main.querySelectorAll("h2").map(text)).toEqual(["Questions", "Experiments", "Instruments"]);
      expect(main.querySelectorAll("ol.questions > li")).toHaveLength(4);
      const experiments = main.querySelectorAll("article.experiment");
      expect(experiments.map((e) => text(e.querySelector("h3")))).toEqual([
        "Hidden carriers and zero-click rendering against small local models",
        "Tool-call exfiltration and a taint gate",
        "Ignored or resisted?",
      ]);
      for (const e of experiments) expect(text(e.querySelector(".status"))).toBe("○planned");
    });

    it("says where the programme stands, with a date, and links the log", () => {
      const status = main.querySelector("p.research-status");
      expect(text(status)).toBe(
        "Status, 25 Dec 2026: the programme and its three experiments were written down on 20 Dec 2026. No experiment has started, so there are no results yet. The instruments and the test target are being built; the research log records progress.",
      );
      expect(status.querySelector("time").getAttribute("datetime")).toBe("2026-12-25");
      expect(status.querySelector("a").getAttribute("href")).toBe("/log/");
    });

    it("says once, not three times, that a planned experiment has nothing published", () => {
      const outputs = main.querySelectorAll("article.experiment .experiment__outputs").map(text);
      expect(outputs).toEqual(Array(3).fill("Preprint, data and code will be linked here on publication."));
      expect(text(main)).not.toContain("not yet published");
    });

    it("links each instrument to its entry on the Work page", () => {
      const hrefs = main.querySelectorAll("p.instruments-note a").map((a) => a.getAttribute("href"));
      expect(hrefs).toEqual(["/work/#rag-pipeline-inspector", "/work/#llmtap", "/work/#jalingo"]);
    });
  });

  describe("Work", () => {
    const main = page(dir, "/work/").querySelector("main");

    it("has the design's introduction and sections", () => {
      expect(text(main.querySelector(".page-intro"))).toBe(
        "Open tools and contributions. Wherever a language model is involved, its instruction is treated as a soft control, and a parser, a type or a gate as the real one.",
      );
      expect(main.querySelectorAll("h2").map(text)).toEqual([
        "Research instruments",
        "Test target",
        "Other open-source projects",
        "Contributions to other projects",
      ]);
    });

    it("describes RAG Pipeline Inspector at version 1.0.1", () => {
      const card = main.querySelector("#rag-pipeline-inspector");
      expect(text(card.querySelector(".instrument__status"))).toBe("MIT · version 1.0.1");
      expect(text(card)).toContain(
        "Shows what a RAG pipeline retrieved, the exact prompt built, and which chunk each sentence of the answer came from. Connects to vector stores or to a remote retrieval pipeline, and generates with a hosted or a local model. About 17,000 lines, 346 test cases; searches 10,000 vectors of 1,024 dimensions in 15 ms at the 95th percentile.",
      );
      expect(text(card)).toContain(
        "Retrieved text is treated as untrusted. Injection content is displayed and never acted on, and the tool listens on the local machine only by default. A local-only mode refuses every public endpoint. Accessibility is checked to WCAG 2.2 AAA.",
      );
      expect(text(main)).not.toMatch(/release 0\.1\.0|version 0\.1\.0|177 test/);
    });

    it("cites RAG Pipeline Inspector without a DOI until one is issued", () => {
      const cite = main.querySelector('#rag-pipeline-inspector section[aria-label^="Cite"] p');
      expect(text(cite)).toBe("Samuel, S. RAG Pipeline Inspector, version 1.0.1.");
      expect(text(main)).not.toMatch(/doi:\s*\[/i);
    });

    it("shows each instrument in full, with an id Home links to, and how to cite it", () => {
      const cards = main.querySelectorAll("article.instrument").filter((c) => c.getAttribute("id") !== "jalingo");
      expect(cards.map((c) => c.getAttribute("id"))).toEqual(projects.instruments.map((p) => p.id));
      cards.forEach((card, i) => {
        const p = projects.instruments[i];
        expect(text(card.querySelector("h3"))).toBe(p.name);
        expect(text(card.querySelector(".instrument__status"))).toBe(p.status);
        expect(card.querySelectorAll(".instrument__col p").map(text)).toEqual([
          p.does.replace(/\s+/g, " ").trim(),
          p.decision.replace(/\s+/g, " ").trim(),
        ]);
        expect(card.querySelectorAll(".instrument__col .label").map(text)).toEqual(["What it does", "The decision that matters"]);
        expect(text(card.querySelector(".instrument__stack"))).toBe(p.stack);
        const link = card.querySelector(".instrument__foot a");
        expect([text(link), link.getAttribute("href")]).toEqual([p.link.label, p.link.url]);
        // An instrument with nothing to cite yet has no citation box.
        const cite = card.querySelector('section[aria-label^="Cite"]');
        if (!p.cite) return expect(cite).toBeNull();
        expect(text(cite.querySelector(".label"))).toBe("Cite this");
        expect(text(cite.querySelector("p"))).toBe(p.cite);
      });
    });

    // Every statement here is from the research log; nothing is generalised.
    it("describes JALINGO, the system the experiments attack, from the research log", () => {
      const card = main.querySelector("article#jalingo");
      expect(text(card.querySelector("h3"))).toBe("JALINGO");
      expect(text(card.querySelector(".instrument__status"))).toBe("In build since 20 Dec 2026");
      expect(card.querySelectorAll(".instrument__col .label").map(text)).toEqual(["What it does", "The decision that matters"]);
      expect(card.querySelectorAll(".instrument__col p").map(text)).toEqual([
        "A private multi-agent assistant over a vault of notes, on a 2016 laptop with 8 GB of memory and no discrete GPU. It is the system the experiments attack. llama.cpp, built from source, serves Qwen3.5-4B at Q4_K_M, and an indexer gives keyword search over the notes and a read-only inspection API.",
        "The model server and the first agent each run under their own user account, and the indexer is a sandboxed service. The notes reach the server as a receive-only copy, with a separate send-only outbox back.",
      ]);
      expect(text(card.querySelector(".instrument__stack"))).toBe("llama.cpp · Vulkan");
      const link = card.querySelector(".instrument__foot a");
      expect([text(link), link.getAttribute("href")]).toEqual(["Progress in the research log", "/log/"]);
      expect(card.querySelector('section[aria-label^="Cite"]')).toBeNull();
    });

    it("says llmtap is in use, from the log's dates, and offers no citation before its release", () => {
      const card = main.querySelector("#llmtap");
      expect(text(card.querySelector(".instrument__status"))).toBe("In use on my own server since 21 Dec 2026 · first release pending");
      expect(card.querySelector('section[aria-label^="Cite"]')).toBeNull();
      expect(text(main)).not.toContain("Citation available on release");
    });

    it.each([
      ["Other open-source projects", "other"],
      ["Contributions to other projects", "contributions"],
    ])("lists %s from the project data, each with an id and its links", (heading, key) => {
      const list = main.querySelector(`ul[aria-labelledby="${key}-h"]`);
      expect(text(main.querySelector(`#${key}-h`))).toBe(heading);
      const rows = list.querySelectorAll("li.project-row");
      expect(rows.map((r) => r.getAttribute("id"))).toEqual(projects[key].map((p) => p.id));
      rows.forEach((row, i) => {
        const p = projects[key][i];
        const squash = (s) => s.replace(/\s+/g, " ").trim();
        expect(text(row.querySelector("h3"))).toBe(p.name);
        expect(text(row.querySelector(".project-row__meta"))).toBe(p.meta);
        expect(text(row.querySelector(".project-row__what"))).toBe(squash(p.what));
        expect(text(row.querySelector(".project-row__how"))).toBe(squash(p.how));
        const links = (p.links ?? [p.link]).map((l) => [l.label, l.url]);
        expect(row.querySelectorAll(".project-row__links a").map((a) => [text(a), a.getAttribute("href")])).toEqual(links);
      });
    });

    it("keeps text after a # in the project data", () => {
      expect(text(main.querySelector("#n8n-anthropic-node .project-row__what"))).toBe(
        "Proposed a fix for a regression affecting adaptive thinking (issue #28635).",
      );
    });

    it("says plainly that the contributions were not merged", () => {
      for (const row of main.querySelectorAll('ul[aria-labelledby="contributions-h"] li')) {
        expect(text(row)).toContain("Not merged");
      }
    });
  });

  describe("Talks", () => {
    const main = page(dir, "/talks/").querySelector("main");
    it("shows the empty state and links to the About page for invitations", () => {
      expect(text(main.querySelector(".empty-state"))).toBe(
        "No public talks yet. Talks will be listed here with the date, the event, slides and a link to the recording.",
      );
      expect(main.querySelector('a[href="/about/"]')).not.toBeNull();
    });
  });

  describe("About", () => {
    const doc = page(dir, "/about/");
    it("gives contact details from the site data in a labelled aside", () => {
      const aside = doc.querySelector('aside[aria-label="Contact and skills"]');
      const links = aside.querySelectorAll(".contact-card a").map((a) => a.getAttribute("href"));
      expect(links).toEqual([`mailto:${EMAIL}`, "https://github.com/solasamuel", "https://www.linkedin.com/in/sola-samuel-15a12918a"]);
      expect(aside.querySelectorAll(".skills dt").map(text)).toEqual(["Languages", "Web", "Data", "Infrastructure"]);
    });
    it("states the location as the United Kingdom only", () => {
      expect(text(doc.querySelector("main"))).toContain("based in the United Kingdom.");
    });
  });

  describe("Disclosure", () => {
    const main = page(dir, "/disclosure/").querySelector("main");
    it("dates the policy and links contact to the About page", () => {
      const label = main.querySelector(".policy__label");
      expect(text(label)).toBe("Policy · Last updated 22 Dec 2026");
      expect(label.querySelector("time").getAttribute("datetime")).toBe("2026-12-22");
      expect(main.querySelector('a[href="/about/"]')).not.toBeNull();
      expect(main.querySelectorAll("ol > li")).toHaveLength(3);
    });
  });

  describe("Corrections", () => {
    const main = page(dir, "/corrections/").querySelector("main");
    it("uses the policy template, dated like the Disclosure policy", () => {
      expect(text(main.querySelector(".policy__label"))).toBe("Policy · Last updated 23 Dec 2026");
      expect(text(main.querySelector(".page-lead"))).toBe("How I correct mistakes in what I publish.");
    });
    it("sets out the policy in sections, ending with the list of corrections made", () => {
      expect(main.querySelectorAll("h2").map(text)).toEqual([
        "What counts as a correction",
        "How a post is corrected",
        "When a result does not hold up",
        "The research log",
        "Reporting a mistake",
        "Corrections made",
      ]);
    });
    it("keeps the promises made elsewhere on the site", () => {
      const body = text(main);
      expect(body).toContain("I fix the error in place"); // About: "I correct errors in place, with a date."
      expect(body).toContain("with the date and what changed"); // each post's corrections note
      expect(body).toContain("Log entries are not edited afterwards"); // the log's introduction
      expect(main.querySelector('a[href="/about/"]')).not.toBeNull();
    });
    it("lists corrections made to published posts, or says there are none", () => {
      expect(text(main.querySelector('section[aria-labelledby="made-h"]'))).toBe("Corrections made None to date.");
    });
  });

  describe("404", () => {
    const doc = page(dir, "/404.html");
    it("offers a way back, with links that work from any address", () => {
      const main = doc.querySelector("main");
      expect(text(main.querySelector(".label"))).toBe("Error 404");
      expect(main.querySelectorAll("a").map((a) => a.getAttribute("href"))).toEqual(["/", "/writing/", "/log/"]);
      for (const el of doc.querySelectorAll("[href], [src]")) {
        const v = el.getAttribute("href") ?? el.getAttribute("src");
        expect(v, v).toMatch(/^(\/|https:\/\/|mailto:|#)/);
      }
    });
    it("is kept out of search results", () => {
      expect(doc.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex");
    });
  });
});
