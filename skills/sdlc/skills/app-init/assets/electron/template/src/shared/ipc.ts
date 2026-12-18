import type { AiSettings, ChatRequest, ChatResult, Message, ProviderId, ProviderStatus } from "./ai.js";

/**
 * The IPC contract: every command the renderer can call, with its argument and result.
 * The main process must implement all of them (src/main/ipc.ts is typed against this), and the
 * renderer calls them through `api.call` (src/renderer/src/api.ts). Add a command here first.
 * Secrets never cross this boundary: there is no command that returns an API key.
 */
export interface Commands {
  "app:info": { args: void; result: AppInfo };
  "app:guide": { args: void; result: string };
  "app:open-external": { args: { url: string }; result: void };
  "app:theme": { args: void; result: Theme };
  "app:set-theme": { args: { theme: Theme }; result: void };
  "ai:status": { args: void; result: ProviderStatus[] };
  "ai:settings": { args: void; result: AiSettings };
  "ai:set-default": { args: { provider: ProviderId }; result: void };
  "ai:set-enabled": { args: { provider: ProviderId; enabled: boolean }; result: void };
  "ai:set-key": { args: { provider: ProviderId; key: string | null }; result: void };
  "ai:set-ollama-url": { args: { url: string }; result: void };
  "ai:set-model": { args: { provider: ProviderId; model: string }; result: void };
  "ai:models": { args: { provider: ProviderId }; result: string[] };
  "ai:chat": { args: ChatRequest; result: ChatResult };
  "assistant:ask": { args: { messages: Message[] }; result: ChatResult };
  "update:state": { args: void; result: UpdateState };
  "update:check": { args: void; result: UpdateState };
  "update:install": { args: void; result: void };
}

export type Command = keyof Commands;

/** Events the main process pushes to the renderer. */
export interface Topics {
  "update:state": UpdateState;
}

/** Settings > Appearance > Theme. "system" follows the operating system's light or dark setting. */
export type Theme = "system" | "light" | "dark";
export const THEMES: readonly Theme[] = ["system", "light", "dark"];

export type AppInfo = { name: string; version: string; platform: string; packaged: boolean };

export type UpdateState =
  | { status: "off"; reason: string }
  | { status: "idle"; checkedAt?: string }
  | { status: "checking" }
  | { status: "available"; version: string; downloadUrl?: string }
  | { status: "downloading"; version: string; percent: number }
  | { status: "ready"; version: string }
  | { status: "error"; message: string };

/** The bridge the preload script exposes as `window.app`. */
export interface Bridge {
  call<K extends Command>(cmd: K, args: Commands[K]["args"]): Promise<Commands[K]["result"]>;
  on<K extends keyof Topics>(topic: K, fn: (data: Topics[K]) => void): () => void;
  platform: string;
}

export const IPC_CALL = "app:call";
export const IPC_TOPIC = "app:topic";
