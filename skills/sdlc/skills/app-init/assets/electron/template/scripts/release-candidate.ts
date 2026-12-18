import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { candidateVersion, releaseAssetsProblem } from "../src/shared/release.js";

/**
 * Publish (.github/workflows/publish.yml).
 * No argument: the version the finished Release now run (RUN_ID, built from SOURCE_SHA) built,
 * written as `version=` to $GITHUB_OUTPUT; "" when it built none or main has moved on.
 * `assets <dir>`: fails unless <dir> holds every platform's installer and update feed.
 */
if (process.argv[2] === "assets") {
  const dir = process.argv[3] ?? "packages";
  const problem = releaseAssetsProblem(fs.readdirSync(dir));
  if (problem) {
    console.error(problem);
    process.exit(1);
  }
  console.log("Installer files OK");
} else {
  const { GITHUB_REPOSITORY, RUN_ID, SOURCE_SHA, GITHUB_OUTPUT } = process.env;
  const api = <T>(route: string): T => JSON.parse(execFileSync("gh", ["api", `repos/${GITHUB_REPOSITORY}/${route}`], { encoding: "utf8" })) as T;
  const version = candidateVersion(
    SOURCE_SHA ?? "",
    api<{ sha: string }>("commits/main").sha,
    api<{ artifacts: { name: string; expired: boolean }[] }>(`actions/runs/${RUN_ID}/artifacts?per_page=100`).artifacts,
  );
  console.log(version ? `Releasing ${version}` : "No release needed, or a newer main revision superseded this one");
  if (GITHUB_OUTPUT) fs.appendFileSync(GITHUB_OUTPUT, `version=${version}\n`);
}
