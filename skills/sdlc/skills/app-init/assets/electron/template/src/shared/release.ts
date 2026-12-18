/**
 * Version planning for releases (docs/RELEASING.md). Used by scripts/release-plan.ts in CI and by
 * scripts/release.ts locally. The version lives in the GitHub Release tags (vX.Y.Z), never in a
 * commit: package.json stays at 0.0.0 and each build is stamped with its version.
 */
const PART = "(0|[1-9]\\d*)";
const PLAIN_VERSION = new RegExp(`^${PART}\\.${PART}\\.${PART}$`);

export const FIRST_VERSION = "0.1.0";

export function isPlainVersion(v: string): boolean {
  return PLAIN_VERSION.test(v);
}

function parts(v: string): [number, number, number] {
  const m = PLAIN_VERSION.exec(v);
  if (!m) throw new Error(`Not a plain X.Y.Z version: ${v}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

export function compareVersions(a: string, b: string): -1 | 0 | 1 {
  const x = parts(a);
  const y = parts(b);
  for (let i = 0; i < 3; i++) {
    if (x[i]! < y[i]!) return -1;
    if (x[i]! > y[i]!) return 1;
  }
  return 0;
}

export function nextVersion(v: string, part: "patch" | "minor" | "major"): string {
  const [major, minor, patch] = parts(v);
  if (part === "major") return `${major + 1}.0.0`;
  if (part === "minor") return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

export const RELEASE_LEVELS = ["none", "patch", "minor", "major"] as const;
export type ReleaseLevel = (typeof RELEASE_LEVELS)[number];

/** One change merged to main since the last release: a pull request, or a commit pushed without one. */
export interface ReleaseChange {
  title: string;
  body?: string;
  labels?: string[];
}

/**
 * How much a change raises the version. A `release:none|patch|minor|major` label decides; without
 * one, a conventional-commit title does (`feat:` minor, `!` or `BREAKING CHANGE:` major,
 * `docs:`/`chore:`/`test:`/`ci:`/`build:` none); anything else is a patch.
 */
export function releaseLevel({ title, body = "", labels = [] }: ReleaseChange): ReleaseLevel {
  const overrides = RELEASE_LEVELS.filter((l) => labels.includes(`release:${l}`));
  if (overrides.length > 1) throw new Error(`Conflicting release labels on "${title}"`);
  if (overrides.length) return overrides[0]!;
  // A commit message ending in [skip ci] or [skip release] never releases on its own.
  if (/\[skip (ci|release)\]/i.test(title)) return "none";
  const m = /^([a-z]+)(?:\([^)]+\))?(!)?:\s/i.exec(title);
  if (m?.[2] || /^BREAKING[ -]CHANGE:/m.test(body)) return "major";
  switch (m?.[1]!.toLowerCase()) {
    case "feat":
      return "minor";
    case "docs":
    case "chore":
    case "test":
    case "ci":
    case "build":
      return "none";
    default:
      return "patch";
  }
}

/**
 * The version to release after `tag` (`vX.Y.Z`, the latest release) for these changes, or "" for
 * none. With no release yet (`tag` null) the first version is planned only when `first` is set,
 * so the first push of a new app never publishes it on its own.
 */
export function plannedVersion(tag: string | null, changes: ReleaseChange[], first = false): string {
  if (tag === null) return first ? FIRST_VERSION : "";
  const m = /^v(.+)$/.exec(tag);
  if (!m || !isPlainVersion(m[1]!)) throw new Error(`Expected a published vX.Y.Z release, got "${tag}"`);
  const bump = changes.reduce((highest, c) => Math.max(highest, RELEASE_LEVELS.indexOf(releaseLevel(c))), 0);
  return bump === 0 ? "" : nextVersion(m[1]!, RELEASE_LEVELS[bump] as "patch" | "minor" | "major");
}

export interface PullRequestRef {
  number: number;
  title: string;
  body: string | null;
  merged_at: string | null;
  base: { ref: string };
  labels: { name: string }[];
}

/** The changes in these commits: each merged pull request into main once, else the commit itself. */
export function collectChanges(
  commits: { sha: string; message: string }[],
  pullsFor: (commit: { sha: string; message: string }) => PullRequestRef[],
): ReleaseChange[] {
  const changes = new Map<string | number, ReleaseChange>();
  for (const commit of commits) {
    const pr = pullsFor(commit).find((p) => p.merged_at && p.base.ref === "main");
    if (pr) {
      changes.set(pr.number, { title: pr.title, body: pr.body ?? "", labels: pr.labels.map((l) => l.name) });
    } else {
      const [title = "", ...body] = commit.message.split("\n");
      changes.set(commit.sha, { title, body: body.join("\n") });
    }
  }
  return [...changes.values()];
}

/** The build artifacts a Release now run uploads: one per OS, `installers-<os>-<version>`. */
export const ARTIFACT_PREFIX = "installers-";
export const RELEASE_OSES = ["windows", "macos", "linux"] as const;

/**
 * The version a finished Release now run built, or "" when it built none or main has moved on
 * since (a newer run will release that). Throws if the run's artifacts don't add up.
 */
export function candidateVersion(source: string, head: string, artifacts: { name: string; expired?: boolean }[]): string {
  if (source !== head) return "";
  const builds = artifacts.filter((a) => !a.expired && a.name.startsWith(ARTIFACT_PREFIX));
  if (!builds.length) return "";
  const versions = new Set<string>();
  const oses = new Set<string>();
  for (const b of builds) {
    const m = /^installers-([a-z]+)-(.+)$/.exec(b.name);
    if (!m || !isPlainVersion(m[2]!)) throw new Error(`Unexpected artifact name: ${b.name}`);
    oses.add(m[1]!);
    versions.add(m[2]!);
  }
  if (versions.size !== 1) throw new Error(`Artifacts are for more than one version: ${[...versions].join(", ")}`);
  const missing = RELEASE_OSES.filter((o) => !oses.has(o));
  if (missing.length) throw new Error(`Missing installers for: ${missing.join(", ")}`);
  return [...versions][0]!;
}

/** Files a release must have so every platform's updater finds its feed. */
export function releaseAssetsProblem(files: string[]): string | null {
  for (const feed of ["latest.yml", "latest-mac.yml", "latest-linux.yml"]) if (!files.includes(feed)) return `Missing ${feed}`;
  if (!files.some((f) => f.endsWith(".exe"))) return "Missing the Windows installer";
  if (!files.some((f) => f.endsWith(".dmg"))) return "Missing the macOS disk image";
  if (!files.some((f) => f.endsWith(".zip"))) return "Missing the macOS zip (its update feed needs it)";
  if (!files.some((f) => f.endsWith(".AppImage"))) return "Missing the Linux AppImage";
  return null;
}
