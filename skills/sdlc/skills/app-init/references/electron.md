# The Electron template

`assets/electron/template/` is a complete app with `@@TOKEN@@` placeholders and `@@if flag@@`
blocks, filled in by `scripts/scaffold.mjs`. This page says what's in it and why, for working on
the template and for answering questions about a scaffolded app.

## Stack

electron-vite 6, Electron 45, React 19, TypeScript 7, vitest 5, Playwright (`playwright-core`) for
the smoke test, and electron-builder 26 for installers. These were current when the template
was last updated. They're a floor, not a target: every new app is brought to the latest versions
at scaffold time (SKILL.md, step 4 of Scaffold and check), and Dependabot keeps it current after. electron-vite's layout is fixed: `src/main`, `src/preload` and `src/renderer`, plus
`src/shared` for code both sides use.

- Two tsconfigs: `tsconfig.node.json` for main, preload, shared, tests and scripts;
  `tsconfig.web.json` for the renderer and shared. `npm run typecheck` runs both. vitest doesn't
  check types, so CI runs both.
- Electron downloads its binary the first time it runs, not at install time.

## Themes

Every app has Settings > Appearance > Theme with **System default**, **Light** and **Dark**. The
choice is stored in `prefs.json` (`src/main/prefs.ts`) and applied as Electron's
`nativeTheme.themeSource`, before the window opens and again on each change. That drives
`prefers-color-scheme` in the renderer, so `tokens.css` is just a light palette plus a dark
`@media` block, with no theme logic in React, and native menus, dialogs and scroll bars follow
too. `ui.theme` in the answers only sets the starting choice. The smoke test switches to each
theme, checks the window really changed, and saves `settings-light.png` and `settings-dark.png`.

## Security defaults

The window runs with `contextIsolation`, `sandbox`, no `nodeIntegration`, a strict CSP
(`src/renderer/index.html`), in-app navigation blocked, and only `https:` links opened
externally. The preload exposes one typed bridge (`window.app`), and the IPC contract lives in
`src/shared/ipc.ts`. A command with no handler doesn't compile.

## AI layer

`src/main/ai/` is adapted from Dr Skilz's provider layer and split into one file per provider:

- `anthropic.ts` uses `@anthropic-ai/sdk`.
- `openai.ts` and `ollama.ts` use `fetch`.
- `subscriptions.ts` runs Claude Code (`claude -p`) and Codex (`codex exec`) with API keys taken
  out of the environment.

`service.ts` (`AiService`) holds the settings in `userData/ai.json`, encrypts keys with
`safeStorage`, and has the single `chat()` the app uses. On Linux, `src/main/secrets.ts` refuses
to save keys when Electron would fall back to its `basic_text` backend. The scaffold leaves out
the files of providers that weren't chosen.

## Releases and updates

Night Shift's release flow, changed in two ways: it builds for three platforms, and it never
commits to main.

- `release-now.yml` plans a version from the PRs merged since the latest release
  (`scripts/release-plan.ts`, `src/shared/release.ts`), waits 30 quiet minutes, then calls
  `build.yml`.
- `build.yml` builds on windows-latest, macos-latest and ubuntu-latest, stamping the version with
  `-c.extraMetadata.version`, and uploads `installers-<os>-<version>` artifacts.
- `publish.yml` checks that main hasn't moved, then creates the release on the built commit with
  every file and update feed.
- `package.json` stays at `0.0.0`. With nothing pushed to main, branch protection needs no bypass.
- With no release yet, nothing is planned unless the run was started by hand (`FIRST_RELEASE=1`),
  so scaffolding never publishes an empty app.
- Updates by platform:
  - Windows (NSIS) and Linux (AppImage) update themselves unsigned.
  - macOS: Squirrel.Mac won't install an unsigned update, so the updater shows a download link
    (`MAC_SELF_UPDATE` in `src/main/updater.ts`).
  - The macOS build is ad-hoc signed (`-c.mac.identity=-`) so Apple Silicon will open it, with
    hardened runtime off (`-c.mac.hardenedRuntime=false`): hardened runtime is for notarized
    builds, and with an ad-hoc signature electron-builder warns it can stop the app launching.
  - **Restart and update** calls `quitAndInstall(true, true)`: silent, then reopen. With no
    arguments the Windows installer, which offers a choice of install folder, shows its whole
    setup wizard instead of updating.
- Proven end to end on a throwaway public repo (December 2026): setup, CI, Pages, the first
  release by hand, an automatic release after a merged PR, and an installed Windows copy updating
  itself. Not yet seen running: the macOS and Linux apps themselves, and updates on Linux.
- Private apps leave out the three release workflows, and `APP.autoUpdate` is `false`. Their
  releases can't be read without a token, and building one into the app would leak it.
- `scripts/release.ts` (`npm run release`) builds on the current OS, and with `--publish` creates
  or adds to the GitHub Release. It works for public and private apps alike.

## Website (public apps)

`site/index.html` and `site/style.css`: one plain page, no build step, published to GitHub Pages
by `pages.yml` whenever `site/`, `tokens.css` or `build/icon.png` changes on main. The workflow
copies the app's `tokens.css` and icon next to the page, so the site always matches the app's
look without a second copy of the colors. It ships as a placeholder: name, description, Download
and GitHub buttons, install notes, and `<!-- site: … -->` comments marking the screenshot and
features still to write. The skill doesn't fill those in; the site is designed later, once the
app has something to show. `github-setup.mjs` turns Pages on (publishing from Actions), sets the
repo's homepage to the site, and re-runs the first Pages run, which failed because Pages didn't
exist yet when the repo was pushed. Private apps get no site: Pages on a private repo needs a
paid plan, and the site would be public anyway.

## Docs and checks

- `test/doc-links.test.ts` checks links and anchors between all markdown files, and that the
  standard docs exist.
- `test/user-guide.test.ts` checks the user guide names every page, Settings section and named
  control in `src/shared/ui.ts`, and every provider name. The UI takes its labels from `ui.ts`,
  so the guide and the screen can't drift apart.
- `test/agents-file.test.ts` fails if a `CLAUDE.md` appears. Claude Code reads `AGENTS.md` only
  when there's no `CLAUDE.md`, from v2.1.277. Running `/init` would create one.

## Working on the template

- Template files are stored as they'll be written. `gitignore` and `gitattributes` have no
  leading dot, so they don't act on this repo; the scaffold renames them.
- Files that exist only for some answers are listed in `FILE_CONDITIONS` in `scripts/scaffold.mjs`.
  Line-level differences use `@@if flag@@` … `@@endif@@` blocks.
  - The flags are `public`, `private`, `openSource`, `assistant`, and `provider_anthropic`,
    `provider_openai`, `provider_ollama`, `provider_claudeCode`, `provider_codex`. There are no
    theme flags: every app ships both palettes and a theme setting.
  - A condition can be negated (`!assistant`) or combined with `|`.
- Before calling a template change done, scaffold at least two contrasting apps into a scratch
  folder, then run `npm install`, `npm run typecheck`, `npm test` and `npm run e2e` in each:
  - public, open source, every provider, Assistant on, starting on System default;
  - private, one provider, no Assistant, starting on Dark.
- The GitHub workflows can't run locally. After changing them, check them on a throwaway public
  repo if the user agrees.
