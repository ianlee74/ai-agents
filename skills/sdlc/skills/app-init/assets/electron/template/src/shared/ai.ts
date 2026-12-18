/** Types shared by the AI layer (src/main/ai) and the renderer. See docs/AI.md. */

export type ProviderId = "anthropic" | "openai" | "ollama" | "claude-code" | "codex";

/** How a provider is reached: an API key, a server on this computer, or a signed-in CLI subscription. */
export type ProviderKind = "api" | "local" | "subscription";

export type Message = { role: "user" | "assistant"; content: string };

export type ChatRequest = {
  /** Omit to use the default provider from Settings. */
  provider?: ProviderId;
  /** Omit to use the provider's default model. */
  model?: string;
  system?: string;
  messages: Message[];
  maxTokens?: number;
};

export type Usage = { input: number; output: number };

export type ChatResult = { text: string; provider: ProviderId; model: string; usage: Usage; ms: number };

export type ProviderStatus = {
  id: ProviderId;
  /** The exact name the Settings page shows (and the user guide uses). */
  name: string;
  kind: ProviderKind;
  enabled: boolean;
  /** Ready to use: has a key, a server address, or an installed CLI. */
  configured: boolean;
  /** The last four characters of a saved key. Keys themselves never leave the main process. */
  keyHint?: string;
  /** Ollama's server address. */
  url?: string;
  /** One line for the Settings page: where the key comes from, what to install, and so on. */
  note?: string;
  defaultModel: string;
};

export type AiSettings = { defaultProvider: ProviderId };
