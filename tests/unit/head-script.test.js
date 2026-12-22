import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { HEAD_SCRIPT } from "../../lib/head-script.js";

// Runs the head script against a minimal stand-in for the browser.
function run({ stored, systemDark = false, storageThrows = false } = {}) {
  const listeners = {};
  const classes = new Set();
  const root = { dataset: {}, classList: { add: (c) => classes.add(c) } };
  const store = new Map(stored ? [["theme", stored]] : []);
  const buttons = [{ textContent: "", hidden: true, setAttribute() {} }];
  const document = {
    documentElement: root,
    addEventListener: (type, fn) => (listeners[type] = fn),
    querySelectorAll: () => buttons,
  };
  const localStorage = {
    getItem: (k) => {
      if (storageThrows) throw new Error("blocked");
      return store.get(k) ?? null;
    },
    setItem: (k, v) => {
      if (storageThrows) throw new Error("blocked");
      store.set(k, v);
    },
  };
  const matchMedia = () => ({ matches: systemDark });
  runInNewContext(HEAD_SCRIPT, { document, localStorage, matchMedia });
  const click = () =>
    listeners.click({ target: { closest: (s) => (s === "[data-theme-toggle]" ? buttons[0] : null) } });
  listeners.DOMContentLoaded?.();
  return { root, classes, store, buttons, click };
}

describe("head script", () => {
  it("is small enough to inline", () => {
    expect(HEAD_SCRIPT.length).toBeLessThan(1200);
  });

  it("marks that scripts run, so the theme button can be shown", () => {
    expect(run().classes.has("js")).toBe(true);
  });

  it("applies a stored choice before the page renders", () => {
    expect(run({ stored: "dark" }).root.dataset.theme).toBe("dark");
    expect(run({ stored: "light", systemDark: true }).root.dataset.theme).toBe("light");
  });

  it("ignores an unknown stored value and leaves the system setting in charge", () => {
    expect(run({ stored: "purple" }).root.dataset.theme).toBeUndefined();
  });

  it("does not fail when storage is blocked", () => {
    expect(() => run({ storageThrows: true }).click()).not.toThrow();
  });

  it("labels the button with the theme in use", () => {
    expect(run().buttons[0].textContent).toBe("theme: light");
    expect(run({ systemDark: true }).buttons[0].textContent).toBe("theme: dark");
    expect(run({ stored: "dark" }).buttons[0].textContent).toBe("theme: dark");
  });

  it("switches theme on click, stores it and relabels the button", () => {
    const page = run();
    page.click();
    expect(page.root.dataset.theme).toBe("dark");
    expect(page.store.get("theme")).toBe("dark");
    expect(page.buttons[0].textContent).toBe("theme: dark");
    page.click();
    expect(page.root.dataset.theme).toBe("light");
  });
});
