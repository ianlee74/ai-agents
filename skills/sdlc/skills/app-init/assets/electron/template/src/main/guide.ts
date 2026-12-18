import { app } from "electron";
import fs from "node:fs";
import path from "node:path";

/**
 * The user guide (docs/USER-GUIDE.md): shown under Help, and the Assistant's reference when the
 * app has one. Installed builds carry a copy in resources/ (electron-builder.yml, extraResources).
 */
export function readGuide(): string {
  const file = app.isPackaged ? path.join(process.resourcesPath, "USER-GUIDE.md") : path.join(app.getAppPath(), "docs", "USER-GUIDE.md");
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return "# User guide\n\nThe guide couldn't be found.";
  }
}
