import fs from "node:fs";
import path from "node:path";

/** Helpers for the doc tests. */

export const root = path.join(import.meta.dirname, "..");
const IGNORE = new Set(["node_modules", "out", "dist", "release", ".git", ".vite"]);

export function markdownFiles(dir = root): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return IGNORE.has(e.name) ? [] : markdownFiles(path.join(dir, e.name));
    return e.name.endsWith(".md") ? [path.join(dir, e.name)] : [];
  });
}

/** The text with fenced code blocks and inline code taken out. */
export function prose(src: string): string {
  const out: string[] = [];
  let fence: string | null = null;
  for (const line of src.replace(/\r\n?/g, "\n").split("\n")) {
    const f = line.match(/^\s*(```+|~~~+)/);
    if (fence) {
      if (f && f[1]!.startsWith(fence)) fence = null;
      continue;
    }
    if (f) {
      fence = f[1]!;
      continue;
    }
    out.push(line.replace(/`[^`]*`/g, ""));
  }
  return out.join("\n");
}

/** GitHub's anchor ids for a file's headings: lower case, punctuation dropped, spaces to dashes, repeats numbered. */
export function anchors(src: string): Set<string> {
  const seen = new Map<string, number>();
  const ids = new Set<string>();
  for (const line of prose(src).split("\n")) {
    const m = /^#{1,6}\s+(.+?)\s*#*\s*$/.exec(line);
    if (!m) continue;
    const base = m[1]!
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, "")
      .trim()
      .replace(/\s/g, "-");
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    ids.add(n ? `${base}-${n}` : base);
  }
  return ids;
}
