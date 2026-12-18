# @@APP_NAME@@

@@APP_DESCRIPTION@@

A desktop app for Windows, macOS and Linux.

## Install

@@if public@@
Download the latest installer from [Releases](https://github.com/@@OWNER@@/@@APP_SLUG@@/releases/latest):

- **Windows:** `@@ARTIFACT@@-Setup-<version>.exe`. The installer isn't code-signed yet, so
  SmartScreen may warn: press **More info**, then **Run anyway**.
- **macOS:** the `.dmg` for your Mac (`arm64` for Apple Silicon, `x64` for Intel). The app isn't
  signed yet: the first time, right-click it in Applications and choose **Open**.
- **Linux:** the `.AppImage`. Make it executable (`chmod +x`) and run it.

Installed copies update themselves on Windows and Linux. On macOS the app tells you when a new
version is out and links to the download.
@@endif@@
@@if private@@
Installers are built by hand (see [docs/RELEASING.md](docs/RELEASING.md)) and attached to this
repo's Releases. Installed copies don't update themselves: install new versions the same way.
@@endif@@

@@if public@@
Website: <https://@@OWNER_LOWER@@.github.io/@@APP_SLUG@@/> (from [`site/`](site/index.html)).

@@endif@@
## Docs

- [User guide](docs/USER-GUIDE.md): how to use the app (also under **Help** in the app)
- [Architecture](docs/ARCHITECTURE.md): how it's built
- [Spec](docs/SPEC.md): how it behaves in detail
- [UI standards](docs/UI-STANDARDS.md): the app's look and UI rules
- [AI](docs/AI.md): providers, models and keys
- [Releasing](docs/RELEASING.md): CI, versions and installers
- [Decisions](docs/decisions/README.md): why things are the way they are
- [AGENTS.md](AGENTS.md): rules for AI agents working on the code

## Develop

Needs Node.js 26 or later.

```bash
npm install
npm run dev
```

`npm run typecheck` and `npm test` must pass before a push. See [AGENTS.md](AGENTS.md) for the
rest of the workflow.
@@if openSource@@

## License

[MIT](LICENSE). Contributions welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).
@@endif@@
