# Architecture

A one-page map of how @@APP_NAME@@ is built. Keep it to one page: details go in
[SPEC.md](SPEC.md), reasons in [decisions](decisions/README.md).

## Processes

```text
┌──────────────── main (Node) ────────────────┐      ┌─────── renderer (Chromium) ───────┐
│ src/main/index.ts   window, app lifecycle    │      │ src/renderer/App.tsx  pages, nav   │
│ src/main/ipc.ts     command handlers  ◄──────┼─IPC──┼─► window.app.call(cmd, args)       │
│ src/main/ai/        AI providers + service   │      │ src/renderer/api.ts   typed bridge │
│ src/main/secrets.ts OS-encrypted key storage │      │ styles/tokens.css     design tokens│
│ src/main/updater.ts GitHub Releases updates  │      └────────────────────────────────────┘
└──────────────────────────────────────────────┘           ▲ src/preload/index.ts (bridge)
                    src/shared/  types and constants both sides import
```

- **Main** owns everything with power: files, network, secrets, AI calls and updates.
- **Preload** exposes one object, `window.app`, with `call(cmd, args)` and `on(topic, fn)`.
- **Renderer** is React UI only. It runs sandboxed with context isolation, no Node, and a strict
  CSP (`src/renderer/index.html`).

## The IPC contract

`src/shared/ipc.ts` lists every command (`Commands`) and every event the main process pushes
(`Topics`), with their types. `src/main/ipc.ts` implements them against that type, so a command
with no handler doesn't compile. To add a feature that needs main: add the command, handle it,
call it from the renderer.

## Data and storage

Everything lives in Electron's `userData` folder:

| File | Holds |
| --- | --- |
| `prefs.json` | Other preferences, such as the theme (`src/main/prefs.ts`) |
| `ai.json` | AI settings; API keys encrypted with the OS key store ([AI.md](AI.md)) |

Add a row for every file the app writes.

## AI

`src/main/ai/` has one file per provider and `service.ts`, whose `AiService.chat` is the only way
the app talks to a model. See [AI.md](AI.md).

## Updates and releases

`src/main/updater.ts` checks GitHub Releases. See [RELEASING.md](RELEASING.md).

## Folder layout

| Folder | What's there |
| --- | --- |
| `src/main` | Main process |
| `src/preload` | The bridge |
| `src/renderer` | UI: `pages/`, `components/`, `styles/` |
| `src/shared` | Types and constants for both sides (no Node or Electron imports) |
| `test` | vitest tests, including the doc checks |
| `e2e` | Playwright smoke test against the built app |
| `scripts` | Release and icon scripts |
| `build` | Icon and other installer resources |
| `docs` | These docs |
