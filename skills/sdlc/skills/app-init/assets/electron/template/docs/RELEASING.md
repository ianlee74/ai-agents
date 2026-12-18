# Releasing

How @@APP_NAME@@ is built, versioned and released, and how installed copies update.

## Versions

The version lives in GitHub Release tags (`vX.Y.Z`), never in a commit. `package.json` stays at
`0.0.0`; each build is stamped with its version (`-c.extraMetadata.version=X.Y.Z`), so nothing has
to be pushed to main to release and branch protection never gets in the way.

@@if public@@
## Automatic releases

1. **CI** (`.github/workflows/ci.yml`) typechecks, tests and builds every pull request and push to
   main. Its `ci` check is required to merge.
2. **Release now** (`release-now.yml`) runs on every push to main. It works out the next version
   from what was merged since the latest release (`scripts/release-plan.ts`):
   - a `release:none|patch|minor|major` label on the pull request decides;
   - otherwise its title: `feat:` minor, `feat!:` or `BREAKING CHANGE:` major,
     `docs:`/`chore:`/`test:`/`ci:`/`build:` none, anything else patch;
   - a pushed commit with `[skip ci]` or `[skip release]` in its title never releases.

   If there's something to release it waits 30 quiet minutes (a newer push restarts the wait, so
   merges are batched), checks again, and builds the installers on Windows, macOS and Linux
   (`build.yml`).
3. **Publish** (`publish.yml`) runs when Release now succeeds. If main hasn't moved, it creates the
   `vX.Y.Z` release on the commit that was built, with every installer, the update feeds
   (`latest.yml`, `latest-mac.yml`, `latest-linux.yml`) and notes generated from the merged pull
   requests.

**The first release:** with no release yet, pushes never publish on their own. Run **Release now**
by hand (Actions → Release now → Run workflow) to publish `0.1.0`. Running it by hand later skips
the 30-minute wait.

**A build that never started:** GitHub sometimes has no macOS runner free, and the job is
cancelled with "The job was not acquired by Runner". Publish then releases nothing, so there's
never a release with missing installers. Re-run it: Actions → the Release now run → **Re-run
failed jobs** (or `gh run rerun <run id> --failed`). Publish runs again when it succeeds.

## How installed copies update

`src/main/updater.ts` checks the latest release 5 seconds after start and every hour.

| Platform | Package | Updates |
| --- | --- | --- |
| Windows | NSIS installer | Downloads in the background, then installs silently on quit, or at once with **Restart and update**, which reopens the app |
| Linux | AppImage | Same as Windows |
| macOS | dmg / zip | Shows the new version with a **Download update** link (unsigned apps can't replace themselves) |

## Code signing

Builds are unsigned until these repository secrets exist; the workflows pick them up on their
own (Settings → Secrets and variables → Actions):

| Secret | For |
| --- | --- |
| `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD` | A Windows code-signing certificate (.pfx, base64) and its password |
| `MAC_CSC_LINK`, `MAC_CSC_KEY_PASSWORD` | An Apple Developer ID Application certificate (.p12, base64) and its password |
| `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` | Notarizing the macOS app |

Once macOS builds are signed and notarized, set `MAC_SELF_UPDATE` to `true` in
`src/main/updater.ts` so Macs update themselves too, and change the release notes in
`publish.yml`. Azure Trusted Signing is a cheaper option on Windows; it needs `azureSignOptions`
in `electron-builder.yml` instead of a .pfx.
@@endif@@
@@if private@@
## No automatic releases

This repo is private, so installed copies can't read its releases without a token, and building
a token into the app would leak it. So there's no release pipeline and no self-updating:
`APP.autoUpdate` is `false` (`src/shared/app.ts`). CI (`.github/workflows/ci.yml`) still
typechecks, tests and builds every pull request and push to main.

If the repo is ever made public, run app-init's release setup again or copy the `release-now`,
`build` and `publish` workflows from a public app, and set `APP.autoUpdate` to `true`.
@@endif@@

## Releasing by hand

`npm run release` (`scripts/release.ts`) builds a release on your own computer:

```bash
npm run release                    # next patch version, build only, into release/
npm run release -- 1.4.0           # a given version
npm run release -- --publish       # build, then upload to the GitHub Release vX.Y.Z
```

- It runs the typecheck and tests first.
- electron-builder builds only for the OS it runs on. For a full release, run it with `--publish`
  on Windows, macOS and Linux in turn: the first run creates the release, the others add to it.
- Publishing needs a clean checkout whose commit is pushed, and the GitHub CLI signed in.
- Without `--publish` nothing leaves your computer.

## Trying a build

- `npm run dist` builds this OS's installers into `release/` without a version stamp.
- Actions → Build installers → Run workflow builds all three platforms for a version you give, as
  downloadable artifacts, without releasing.
