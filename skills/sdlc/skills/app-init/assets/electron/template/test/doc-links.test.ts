import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { anchors, markdownFiles, prose, root } from "./docs.js";

/** Every relative link between the repo's markdown files points at a file, folder or heading that exists. */
describe("links between docs", () => {
  const files = markdownFiles();

  it("finds the standard docs", () => {
    const rel = files.map((f) => path.relative(root, f).replace(/\\/g, "/"));
    expect(rel).toEqual(
      expect.arrayContaining([
        "README.md",
        "AGENTS.md",
        "docs/ARCHITECTURE.md",
        "docs/UI-STANDARDS.md",
        "docs/USER-GUIDE.md",
        "docs/SPEC.md",
        "docs/AI.md",
        "docs/RELEASING.md",
      ]),
    );
  });

  it("all resolve: files, folders and anchors", () => {
    const broken: string[] = [];
    for (const file of files) {
      const rel = path.relative(root, file).replace(/\\/g, "/");
      for (const m of prose(fs.readFileSync(file, "utf8")).matchAll(/\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
        const target = m[1]!.replace(/^<|>$/g, "");
        if (/^(https?:|mailto:)/i.test(target)) continue;
        const [p, hash] = target.split("#") as [string, string | undefined];
        const dest = p ? path.resolve(path.dirname(file), decodeURIComponent(p)) : file;
        if (!fs.existsSync(dest)) {
          broken.push(`${rel}: ${target} (no such file)`);
          continue;
        }
        if (hash && dest.endsWith(".md") && !anchors(fs.readFileSync(dest, "utf8")).has(hash.toLowerCase()))
          broken.push(`${rel}: ${target} (no such heading)`);
      }
    }
    expect(broken).toEqual([]);
  });
});
