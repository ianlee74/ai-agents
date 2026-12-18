# @@APP_NAME@@: rules for AI agents

@@APP_DESCRIPTION@@ It's an Electron desktop app (TypeScript, React, electron-vite) for Windows,
macOS and Linux. AI agents do the development work here, so these rules are the contract: read
this file before changing anything, and keep it true.

This is the only agent rules file. Don't create a `CLAUDE.md` (and don't run `/init`, which makes
one): Claude Code reads `AGENTS.md` only when there's no `CLAUDE.md`, so one would hide every rule
here. A test fails if one appears. Put new rules in this file.

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Run the app with hot reload |
| `npm run typecheck` | Typecheck main/preload (`tsconfig.node.json`) and the renderer (`tsconfig.web.json`) |
| `npm test` | Unit tests, plus the doc checks and the agent-rules check |
| `npm run e2e` | Build, launch the real app, click through every page, save screenshots to `e2e/screenshots/` |
| `npm run dist` | Build installers for this computer's OS into `release/` (never publishes) |
| `npm run release` | Build a release by hand ([docs/RELEASING.md](docs/RELEASING.md)) |
| `npm run icon` | Render `build/icon.svg` to `build/icon.png` |

**Before every push, run `npm run typecheck` and `npm test`, and fix what fails.** vitest doesn't
check types, so a change can pass every test and still fail CI.

## How to work

Two ways, both fine:

- **From an issue.** The usual path: an issue is triaged, specced, built on a branch and merged
  through a pull request. The SDLC pipelines move issues along with labels:
  `needs-triage` → `stage:intent-ready` → `stage:spec-ready` → `stage:built`. `sdlc:running` is
  the lock while a pipeline works an issue, `sdlc:needs-you` means it stopped for a person, and
  `sdlc:reset` starts an issue over. `review:intent`, `review:spec`, `review:design` and
  `review:code` hold an issue at that point until a person removes the label. Don't remove a
  `review:*` or `sdlc:needs-you` label yourself unless you're asked to.
- **Directly.** When asked for a change in a session with no issue, just make it. Don't create an
  issue unless asked.

Either way: one change per branch and pull request, a short clear title, and a description that
says what changed and why.

## Keep the docs true

Every change updates the docs it affects **in the same change**. Describe what the code does now,
not plans.

| When you change… | Update |
| --- | --- |
| Anything a user can see or configure: pages, sections, buttons, labels, settings, providers | [docs/USER-GUIDE.md](docs/USER-GUIDE.md), using the exact labels the UI shows. It's shown under Help@@ASSISTANT_GUIDE_NOTE@@. |
| A page, Settings section or named control | Its label in `src/shared/ui.ts` (the UI reads labels from there, and a test checks the guide names each one) |
| Processes, IPC commands, storage, folder layout | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| How a feature behaves in detail | [docs/SPEC.md](docs/SPEC.md) |
| Colors, type, spacing, components, layout, copy voice | [docs/UI-STANDARDS.md](docs/UI-STANDARDS.md) and `src/renderer/styles/tokens.css` |
| AI providers, models, prompts, key handling | [docs/AI.md](docs/AI.md) |
| CI, versioning, installers, signing | [docs/RELEASING.md](docs/RELEASING.md) |
| Install steps or what the app is | [README.md](README.md) |
@@if public@@
| What the app does, install steps, or anything else the website says | `site/index.html` (published to GitHub Pages by `.github/workflows/pages.yml`). Describe only what the current release does |
@@endif@@
| A choice someone would later ask "why?" about | A new record in [docs/decisions/](docs/decisions/README.md) |

`test/doc-links.test.ts` fails on a broken link or `#anchor` between docs.
`test/user-guide.test.ts` fails when a page, Settings section, AI provider or named control is
missing from the user guide. Fix the docs, not the tests.

## UI rules

- Follow [docs/UI-STANDARDS.md](docs/UI-STANDARDS.md). This app has its own look; match it, don't
  bring in another app's.
- Every app offers Light, Dark and System default themes (Settings > Appearance). Anything you
  add must look right in both: check `e2e/screenshots/settings-light.png` and `settings-dark.png`,
  and screenshot new screens in both themes.
- Use the design tokens in `src/renderer/styles/tokens.css` for every color, font, size, radius and
  space. No hard-coded values in components. If a token is missing, add it and record it in
  UI-STANDARDS.md.
- Take user-facing labels for pages, sections and named controls from `src/shared/ui.ts`.
- Every view handles its empty, loading and error states, works with the keyboard, and has
  visible focus.
- **Check UI changes visually by default:** run `npm run e2e` (or launch the app) and look at the
  screenshots before opening the pull request, and attach them to it. Skip this only when told
  to, for example "make the change and release it now".

## Architecture rules

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before structural changes. The short version:

- **Main** (`src/main`) owns the file system, the network, secrets, the AI layer and updates.
  **Preload** (`src/preload`) exposes one bridge. **Renderer** (`src/renderer`) is UI only, with no
  Node access.
- Every main ↔ renderer call is a command in `src/shared/ipc.ts`. Add the command there first;
  `src/main/ipc.ts` won't compile until it's handled.
- All model calls go through `AiService.chat` (`src/main/ai/service.ts`). Never call a provider SDK
  from anywhere else, and never send an API key to the renderer or write one to a log.
- Keep the window locked down: `contextIsolation`, `sandbox`, no `nodeIntegration`, the CSP in
  `src/renderer/index.html`, and only `https:` links opened externally.
- Code shared by both sides goes in `src/shared` and must not import Node or Electron.
- New behavior gets a test in `test/`.

## Releases

@@if public@@
Merging to main releases automatically: CI works out the next version from what was merged,
waits 30 quiet minutes, builds every platform and publishes a GitHub Release that installed apps
update from ([docs/RELEASING.md](docs/RELEASING.md)).

- The pull request title sets the bump: `feat:` → minor, `feat!:` or `BREAKING CHANGE:` → major,
  `docs:`/`chore:`/`test:`/`ci:`/`build:` → no release, anything else → patch. A
  `release:none|patch|minor|major` label overrides the title.
- Never edit the `version` in `package.json`: it stays `0.0.0`, and each build is stamped with its
  release version.
@@endif@@
@@if private@@
This app's repo is private, so it has no automatic releases and installed copies don't update
themselves. Releases are made by hand with `npm run release` ([docs/RELEASING.md](docs/RELEASING.md)).

- Never edit the `version` in `package.json`: it stays `0.0.0`, and each build is stamped with its
  release version.
@@endif@@

## Never

- Commit secrets, API keys or `.env` files.
- Add a `CLAUDE.md`, or run `/init`.
- Weaken the window's security settings or the CSP to make something work.
- Skip `npm run typecheck` and `npm test` before pushing.
