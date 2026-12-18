// Smoke test: launches the built app (run `npm run e2e`, which builds first), checks each page
// opens, and saves a screenshot of each to e2e/screenshots/. Agents attach these to PRs that
// change the UI (AGENTS.md). Exits non-zero on any failure.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { _electron as electron } from "playwright-core";

const root = path.join(import.meta.dirname, "..");
const shots = path.join(import.meta.dirname, "screenshots");
fs.mkdirSync(shots, { recursive: true });

// A throwaway profile: the real one's settings and keys stay out of screenshots, and a copy of
// the app that's already running (its single-instance lock is per profile) doesn't block the test.
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "e2e-profile-"));
// colorScheme: null turns off Playwright's own light-mode emulation, so the app's theme setting decides.
const app = await electron.launch({ args: [root, `--user-data-dir=${profile}`], cwd: root, colorScheme: null, env: { ...process.env, ELECTRON_RENDERER_URL: "" } });
const errors = [];
try {
  const page = await app.firstWindow();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.waitForSelector("nav");
  const pages = await page.locator("nav button").allTextContents();
  for (const label of ["Home", "Settings", "Help"]) {
    if (!pages.includes(label)) throw new Error(`No "${label}" in the navigation`);
    await page.getByRole("button", { name: label, exact: true }).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(shots, `${label.toLowerCase()}.png`) });
  }
  // Settings > Appearance > Theme: a screenshot of Settings in each theme.
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  for (const theme of ["light", "dark"]) {
    await page.locator("#theme").selectOption(theme);
    await page.waitForTimeout(300);
    const dark = await page.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches);
    if (dark !== (theme === "dark")) throw new Error(`Choosing the ${theme} theme didn't switch the window to it`);
    await page.screenshot({ path: path.join(shots, `settings-${theme}.png`) });
  }
  await page.locator("#theme").selectOption("system");
  // The Assistant panel, when the app has one.
  const assistant = page.getByRole("button", { name: "Assistant", exact: true });
  if (await assistant.count()) {
    await assistant.click();
    await page.getByRole("complementary", { name: "Assistant" }).waitFor();
    await page.screenshot({ path: path.join(shots, "assistant.png") });
    await page.getByRole("button", { name: "Close the Assistant" }).click();
  }
  if (errors.length) throw new Error(`Errors in the window:\n${errors.join("\n")}`);
  console.log(`Smoke test passed. Screenshots: ${path.relative(root, shots)}`);
} finally {
  await app.close();
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
