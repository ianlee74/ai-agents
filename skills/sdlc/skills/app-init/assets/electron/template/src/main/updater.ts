import { app, shell } from "electron";
import electronUpdater from "electron-updater";
import { APP } from "../shared/app.js";
import type { UpdateState } from "../shared/ipc.js";

/**
 * Updates from GitHub Releases (docs/RELEASING.md).
 * - Windows (NSIS) and Linux (AppImage): download in the background, install on quit, or now
 *   from Settings → Updates.
 * - macOS: an unsigned app can't replace itself, so a new version shows a download link instead.
 *   Once the app is signed and notarized, set MAC_SELF_UPDATE to true.
 * - Off in development, for private apps (APP.autoUpdate), and for Linux builds that aren't an
 *   AppImage.
 */
const MAC_SELF_UPDATE = false;

/** electron-updater's errors carry whole HTTP responses: keep one readable line. */
function readable(e: unknown): string {
  const msg = (e as Error)?.message ?? String(e);
  if (/\b404\b/.test(msg)) return "No release was found. Either none has been published yet, or the repo isn't public.";
  if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|net::ERR_/i.test(msg)) return "Couldn't reach GitHub. Check your internet connection.";
  return msg.split("\n")[0]!.slice(0, 200);
}

export class Updater {
  private state: UpdateState = { status: "idle" };
  private readonly updater = electronUpdater.autoUpdater;

  constructor(private readonly publish: (s: UpdateState) => void) {
    const off = this.offReason();
    if (off) {
      this.state = { status: "off", reason: off };
      return;
    }
    const u = this.updater;
    u.logger = null;
    u.autoDownload = !this.linkOnly();
    u.autoInstallOnAppQuit = true;
    u.on("checking-for-update", () => this.set({ status: "checking" }));
    u.on("update-not-available", () => this.set({ status: "idle", checkedAt: new Date().toISOString() }));
    u.on("update-available", (info) =>
      this.set({
        status: "available",
        version: info.version,
        ...(this.linkOnly() ? { downloadUrl: `https://github.com/${APP.repo}/releases/tag/v${info.version}` } : {}),
      }),
    );
    u.on("download-progress", (p) => {
      if (this.state.status === "available" || this.state.status === "downloading")
        this.set({ status: "downloading", version: this.state.version, percent: Math.round(p.percent) });
    });
    u.on("update-downloaded", (info) => this.set({ status: "ready", version: info.version }));
    u.on("error", (e) => this.set({ status: "error", message: readable(e) }));
  }

  private offReason(): string | null {
    if (!app.isPackaged) return "Development builds don't update.";
    if (!APP.autoUpdate) return "This app is installed by hand: download new versions from its releases.";
    if (process.platform === "linux" && !process.env.APPIMAGE) return "Only the AppImage updates itself; update this copy with your package manager.";
    return null;
  }

  private linkOnly(): boolean {
    return process.platform === "darwin" && !MAC_SELF_UPDATE;
  }

  private set(s: UpdateState) {
    this.state = s;
    this.publish(s);
  }

  /** Checks 5 seconds after start and then every hour. */
  start() {
    if (this.state.status === "off") return;
    setTimeout(() => void this.check(), 5_000).unref?.();
    setInterval(() => void this.check(), 3_600_000).unref?.();
  }

  current(): UpdateState {
    return this.state;
  }

  async check(): Promise<UpdateState> {
    if (this.state.status === "off") return this.state;
    try {
      await this.updater.checkForUpdates();
    } catch (e) {
      // No network, or no release yet: say so, and try again at the next check.
      this.set({ status: "error", message: readable(e) });
    }
    return this.state;
  }

  async install() {
    if (this.state.status === "available" && this.state.downloadUrl) await shell.openExternal(this.state.downloadUrl);
    // Silent, then reopen the app: without these the Windows installer shows its full setup wizard.
    else if (this.state.status === "ready") this.updater.quitAndInstall(true, true);
  }
}
