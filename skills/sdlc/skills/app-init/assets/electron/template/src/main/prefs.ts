import fs from "node:fs";
import path from "node:path";
import { THEMES, type Theme } from "../shared/ipc.js";

/** Preferences that aren't about AI (those are in ai.json): stored in prefs.json in userData. */
type Stored = { theme?: Theme };

export class Prefs {
  private data: Stored;
  constructor(
    private file: string,
    private defaultTheme: Theme,
  ) {
    this.data = Prefs.read(file);
  }

  private static read(file: string): Stored {
    try {
      const raw = JSON.parse(fs.readFileSync(file, "utf8")) as Stored;
      return raw && typeof raw === "object" ? raw : {};
    } catch {
      return {}; // missing or damaged: start from the defaults
    }
  }

  get theme(): Theme {
    return THEMES.includes(this.data.theme as Theme) ? (this.data.theme as Theme) : this.defaultTheme;
  }

  setTheme(theme: Theme) {
    if (!THEMES.includes(theme)) throw new Error(`Unknown theme: ${String(theme)}`);
    this.data = { ...this.data, theme };
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, this.file);
  }
}
