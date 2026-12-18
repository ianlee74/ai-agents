import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { subscriptionEnv, transcript } from "./cli.js";
import type { Provider } from "./provider.js";

/** Runs a request through a CLI in a fresh temp folder that is removed afterwards. */
async function inTemp<T>(prefix: string, fn: (dir: string) => Promise<T>): Promise<T> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  try {
    return await fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

@@if provider_claudeCode@@
/** A Claude subscription, through Claude Code (`claude -p`), with no tools. */
export const claudeCode: Provider = {
  id: "claude-code",
  name: "Claude subscription (Claude Code)",
  kind: "subscription",
  defaultModel: "@@MODEL_CLAUDE_CODE@@",
  check(ctx) {
    const exe = ctx.cli.find("claude");
    return exe
      ? { configured: true, note: `Runs Claude Code at ${exe} with the account it's signed in to.` }
      : { configured: false, note: "Install Claude Code and sign in to it, then reopen this page." };
  },
  async models() {
    return ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"];
  },
  async chat(ctx, req) {
    const exe = ctx.cli.find("claude");
    if (!exe) throw new Error("Install Claude Code and sign in to use your Claude subscription.");
    return inTemp("app-claude-", async (dir) => {
      const sys = path.join(dir, "system.md");
      fs.writeFileSync(sys, req.system || "You are a helpful assistant.");
      // --safe-mode and --strict-mcp-config: none of the user's own hooks, plugins or MCP servers run.
      const args = ["-p", "--output-format", "json", "--system-prompt-file", sys, "--no-session-persistence", "--safe-mode", "--strict-mcp-config", "--tools", ""];
      if (req.model) args.push("--model", req.model);
      const r = await ctx.cli.spawn(exe, args, { cwd: dir, input: transcript(req.messages), env: subscriptionEnv(), timeout: 600_000 });
      let j: any;
      try {
        j = JSON.parse(r.out);
      } catch {
        throw new Error(`Claude Code: ${(r.err.trim() || r.out.trim() || `exited with code ${r.code}`).slice(0, 500)}`);
      }
      if (j.is_error) throw new Error(`Claude Code: ${String(j.result || j.subtype || "the request failed").slice(0, 500)}`);
      const u = j.usage ?? {};
      return {
        text: String(j.result ?? ""),
        model: Object.keys(j.modelUsage ?? {})[0] ?? req.model,
        usage: { input: (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0), output: u.output_tokens ?? 0 },
      };
    });
  },
};
@@endif@@
@@if provider_codex@@

/** Token counts from `codex exec --json` events. */
export function codexUsage(jsonl: string): { input: number; output: number; error: string } {
  let input = 0;
  let output = 0;
  let error = "";
  for (const line of jsonl.split("\n")) {
    let e: any;
    try {
      e = JSON.parse(line);
    } catch {
      continue;
    }
    if (e?.type === "turn.completed" && e.usage) {
      input += e.usage.input_tokens ?? 0;
      output += e.usage.output_tokens ?? 0;
    }
    if (e?.type === "turn.failed" || e?.type === "error") error = e?.error?.message ?? e?.message ?? error;
  }
  return { input, output, error };
}

/** A ChatGPT subscription, through Codex (`codex exec`), read-only. */
export const codex: Provider = {
  id: "codex",
  name: "ChatGPT subscription (Codex)",
  kind: "subscription",
  defaultModel: "",
  check(ctx) {
    const exe = ctx.cli.find("codex");
    return exe
      ? { configured: true, note: `Runs Codex at ${exe} with the account it's signed in to.` }
      : { configured: false, note: "Install Codex and sign in to it, then reopen this page." };
  },
  async models() {
    // Codex picks its account's default model when none is given.
    return [];
  },
  async chat(ctx, req) {
    const exe = ctx.cli.find("codex");
    if (!exe) throw new Error("Install Codex and sign in to use your ChatGPT subscription.");
    return inTemp("app-codex-", async (dir) => {
      const last = path.join(dir, "answer.txt");
      const args = ["exec", "--json", "--skip-git-repo-check", "--ephemeral", "--sandbox", "read-only", "--output-last-message", last];
      if (req.model) args.push("--model", req.model);
      args.push("-");
      const prompt = (req.system ? `<instructions>\n${req.system}\n</instructions>\n\n` : "") + transcript(req.messages);
      const r = await ctx.cli.spawn(exe, args, { cwd: dir, input: prompt, env: subscriptionEnv(), timeout: 600_000 });
      const { input, output, error } = codexUsage(r.out);
      const text = fs.existsSync(last) ? fs.readFileSync(last, "utf8").trim() : "";
      if (r.code !== 0 || (!text && error))
        throw new Error(`Codex: ${(error || r.err.trim().split("\n").at(-1) || `exited with code ${r.code}`).slice(0, 500)}`);
      return { text, model: req.model || "Codex default", usage: { input, output } };
    });
  },
};
@@endif@@
