#!/usr/bin/env node
// Sets up an app's GitHub repo after it has been created and pushed:
//   node github-setup.mjs --repo owner/name [--dry-run]
// Creates or updates the SDLC and release labels, sets repo options, turns on security features,
// and protects main (requiring the `ci` check). Each step reports ok, skipped (with why) or failed,
// and later steps still run. Safe to run again. Needs the GitHub CLI (`gh`) signed in with admin
// rights on the repo.
import { execFileSync } from "node:child_process";

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}
const repo = arg("repo");
const dryRun = process.argv.includes("--dry-run");
if (!repo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) {
  console.error("usage: node github-setup.mjs --repo owner/name [--dry-run]");
  process.exit(1);
}

// The labels the SDLC pipelines and the release workflow use. Names must match exactly.
export const LABELS = [
  ["needs-triage", "fbca04", "Waiting for triage; the SDLC pipelines start here"],
  ["stage:intent-ready", "c2e0c6", "SDLC stage: intent written, spec next"],
  ["stage:spec-ready", "7bd389", "SDLC stage: spec written, build next"],
  ["stage:built", "0e8a16", "SDLC stage: PR built, being made mergeable"],
  ["sdlc", "5319e7", "PR opened by the SDLC pipelines"],
  ["sdlc:running", "fbca04", "SDLC: a pipeline is working this issue (lock)"],
  ["sdlc:needs-you", "d93f0b", "SDLC: stopped; fix it, then remove this label to resume"],
  ["sdlc:reset", "b60205", "SDLC: reset this issue (undo its work and clear stages)"],
  ["review:intent", "bfd4f2", "Hold after intent until a person removes this label"],
  ["review:spec", "bfd4f2", "Hold after spec until a person removes this label"],
  ["review:design", "bfd4f2", "Hold after spec for design review until removed"],
  ["review:code", "bfd4f2", "Hold the merge until a person removes this label"],
  ["release:none", "c5def5", "Merge doesn't trigger a release on its own"],
  ["release:patch", "bfd4f2", "Release as a patch version"],
  ["release:minor", "0e8a16", "Release as a minor version"],
  ["release:major", "b60205", "Release as a major version"],
  ["dependencies", "0366d6", "Pull requests that update a dependency file"],
];

const results = [];
function gh(args, input) {
  if (dryRun) {
    console.log(`[dry run] gh ${args.join(" ")}${input ? ` <<< ${JSON.stringify(input)}` : ""}`);
    return "";
  }
  return execFileSync("gh", args, { encoding: "utf8", input: input ? JSON.stringify(input) : undefined, stdio: ["pipe", "pipe", "pipe"] });
}
function api(method, route, body) {
  return gh(["api", "--method", method, `repos/${repo}${route}`, ...(body ? ["--input", "-"] : [])], body);
}
function step(name, fn) {
  try {
    const note = fn();
    results.push([name, "ok", note ?? ""]);
  } catch (e) {
    const msg = String(e.stderr || e.message || e).trim().split("\n")[0];
    // A plan without the feature says so ("Upgrade to GitHub Pro or make this repository public").
    // Other 403/404s (missing admin rights, a wrong name) are real failures.
    const skipped = /upgrade to github|make this repository public|not available for this repository|requires github (pro|team|enterprise)/i.test(msg);
    results.push([name, skipped ? "skipped" : "failed", msg]);
  }
}

const info = dryRun ? { private: false, default_branch: "main" } : JSON.parse(gh(["api", `repos/${repo}`]));
const isPrivate = info.private === true;
const branch = info.default_branch || "main";

step("Labels", () => {
  for (const [name, color, description] of LABELS)
    gh(["label", "create", name, "--repo", repo, "--color", color, "--description", description, "--force"]);
  return `${LABELS.length} labels`;
});

step("Repo options", () => {
  api("PATCH", "", {
    has_issues: true,
    has_wiki: false,
    allow_merge_commit: true,
    allow_squash_merge: true,
    allow_rebase_merge: false,
    allow_auto_merge: true,
    delete_branch_on_merge: true,
  });
  return "auto-merge on, branches deleted after merge";
});

step("Workflow token: read-only by default", () => {
  // Each workflow asks for the write access it needs (publish.yml: contents: write).
  api("PUT", "/actions/permissions/workflow", { default_workflow_permissions: "read", can_approve_pull_request_reviews: false });
});

step("Dependabot alerts and security updates", () => {
  api("PUT", "/vulnerability-alerts");
  api("PUT", "/automated-security-fixes");
});

if (!isPrivate)
  step("Private vulnerability reporting", () => {
    api("PUT", "/private-vulnerability-reporting");
  });

if (!isPrivate)
  step("GitHub Pages (site/, published by Actions)", () => {
    const [owner, name] = repo.split("/");
    const url = `https://${owner.toLowerCase()}.github.io/${name}/`;
    if (dryRun) {
      api("POST", "/pages", { build_type: "workflow" });
    } else {
      // Create the Pages site; if one already exists, switch it to publishing from Actions.
      try {
        api("POST", "/pages", { build_type: "workflow" });
      } catch (e) {
        if (!/409|already exists/i.test(String(e.stderr || e.message))) throw e;
        api("PUT", "/pages", { build_type: "workflow" });
      }
    }
    api("PATCH", "", { homepage: url });
    // The push that created the repo ran pages.yml before Pages existed, so that run failed.
    // Re-run it (or start one) now that Pages is on.
    const runs = dryRun ? [] : JSON.parse(gh(["run", "list", "--repo", repo, "--workflow", "pages.yml", "--limit", "1", "--json", "databaseId,conclusion,status"]) || "[]");
    const run = runs[0];
    if (!run) gh(["workflow", "run", "pages.yml", "--repo", repo]);
    else if (run.conclusion !== "success") {
      if (run.status !== "completed") {
        try {
          gh(["run", "watch", String(run.databaseId), "--repo", repo, "--exit-status"]);
        } catch {
          // It failed as expected; re-run it below.
        }
      }
      const done = JSON.parse(gh(["run", "view", String(run.databaseId), "--repo", repo, "--json", "conclusion"]));
      if (done.conclusion !== "success") gh(["run", "rerun", String(run.databaseId), "--repo", repo]);
    }
    return url;
  });

step(`Protect ${branch} (require the ci check)`, () => {
  // Admins aren't held to it, so the owner can still push straight to main when they choose to.
  api("PUT", `/branches/${branch}/protection`, {
    required_status_checks: { strict: false, contexts: ["ci"] },
    enforce_admins: false,
    required_pull_request_reviews: null,
    restrictions: null,
    allow_force_pushes: false,
    allow_deletions: false,
  });
});

const width = Math.max(...results.map((r) => r[0].length));
for (const [name, status, note] of results) console.log(`${name.padEnd(width)}  ${status}${note ? `  ${note}` : ""}`);
if (results.some((r) => r[1] === "failed")) process.exit(1);
