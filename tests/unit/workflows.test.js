import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { load as loadYaml } from "js-yaml";

const workflow = (name) => loadYaml(readFileSync(`.github/workflows/${name}`, "utf8"));
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const deploy = workflow("deploy.yml");
const ci = workflow("ci.yml");

const steps = (wf) => Object.values(wf.jobs).flatMap((j) => j.steps ?? []);
const runs = (job) => job.steps.filter((s) => s.run).map((s) => s.run.trim());

describe("both workflows", () => {
  it.each([["ci.yml", ci], ["deploy.yml", deploy]])("%s pins every action to a full commit", (_n, wf) => {
    const uses = steps(wf).filter((s) => s.uses).map((s) => s.uses);
    expect(uses.length).toBeGreaterThan(0);
    for (const u of uses) expect(u).toMatch(/^actions\/[a-z-]+@[0-9a-f]{40}$/);
  });

  it.each([["ci.yml", ci], ["deploy.yml", deploy]])("%s may only read the repository by default", (_n, wf) => {
    expect(wf.permissions).toEqual({ contents: "read" });
  });

  it.each([["ci.yml", ci.jobs.check], ["deploy.yml", deploy.jobs.build]])(
    "%s passes the private terms secret to the tests",
    (_n, job) => {
      expect(job.env).toEqual({ FORBIDDEN_TERMS: "${{ secrets.FORBIDDEN_TERMS }}" });
    },
  );

  it("only the deploy workflow publishes", () => {
    const publishes = (wf) => steps(wf).some((s) => /actions\/(deploy-pages|upload-pages-artifact)@/.test(s.uses ?? ""));
    expect(publishes(ci)).toBe(false);
    expect(publishes(deploy)).toBe(true);
  });
});

describe("deploy workflow", () => {
  const { build, deploy: publish } = deploy.jobs;

  it("runs on pushes to main, or by hand", () => {
    expect(deploy.on).toEqual({ push: { branches: ["main"] }, workflow_dispatch: null });
  });

  it("stays off until the repository variable PAGES_DEPLOY is set to on", () => {
    expect(build.if).toBe("vars.PAGES_DEPLOY == 'on'");
    expect(publish.needs).toBe("build");
  });

  it("never runs two deployments at once, nor cancels one half way", () => {
    expect(deploy.concurrency).toEqual({ group: "pages", "cancel-in-progress": false });
  });

  it("builds in the same image as the checks", () => {
    expect(build.container.image).toBe(ci.jobs.check.container.image);
  });

  it("refuses to deploy without the private terms to check against", () => {
    const guard = build.steps.find((s) => s.run && s.run.includes("FORBIDDEN_TERMS"));
    expect(guard).toBeDefined();
    expect(guard.run).toMatch(/test -n "\$FORBIDDEN_TERMS"/);
    expect(build.env).toEqual({ FORBIDDEN_TERMS: "${{ secrets.FORBIDDEN_TERMS }}" });
  });

  it("installs, passes every check, then makes the production build", () => {
    const commands = runs(build).filter((r) => r.startsWith("npm"));
    expect(commands).toEqual(["npm ci", "npm run check", "npm run build:prod"]);
  });

  it("uploads the production build and publishes it with the official Pages actions", () => {
    const uses = build.steps.map((s) => s.uses?.split("@")[0]).filter(Boolean);
    expect(uses).toEqual([
      "actions/checkout",
      "actions/setup-node",
      "actions/configure-pages",
      "actions/upload-pages-artifact",
    ]);
    const upload = build.steps.find((s) => s.uses?.startsWith("actions/upload-pages-artifact@"));
    expect(upload.with).toEqual({ path: "_site" });
    expect(publish.steps.map((s) => s.uses.split("@")[0])).toEqual(["actions/deploy-pages"]);
  });

  it("gives the publishing job, and only it, the rights to deploy", () => {
    expect(build.permissions).toBeUndefined();
    expect(publish.permissions).toEqual({ pages: "write", "id-token": "write" });
    expect(publish.environment).toEqual({
      name: "github-pages",
      url: "${{ steps.deployment.outputs.page_url }}",
    });
  });
});

describe("production build script", () => {
  it("empties the output folder first, so no page from an earlier build (such as a draft) is kept", () => {
    expect(pkg.scripts["build:prod"]).toMatch(/^rm -rf _site && ELEVENTY_ENV=production eleventy && node scripts\/prod-guard\.js _site$/);
  });
});

describe("DEPLOY.md", () => {
  it("exists and covers the settings, the switch, the secret and a custom domain", () => {
    expect(existsSync("DEPLOY.md")).toBe(true);
    const doc = readFileSync("DEPLOY.md", "utf8");
    for (const s of ["GitHub Actions", "PAGES_DEPLOY", "FORBIDDEN_TERMS", "custom domain", "CNAME", "Enforce HTTPS"]) {
      expect(doc).toContain(s);
    }
  });
});
