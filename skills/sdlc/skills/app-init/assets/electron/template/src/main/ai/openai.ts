import { fetchJson, type Provider, type ProviderContext } from "./provider.js";

const API = "https://api.openai.com/v1";

function key(ctx: ProviderContext): string {
  const k = ctx.key || process.env.OPENAI_API_KEY;
  if (!k) throw new Error("Add an OpenAI API key in Settings → AI providers first.");
  return k;
}

/** Models that aren't for chat: embeddings, speech, images, moderation, realtime, legacy completions. */
const NOT_CHAT = /embedding|tts|whisper|transcribe|moderation|audio|realtime|search-preview|image|dall-e|davinci|babbage/i;

/** The chat models in a `/v1/models` answer, newest first, without dated snapshots of listed models. */
export function openaiChatModels(body: any): string[] {
  const rows: { id: string; created: number }[] = (Array.isArray(body?.data) ? body.data : [])
    .filter((m: any) => typeof m?.id === "string" && /^(gpt-|chatgpt-|codex-|o\d)/i.test(m.id) && !NOT_CHAT.test(m.id))
    .map((m: any) => ({ id: m.id, created: typeof m.created === "number" ? m.created : 0 }));
  const ids = new Set(rows.map((r) => r.id));
  const snapshotOf = (id: string) => /^(.+?)-(\d{4}-\d{2}-\d{2}|\d{4})$/.exec(id)?.[1];
  return rows
    .filter((r) => {
      const base = snapshotOf(r.id);
      return !base || !ids.has(base);
    })
    .sort((a, b) => b.created - a.created || a.id.localeCompare(b.id))
    .map((r) => r.id);
}

export const openai: Provider = {
  id: "openai",
  name: "OpenAI API",
  kind: "api",
  defaultModel: "@@MODEL_OPENAI@@",
  envKey: "OPENAI_API_KEY",
  check(ctx) {
    if (ctx.key) return { configured: true };
    if (process.env.OPENAI_API_KEY) return { configured: true, note: "Using OPENAI_API_KEY from the environment." };
    return { configured: false, note: "Add an API key from platform.openai.com." };
  },
  async models(ctx) {
    return openaiChatModels(await fetchJson(ctx, `${API}/models`, { headers: { Authorization: `Bearer ${key(ctx)}` } }));
  },
  async chat(ctx, req) {
    const messages = [...(req.system ? [{ role: "system", content: req.system }] : []), ...req.messages];
    const r = await fetchJson(ctx, `${API}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key(ctx)}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: req.model, messages, max_completion_tokens: req.maxTokens }),
    });
    const choice = r.choices?.[0];
    if (choice?.message?.refusal) throw new Error(`The model declined this request: ${choice.message.refusal}`);
    return {
      text: String(choice?.message?.content ?? ""),
      model: String(r.model ?? req.model),
      usage: { input: r.usage?.prompt_tokens ?? 0, output: r.usage?.completion_tokens ?? 0 },
    };
  },
};
