import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PROVIDERS } from "../src/main/ai/index.js";
import { NAMED_CONTROLS, PAGES, SETTINGS_SECTIONS } from "../src/shared/ui.js";
import { root } from "./docs.js";

/**
 * docs/USER-GUIDE.md covers everything a user can see by name. It is shown under Help and is the
 * Assistant's reference, so a missing page or provider means wrong answers. When this fails,
 * fix the guide, not the test. To cover something new, add it to src/shared/ui.ts.
 */
const guide = fs.readFileSync(path.join(root, "docs", "USER-GUIDE.md"), "utf8");

describe("the user guide", () => {
  it("names every page", () => {
    expect(PAGES.map((p) => p.label).filter((l) => !guide.includes(l))).toEqual([]);
  });

  it("names every Settings section", () => {
    expect(SETTINGS_SECTIONS.map((s) => s.label).filter((l) => !guide.includes(l))).toEqual([]);
  });

  it("names every AI provider", () => {
    expect(PROVIDERS.map((p) => p.name).filter((n) => !guide.includes(n))).toEqual([]);
  });

  it("names the other labelled controls", () => {
    expect(NAMED_CONTROLS.filter((c) => !guide.includes(c))).toEqual([]);
  });
});
