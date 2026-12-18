import { contextBridge, ipcRenderer, type IpcRendererEvent } from "electron";
import { IPC_CALL, IPC_TOPIC, type Bridge } from "../shared/ipc.js";

/**
 * The renderer's only door to the main process: `window.app.call(cmd, args)` and
 * `window.app.on(topic, fn)`. Commands are listed in src/shared/ipc.ts.
 */
const bridge: Bridge = {
  call: (cmd, args) => ipcRenderer.invoke(IPC_CALL, cmd, args),
  on: (topic, fn) => {
    const listener = (_e: IpcRendererEvent, t: string, data: unknown) => {
      if (t === topic) fn(data as never);
    };
    ipcRenderer.on(IPC_TOPIC, listener);
    return () => {
      ipcRenderer.removeListener(IPC_TOPIC, listener);
    };
  },
  platform: process.platform,
};

contextBridge.exposeInMainWorld("app", bridge);
