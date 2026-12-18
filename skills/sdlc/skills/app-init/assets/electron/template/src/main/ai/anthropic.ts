import Anthropic from "@anthropic-ai/sdk";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Provider, ProviderContext } from "./provider.js";

/**
 * Models that accept server-side refusal fallbacks: when a safety classifier declines a request,
 * the API retries it on a suitable model instead of returning a refusal.
 */
const FALLBACK_MODELS = new Set(["claude-fable-5-2", "claude-fable-5-1", "claude-opus-5-5", "claude-opus-5", "claude-sonnet-5-5"]);

function client(ctx: ProviderContext) {
  // Without a saved key the SDK uses ANTHROPIC_API_KEY, or the `ant auth login` sign-in.
  const injected = ctx.fetch === globalThis.fetch ? {} : { fetch: ctx.fetch, maxRetries: 0 };
  return new Anthropic({ ...(ctx.key ? { apiKey: ctx.key } : {}), ...injected });
}

/** Where `ant auth login` keeps its profiles (the same place the SDK reads them from). */
function antConfigDir(): string {
  if (process.env.ANTHROPIC_CONFIG_DIR) return process.env.ANTHROPIC_CONFIG_DIR;
  if (process.platform === "win32" && process.env.APPDATA) return path.join(process.env.APPDATA, "Anthropic");
  return path.join(os.homedir(), ".config", "anthropic");
}

/** Whether `ant auth login` has saved a sign-in on this computer. */
function antSignIn(): boolean {
  try {
    return fs.readdirSync(path.join(antConfigDir(), "credentials")).some((f) => f.endsWith(".json"));
  } catch {
    return false;
  }
}

export const anthropic: Provider = {
  id: "anthropic",
  name: "Anthropic API",
  kind: "api",
  defaultModel: "@@MODEL_ANTHROPIC@@",
  envKey: "ANTHROPIC_API_KEY",
  check(ctx) {
    if (ctx.key) return { configured: true };
    if (process.env.ANTHROPIC_API_KEY) return { configured: true, note: "Using ANTHROPIC_API_KEY from the environment." };
    if (process.env.ANTHROPIC_AUTH_TOKEN) return { configured: true, note: "Using ANTHROPIC_AUTH_TOKEN from the environment." };
    if (process.env.ANTHROPIC_PROFILE || antSignIn()) return { configured: true, note: 'Using your "ant auth login" sign-in.' };
    return { configured: false, note: 'Sign in with "ant auth login" in a terminal, or add an API key from console.anthropic.com.' };
  },
  async models(ctx) {
    const out: string[] = [];
    for await (const m of client(ctx).models.list()) out.push(m.id);
    return out;
  },
  async chat(ctx, req) {
    const params = {
      model: req.model,
      max_tokens: req.maxTokens,
      ...(req.system ? { system: req.system } : {}),
      messages: req.messages,
    };
    const c = client(ctx);
    const r = FALLBACK_MODELS.has(req.model)
      ? await c.beta.messages.create({ ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" })
      : await c.messages.create(params);
    if (r.stop_reason === "refusal")
      throw new Error(`The model declined this request${r.stop_details?.explanation ? `: ${r.stop_details.explanation}` : "."}`);
    const text = r.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    return { text, model: r.model, usage: { input: r.usage.input_tokens, output: r.usage.output_tokens } };
  },
};
