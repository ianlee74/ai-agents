import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { root } from "./docs.js";

/**
 * AGENTS.md is the one rules file for AI agents. Claude Code reads it only when no CLAUDE.md is
 * present, so a CLAUDE.md (often made by running /init) would silently hide every rule in it.
 */
describe("agent rules", () => {
  it("has AGENTS.md", () => {
    expect(fs.existsSync(path.join(root, "AGENTS.md"))).toBe(true);
  });

  it("has no CLAUDE.md to hide it", () => {
    const found = ["CLAUDE.md", "CLAUDE.local.md", ".claude/CLAUDE.md"].filter((f) => fs.existsSync(path.join(root, f)));
    expect(found, "Move its content into AGENTS.md and delete it").toEqual([]);
  });
});
