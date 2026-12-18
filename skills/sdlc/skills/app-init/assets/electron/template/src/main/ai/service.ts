import fs from "node:fs";
import path from "node:path";
import type { AiSettings, ChatRequest, ChatResult, ProviderId, ProviderStatus } from "../../shared/ai.js";
import { findCli, spawnCli, type CliTools } from "./cli.js";
import type { Provider, ProviderContext } from "./provider.js";

/** Encrypts secrets at rest: Electron's safeStorage in the app (src/main/secrets.ts), a fake in tests. */
export interface Vault {
  /** Why secrets can't be saved on this computer, or null when they can. */
  unavailable(): string | null;
  encrypt(text: string): string;
  decrypt(data: string): string;
}

/** What `ai.json` in the app's data folder holds. Keys are encrypted by the vault. */
interface Stored {
  defaultProvider?: ProviderId;
  keys?: Partial<Record<ProviderId, string>>;
  models?: Partial<Record<ProviderId, string>>;
  disabled?: ProviderId[];
  ollamaUrl?: string;
}

const DEFAULT_PROVIDER: ProviderId = "@@DEFAULT_PROVIDER@@";
const DEFAULT_OLLAMA_URL = "http://localhost:11434";

/**
 * The app's AI layer: which providers exist, their settings and keys, and one `chat` for
 * everything else in the app to call. Lives in the main process only; the renderer reaches it
 * through IPC (src/main/ipc.ts) and never sees a key.
 */
export class AiService {
  constructor(
    private readonly file: string,
    private readonly vault: Vault,
    private readonly providers: Provider[],
    private readonly fetcher: typeof fetch = globalThis.fetch,
    private readonly cli: CliTools = { find: (n) => findCli(n), spawn: spawnCli },
  ) {}

  private load(): Stored {
    try {
      return JSON.parse(fs.readFileSync(this.file, "utf8")) as Stored;
    } catch {
      return {};
    }
  }

  private save(s: Stored) {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(s, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, this.file);
  }

  private provider(id: ProviderId): Provider {
    const p = this.providers.find((x) => x.id === id);
    if (!p) throw new Error(`This app doesn't offer the provider "${id}".`);
    return p;
  }

  private key(id: ProviderId): string | undefined {
    const enc = this.load().keys?.[id];
    if (!enc) return undefined;
    try {
      return this.vault.decrypt(enc);
    } catch {
      return undefined;
    }
  }

  private context(id: ProviderId): ProviderContext {
    return { key: this.key(id), ollamaUrl: this.load().ollamaUrl || DEFAULT_OLLAMA_URL, fetch: this.fetcher, cli: this.cli };
  }

  enabled(id: ProviderId): boolean {
    return !(this.load().disabled ?? []).includes(id);
  }

  settings(): AiSettings {
    const chosen = this.load().defaultProvider;
    const fallback = this.providers.some((p) => p.id === DEFAULT_PROVIDER) ? DEFAULT_PROVIDER : this.providers[0]!.id;
    return { defaultProvider: chosen && this.providers.some((p) => p.id === chosen) ? chosen : fallback };
  }

  setDefault(id: ProviderId) {
    this.provider(id);
    this.save({ ...this.load(), defaultProvider: id });
  }

  setEnabled(id: ProviderId, on: boolean) {
    this.provider(id);
    const s = this.load();
    const rest = (s.disabled ?? []).filter((d) => d !== id);
    this.save({ ...s, disabled: on ? rest : [...rest, id] });
  }

  setKey(id: ProviderId, key: string | null) {
    if (this.provider(id).kind !== "api") throw new Error("This provider doesn't use a key.");
    const s = this.load();
    const keys = { ...s.keys };
    if (!key?.trim()) delete keys[id];
    else {
      const why = this.vault.unavailable();
      if (why) throw new Error(`${why} The key wasn't saved. Set ${this.provider(id).envKey} in the environment instead.`);
      keys[id] = this.vault.encrypt(key.trim());
    }
    this.save({ ...s, keys });
  }

  setModel(id: ProviderId, model: string) {
    this.provider(id);
    const s = this.load();
    this.save({ ...s, models: { ...s.models, [id]: model.trim() } });
  }

  setOllamaUrl(url: string) {
    const u = new URL(url.trim() || DEFAULT_OLLAMA_URL);
    if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("Use an http:// or https:// address.");
    this.save({ ...this.load(), ollamaUrl: u.origin });
  }

  model(id: ProviderId): string {
    return this.load().models?.[id] || this.provider(id).defaultModel;
  }

  status(): ProviderStatus[] {
    const s = this.load();
    return this.providers.map((p) => {
      const ctx = this.context(p.id);
      const { configured, note } = p.check(ctx);
      return {
        id: p.id,
        name: p.name,
        kind: p.kind,
        enabled: this.enabled(p.id),
        configured,
        note,
        defaultModel: this.model(p.id),
        ...(ctx.key ? { keyHint: `…${ctx.key.slice(-4)}` } : {}),
        ...(p.kind === "local" ? { url: s.ollamaUrl || DEFAULT_OLLAMA_URL } : {}),
      };
    });
  }

  async models(id: ProviderId): Promise<string[]> {
    if (!this.enabled(id)) throw new Error(`${this.provider(id).name} is turned off in Settings → AI providers.`);
    return this.provider(id).models(this.context(id));
  }

  /** The one way the app talks to a model. */
  async chat(req: ChatRequest): Promise<ChatResult> {
    const id = req.provider ?? this.settings().defaultProvider;
    const p = this.provider(id);
    if (!this.enabled(id)) throw new Error(`${p.name} is turned off in Settings → AI providers.`);
    const ctx = this.context(id);
    const ready = p.check(ctx);
    if (!ready.configured) throw new Error(`${p.name} isn't set up yet. ${ready.note ?? ""}`.trim());
    const start = Date.now();
    const r = await p.chat(ctx, {
      model: req.model ?? this.model(id),
      system: req.system,
      messages: req.messages,
      maxTokens: req.maxTokens ?? 8000,
    });
    return { ...r, provider: id, ms: Date.now() - start };
  }
}
