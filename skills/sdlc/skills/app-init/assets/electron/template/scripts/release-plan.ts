import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { collectChanges, plannedVersion, type PullRequestRef } from "../src/shared/release.js";

/**
 * Release now (.github/workflows/release-now.yml): the version the changes merged to main since the
 * latest GitHub Release add up to, written as `version=` to $GITHUB_OUTPUT ("" for no release).
 * With no release yet it plans 0.1.0 only when FIRST_RELEASE=1 (a manual run), so a new app's
 * first pushes never publish it on their own. Needs GH_TOKEN, GITHUB_REPOSITORY and a full clone.
 */
const run = (bin: string, ...args: string[]) => execFileSync(bin, args, { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }).trim();
const api = <T>(route: string): T => JSON.parse(run("gh", "api", `repos/${process.env.GITHUB_REPOSITORY}/${route}`)) as T;

let tag: string | null = null;
try {
  tag = api<{ tag_name: string }>("releases/latest").tag_name;
} catch (e) {
  // 404 means nothing has been released yet; anything else (auth, network) must fail the run.
  if (!/HTTP 404|Not Found/i.test(String((e as { stderr?: unknown }).stderr ?? e))) throw e;
  // A repo that doesn't exist (or that this token can't see) also answers 404; that must fail too.
  run("gh", "api", `repos/${process.env.GITHUB_REPOSITORY}`, "--jq", ".full_name");
}

let version: string;
if (tag === null) {
  version = plannedVersion(null, [], process.env.FIRST_RELEASE === "1");
  console.log(`No release yet. ${version ? `First release: ${version}.` : "Run Release now by hand to publish the first one."}`);
} else {
  // Throws (and fails the run) if the latest release isn't on main's history.
  run("git", "merge-base", "--is-ancestor", tag, "HEAD");
  const history = run("git", "rev-list", "--first-parent", `${tag}..HEAD`);
  const commits = history ? history.split("\n").map((sha) => ({ sha, message: run("git", "show", "-s", "--format=%B", sha) })) : [];
  const changes = collectChanges(commits, (c) => api<PullRequestRef[]>(`commits/${c.sha}/pulls`));
  version = plannedVersion(tag, changes);
  console.log(`Published: ${tag}. Changes: ${changes.length}. Next: ${version || "no release"}.`);
}
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `version=${version}\n`);
