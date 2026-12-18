import type { Message, ProviderId, ProviderKind, Usage } from "../../shared/ai.js";
import type { CliTools } from "./cli.js";

/** What a provider gets from the AI service for each call. */
export interface ProviderContext {
  /** The saved API key, or undefined. Only API providers have one. */
  key: string | undefined;
  ollamaUrl: string;
  fetch: typeof fetch;
  cli: CliTools;
}

export type ProviderRequest = { model: string; system?: string; messages: Message[]; maxTokens: number };
export type ProviderReply = { text: string; model: string; usage: Usage };

/**
 * One AI provider. Each lives in its own file in this folder and is listed in ./index.ts.
 * To add one: implement this, add its id to ProviderId (src/shared/ai.ts), list it in index.ts,
 * add a test, and describe it in docs/AI.md and docs/USER-GUIDE.md.
 */
export interface Provider {
  id: ProviderId;
  /** The name shown in Settings → AI providers and used in the user guide. */
  name: string;
  kind: ProviderKind;
  /** The model used until the user picks another. "" means the provider's own default. */
  defaultModel: string;
  /** The environment variable an API key may come from instead of Settings. */
  envKey?: string;
  /** Whether it can be used now, and one line for Settings about why or why not. */
  check(ctx: ProviderContext): { configured: boolean; note?: string };
  models(ctx: ProviderContext): Promise<string[]>;
  chat(ctx: ProviderContext, req: ProviderRequest): Promise<ProviderReply>;
}

/** Fetches JSON with a timeout and turns API errors into readable messages. */
export async function fetchJson(ctx: ProviderContext, url: string, init?: RequestInit, timeoutMs = 120_000): Promise<any> {
  let res: Response;
  try {
    res = await ctx.fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (e) {
    throw new Error(`Can't reach ${new URL(url).host}: ${(e as Error).message}`);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.error?.message ?? body?.error ?? `Request failed (${res.status}).`);
  return body;
}
