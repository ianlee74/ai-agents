# 0001: App foundation

Status: accepted (@@DATE@@)

## Context

@@APP_NAME@@ was started from the standard Electron foundation (the app-init skill) so it shares a
build, release and documentation setup with the other apps, while keeping its own look.

## Decision

- **Stack:** Electron, TypeScript, React, electron-vite, vitest, Playwright smoke tests.
- **Platforms:** Windows (NSIS), macOS (dmg + zip), Linux (AppImage), unsigned to start.
- **Repo:** @@VISIBILITY_LABEL@@.
@@if public@@
- **Releases:** every merge to main can release; the version comes from release tags and pull
  request titles or labels, never from a commit. Windows and Linux update themselves; macOS
  links to the download until it's signed.
- **Website:** a plain HTML page in `site/`, published to GitHub Pages from Actions. It starts as
  a placeholder, styled with the app's own design tokens, to be written properly later.
@@endif@@
@@if private@@
- **Releases:** by hand with `npm run release`, no self-updating, because a private repo's
  releases can't be read by installed apps without leaking a token.
@@endif@@
- **AI:** a provider layer in the main process with @@PROVIDER_NAMES@@; default `@@DEFAULT_PROVIDER@@`.
  Keys are encrypted with the OS key store.
- **Agents:** `AGENTS.md` is the only agent rules file; no `CLAUDE.md`.

## Consequences

- electron-vite fixes the layout to `src/main`, `src/preload` and `src/renderer`.
- Unsigned builds warn on first install (SmartScreen, Gatekeeper) until signing is set up
  ([RELEASING.md](../RELEASING.md)).
