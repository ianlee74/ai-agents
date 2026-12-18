import { fetchJson, type Provider, type ProviderContext } from "./provider.js";

/** Turns "can't connect" into advice. */
async function reach<T>(ctx: ProviderContext, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    const msg = (e as Error).message;
    if (msg.startsWith("Can't reach")) throw new Error(`Can't reach Ollama at ${ctx.ollamaUrl}. Is it running?`);
    throw e;
  }
}

export const DEFAULT_OLLAMA_URL = "http://localhost:11434";

export const ollama: Provider = {
  id: "ollama",
  name: "Ollama (on this computer)",
  kind: "local",
  defaultModel: "@@MODEL_OLLAMA@@",
  check(ctx) {
    return { configured: true, note: `Uses the Ollama server at ${ctx.ollamaUrl}.` };
  },
  async models(ctx) {
    const r = await reach(ctx, () => fetchJson(ctx, `${ctx.ollamaUrl}/api/tags`, undefined, 10_000));
    return (r.models ?? []).map((m: { name: string }) => m.name);
  },
  async chat(ctx, req) {
    const messages = [...(req.system ? [{ role: "system", content: req.system }] : []), ...req.messages];
    const r = await reach(ctx, () => fetchJson(ctx, `${ctx.ollamaUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: req.model, messages, stream: false }),
    }));
    return {
      text: String(r.message?.content ?? ""),
      model: String(r.model ?? req.model),
      usage: { input: r.prompt_eval_count ?? 0, output: r.eval_count ?? 0 },
    };
  },
};
