import type { Bridge } from "../shared/ipc.js";

declare global {
  interface Window {
    app: Bridge;
  }
}

/** The main process, as the renderer sees it. Commands are listed in src/shared/ipc.ts. */
export const api: Bridge = window.app;
