import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PROVIDERS } from "../src/main/ai/index.js";
import type { Provider } from "../src/main/ai/provider.js";
import { AiService, type Vault } from "../src/main/ai/service.js";

/** A vault that "encrypts" by reversing, so tests can see keys are never stored in the clear. */
const fakeVault = (unavailable: string | null = null): Vault => ({
  unavailable: () => unavailable,
  encrypt: (t) => [...t].reverse().join(""),
  decrypt: (d) => [...d].reverse().join(""),
});

const echo: Provider = {
  id: "ollama",
  name: "Echo",
  kind: "local",
  defaultModel: "echo-1",
  check: () => ({ configured: true }),
  models: async () => ["echo-1", "echo-2"],
  chat: async (_ctx, req) => ({ text: `${req.model}: ${req.messages.at(-1)!.content}`, model: req.model, usage: { input: 1, output: 1 } }),
};

const keyed: Provider = {
  id: "anthropic",
  name: "Keyed",
  kind: "api",
  defaultModel: "k-1",
  envKey: "KEYED_TEST_KEY",
  check: (ctx) => ({ configured: !!ctx.key }),
  models: async () => [],
  chat: async (ctx) => ({ text: `key ${ctx.key}`, model: "k-1", usage: { input: 0, output: 0 } }),
};

let dir: string;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "ai-test-"));
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

describe("the AI service", () => {
  it("lists the app's providers with unique ids and names", () => {
    expect(PROVIDERS.length).toBeGreaterThan(0);
    expect(new Set(PROVIDERS.map((p) => p.id)).size).toBe(PROVIDERS.length);
    expect(new Set(PROVIDERS.map((p) => p.name)).size).toBe(PROVIDERS.length);
  });

  it("chats with the default provider and model", async () => {
    const ai = new AiService(path.join(dir, "ai.json"), fakeVault(), [echo]);
    const r = await ai.chat({ messages: [{ role: "user", content: "hi" }] });
    expect(r).toMatchObject({ text: "echo-1: hi", provider: "ollama" });
    ai.setModel("ollama", "echo-2");
    expect((await ai.chat({ messages: [{ role: "user", content: "hi" }] })).text).toBe("echo-2: hi");
  });

  it("stores keys encrypted and shows only a hint", async () => {
    const file = path.join(dir, "ai.json");
    const ai = new AiService(file, fakeVault(), [keyed]);
    ai.setKey("anthropic", "sk-secret-1234");
    expect(fs.readFileSync(file, "utf8")).not.toContain("sk-secret-1234");
    expect(ai.status()[0]).toMatchObject({ configured: true, keyHint: "…1234" });
    expect(JSON.stringify(ai.status())).not.toContain("sk-secret");
    expect((await ai.chat({ messages: [{ role: "user", content: "x" }] })).text).toBe("key sk-secret-1234");
  });

  it("refuses to save a key without secure storage", () => {
    const ai = new AiService(path.join(dir, "ai.json"), fakeVault("No key store."), [keyed]);
    expect(() => ai.setKey("anthropic", "sk-1")).toThrow(/No key store.*KEYED_TEST_KEY/);
  });

  it("won't use a provider that is off or not set up", async () => {
    const ai = new AiService(path.join(dir, "ai.json"), fakeVault(), [echo, keyed]);
    await expect(ai.chat({ provider: "anthropic", messages: [{ role: "user", content: "x" }] })).rejects.toThrow(/isn't set up/);
    ai.setEnabled("ollama", false);
    await expect(ai.chat({ provider: "ollama", messages: [{ role: "user", content: "x" }] })).rejects.toThrow(/turned off/);
  });
});
