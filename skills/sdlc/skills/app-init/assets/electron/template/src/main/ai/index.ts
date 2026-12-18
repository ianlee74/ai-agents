@@if provider_anthropic@@
import { anthropic } from "./anthropic.js";
@@endif@@
@@if provider_ollama@@
import { ollama } from "./ollama.js";
@@endif@@
@@if provider_openai@@
import { openai } from "./openai.js";
@@endif@@
import type { Provider } from "./provider.js";
@@if provider_claudeCode@@
import { claudeCode } from "./subscriptions.js";
@@endif@@
@@if provider_codex@@
import { codex } from "./subscriptions.js";
@@endif@@

/** The providers this app offers, in the order Settings lists them. See docs/AI.md. */
export const PROVIDERS: Provider[] = [
@@if provider_anthropic@@
  anthropic,
@@endif@@
@@if provider_openai@@
  openai,
@@endif@@
@@if provider_ollama@@
  ollama,
@@endif@@
@@if provider_claudeCode@@
  claudeCode,
@@endif@@
@@if provider_codex@@
  codex,
@@endif@@
];
