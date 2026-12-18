import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { FIRST_VERSION, isPlainVersion, nextVersion } from "../src/shared/release.js";

/**
 * Build a release on this computer (docs/RELEASING.md).
 *
 *   npm run release                    next patch version, build only
 *   npm run release -- 1.4.0           that version, build only
 *   npm run release -- --publish       build, then upload to the GitHub Release vX.Y.Z
 *   npm run release -- 1.4.0 --publish
 *
 * electron-builder can only build the installers for the operating system it runs on, so a full
 * release by hand means running this with --publish on Windows, macOS and Linux in turn: the
 * first run creates the release, later runs add their files to it. Publishing needs a clean,
 * pushed checkout and the GitHub CLI (`gh`) signed in.
 */
const args = process.argv.slice(2);
const publish = args.includes("--publish");
const given = args.find((a) => !a.startsWith("--"));

const sh = (cmd: string, ...a: string[]) => execFileSync(cmd, a, { encoding: "utf8" }).trim();
const step = (cmd: string, ...a: string[]) => {
  console.log(`\n> ${cmd} ${a.join(" ")}`);
  // npm and npx are .cmd shims on Windows, which only cmd.exe can run; their arguments here have no spaces.
  const shim = process.platform === "win32" && (cmd === "npm" || cmd === "npx");
  const r = shim
    ? spawnSync(process.env.ComSpec ?? "cmd.exe", ["/d", "/s", "/c", `${cmd} ${a.join(" ")}`], { stdio: "inherit", windowsVerbatimArguments: true })
    : spawnSync(cmd, a, { stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

function latestTag(): string | null {
  try {
    sh("git", "fetch", "--tags", "--quiet");
  } catch {
    // No remote yet, or offline: use the tags this checkout has.
  }
  let list = "";
  try {
    list = sh("git", "tag", "--list", "v*", "--sort=-v:refname");
  } catch {
    return null; // not a git checkout
  }
  const tags = list.split("\n").filter((t) => isPlainVersion(t.slice(1)));
  return tags[0] ?? null;
}

const tag = given ? null : latestTag();
const version = given ?? (tag ? nextVersion(tag.slice(1), "patch") : FIRST_VERSION);
if (!isPlainVersion(version)) throw new Error(`Not a plain X.Y.Z version: ${version}`);

if (publish) {
  if (sh("git", "status", "--porcelain")) throw new Error("Commit or stash your changes first: a release is built from a clean checkout.");
  const head = sh("git", "rev-parse", "HEAD");
  const remote = sh("git", "ls-remote", "origin", "HEAD").split(/\s/)[0];
  const tagged = spawnSync("git", ["rev-parse", "-q", "--verify", `refs/tags/v${version}^{commit}`], { encoding: "utf8" }).stdout.trim();
  if (tagged && tagged !== head) throw new Error(`v${version} already points at another commit (${tagged.slice(0, 7)}).`);
  if (!tagged && head !== remote) throw new Error("Push your commits first: the release is tagged on the pushed main.");
}

console.log(`Building ${version} for ${process.platform}${publish ? ", then publishing it" : ""}.`);
step("npm", "run", "typecheck");
step("npm", "test");
step("npx", "electron-vite", "build");
const builderArgs = ["electron-builder", "--publish", "never", `-c.extraMetadata.version=${version}`];
// Unsigned macOS builds are ad-hoc signed so Apple Silicon will open them (docs/RELEASING.md).
if (process.platform === "darwin" && !process.env.CSC_LINK) builderArgs.push("-c.mac.identity=-", "-c.mac.hardenedRuntime=false");
step("npx", ...builderArgs);

const out = path.join(import.meta.dirname, "..", "release");
const files = fs
  .readdirSync(out)
  .filter((f) => f.includes(version) || /^latest.*\.yml$/.test(f))
  .filter((f) => /\.(exe|dmg|zip|AppImage|blockmap|yml)$/.test(f))
  .map((f) => path.join(out, f));
console.log(`\nBuilt:\n${files.map((f) => `  ${path.relative(process.cwd(), f)}`).join("\n")}`);

if (publish) {
  const exists = spawnSync("gh", ["release", "view", `v${version}`], { stdio: "ignore" }).status === 0;
  if (!exists) step("gh", "release", "create", `v${version}`, "--target", sh("git", "rev-parse", "HEAD"), "--title", `@@APP_NAME@@ ${version}`, "--generate-notes");
  step("gh", "release", "upload", `v${version}`, ...files, "--clobber");
  console.log(`\nPublished to v${version}. Run this on the other operating systems to add their installers.`);
}
