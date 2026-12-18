import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { Prefs } from "../src/main/prefs.js";

const dirs: string[] = [];
const tempFile = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "prefs-"));
  dirs.push(dir);
  return path.join(dir, "prefs.json");
};
afterEach(() => dirs.splice(0).forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

describe("Prefs: theme", () => {
  it("starts with the app's default theme", () => {
    expect(new Prefs(tempFile(), "dark").theme).toBe("dark");
  });

  it("remembers the chosen theme across restarts", () => {
    const file = tempFile();
    new Prefs(file, "system").setTheme("light");
    expect(new Prefs(file, "system").theme).toBe("light");
  });

  it("falls back to the default when the file is damaged or holds an unknown theme", () => {
    const file = tempFile();
    fs.writeFileSync(file, "{not json");
    expect(new Prefs(file, "system").theme).toBe("system");
    fs.writeFileSync(file, JSON.stringify({ theme: "purple" }));
    expect(new Prefs(file, "light").theme).toBe("light");
  });

  it("refuses an unknown theme", () => {
    expect(() => new Prefs(tempFile(), "system").setTheme("purple" as never)).toThrow(/Unknown theme/);
  });
});
