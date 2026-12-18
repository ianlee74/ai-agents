import { app, ipcMain, nativeTheme, shell, type WebContents } from "electron";
import { APP } from "../shared/app.js";
import { IPC_CALL, IPC_TOPIC, type Command, type Commands, type Topics } from "../shared/ipc.js";
import type { AiService } from "./ai/service.js";
import type { Prefs } from "./prefs.js";
import { ask } from "./assistant.js";
import { readGuide } from "./guide.js";
import type { Updater } from "./updater.js";

type Handlers = { [K in Command]: (args: Commands[K]["args"]) => Promise<Commands[K]["result"]> | Commands[K]["result"] };

/** Every IPC command (src/shared/ipc.ts). The type makes a missing one a compile error. */
export function registerIpc(ai: AiService, updater: Updater, prefs: Prefs) {
  const handlers: Handlers = {
    "app:info": () => ({ name: APP.name, version: app.getVersion(), platform: process.platform, packaged: app.isPackaged }),
    "app:guide": () => readGuide(),
    "app:open-external": async ({ url }) => {
      // Only web links: never file:// or custom schemes from the renderer.
      if (!/^https:\/\//i.test(url)) throw new Error("Only https links can be opened.");
      await shell.openExternal(url);
    },
    "app:theme": () => prefs.theme,
    "app:set-theme": ({ theme }) => {
      prefs.setTheme(theme);
      nativeTheme.themeSource = theme;
    },
    "ai:status": () => ai.status(),
    "ai:settings": () => ai.settings(),
    "ai:set-default": ({ provider }) => ai.setDefault(provider),
    "ai:set-enabled": ({ provider, enabled }) => ai.setEnabled(provider, enabled),
    "ai:set-key": ({ provider, key }) => ai.setKey(provider, key),
    "ai:set-ollama-url": ({ url }) => ai.setOllamaUrl(url),
    "ai:set-model": ({ provider, model }) => ai.setModel(provider, model),
    "ai:models": ({ provider }) => ai.models(provider),
    "ai:chat": (req) => ai.chat(req),
    "assistant:ask": ({ messages }) => ask(ai, readGuide(), messages),
    "update:state": () => updater.current(),
    "update:check": () => updater.check(),
    "update:install": () => updater.install(),
  };
  ipcMain.handle(IPC_CALL, async (_e, cmd: Command, args: unknown) => {
    const handler = handlers[cmd] as ((a: unknown) => unknown) | undefined;
    if (!handler) throw new Error(`Unknown command: ${String(cmd)}`);
    return handler(args);
  });
}

/** Pushes an event to a window's renderer. */
export function publish<K extends keyof Topics>(target: WebContents | undefined, topic: K, data: Topics[K]) {
  if (target && !target.isDestroyed()) target.send(IPC_TOPIC, topic, data);
}
