import { app, BrowserWindow, nativeTheme, shell } from "electron";
import path from "node:path";
import { PROVIDERS } from "./ai/index.js";
import { AiService } from "./ai/service.js";
import { APP } from "../shared/app.js";
import { publish, registerIpc } from "./ipc.js";
import { Prefs } from "./prefs.js";
import { vault } from "./secrets.js";
import { Updater } from "./updater.js";

/**
 * The main process: one window, the IPC handlers, the AI layer and the updater.
 * See docs/ARCHITECTURE.md for how the pieces fit.
 */
let win: BrowserWindow | undefined;

// One copy at a time: a second launch focuses the first window.
if (!app.requestSingleInstanceLock()) app.quit();
app.on("second-instance", () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 720,
    minHeight: 480,
    show: false,
    title: app.getName(),
    webPreferences: {
      preload: path.join(import.meta.dirname, "../preload/index.cjs"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  win.once("ready-to-show", () => win?.show());
  // Links open in the browser, never in the app's window.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  if (process.env.ELECTRON_RENDERER_URL) void win.loadURL(process.env.ELECTRON_RENDERER_URL);
  else void win.loadFile(path.join(import.meta.dirname, "../renderer/index.html"));
}

void app.whenReady().then(() => {
  const ai = new AiService(path.join(app.getPath("userData"), "ai.json"), vault, PROVIDERS);
  const prefs = new Prefs(path.join(app.getPath("userData"), "prefs.json"), APP.defaultTheme);
  nativeTheme.themeSource = prefs.theme; // before the window opens, so it never flashes the wrong theme
  const updater = new Updater((s) => publish(win?.webContents, "update:state", s));
  registerIpc(ai, updater, prefs);
  createWindow();
  updater.start();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
