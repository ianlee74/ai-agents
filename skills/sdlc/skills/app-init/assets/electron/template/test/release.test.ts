import { describe, expect, it } from "vitest";
import { candidateVersion, collectChanges, plannedVersion, releaseAssetsProblem, releaseLevel } from "../src/shared/release.js";

describe("release planning", () => {
  it("reads the level from labels first, then the title", () => {
    expect(releaseLevel({ title: "feat: x", labels: ["release:none"] })).toBe("none");
    expect(releaseLevel({ title: "feat: add export" })).toBe("minor");
    expect(releaseLevel({ title: "feat!: drop v1 files" })).toBe("major");
    expect(releaseLevel({ title: "fix stuff", body: "BREAKING CHANGE: yes" })).toBe("major");
    expect(releaseLevel({ title: "docs: guide" })).toBe("none");
    expect(releaseLevel({ title: "Fix the crash" })).toBe("patch");
    expect(releaseLevel({ title: "Tidy [skip ci]" })).toBe("none");
    expect(() => releaseLevel({ title: "x", labels: ["release:minor", "release:major"] })).toThrow();
  });

  it("plans the highest bump since the last release", () => {
    expect(plannedVersion("v1.2.3", [{ title: "fix: a" }, { title: "feat: b" }])).toBe("1.3.0");
    expect(plannedVersion("v1.2.3", [{ title: "docs: a" }])).toBe("");
  });

  it("never plans a first release on its own", () => {
    expect(plannedVersion(null, [{ title: "feat: everything" }])).toBe("");
    expect(plannedVersion(null, [], true)).toBe("0.1.0");
  });

  it("collects each merged PR once", () => {
    const pr = { number: 7, title: "feat: x", body: null, merged_at: "2026-01-01", base: { ref: "main" }, labels: [] };
    const changes = collectChanges(
      [
        { sha: "a", message: "Merge pull request #7" },
        { sha: "b", message: "feat: x part 2" },
        { sha: "c", message: "fix: direct push\n\nbody" },
      ],
      (c) => (c.sha === "c" ? [] : [pr]),
    );
    expect(changes).toEqual([
      { title: "feat: x", body: "", labels: [] },
      { title: "fix: direct push", body: "\nbody" },
    ]);
  });

  it("finds the candidate only when all three platforms built it", () => {
    const all = ["windows", "macos", "linux"].map((os) => ({ name: `installers-${os}-1.4.0` }));
    expect(candidateVersion("s", "s", all)).toBe("1.4.0");
    expect(candidateVersion("s", "newer", all)).toBe("");
    expect(() => candidateVersion("s", "s", all.slice(1))).toThrow(/windows/);
  });

  it("checks every platform's update feed is in the release", () => {
    const files = ["A-Setup-1.0.0.exe", "A-1.0.0-arm64.dmg", "A-1.0.0-arm64.zip", "A-1.0.0-x86_64.AppImage", "latest.yml", "latest-mac.yml", "latest-linux.yml"];
    expect(releaseAssetsProblem(files)).toBeNull();
    expect(releaseAssetsProblem(files.filter((f) => f !== "latest-mac.yml"))).toMatch(/latest-mac/);
  });
});
