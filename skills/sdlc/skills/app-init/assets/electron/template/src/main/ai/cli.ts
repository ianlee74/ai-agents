import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Message } from "../../shared/ai.js";

/** Running the subscription CLIs (Claude Code, Codex). Injected so tests can fake them. */
export type Spawner = (
  cmd: string,
  args: string[],
  opts: { cwd: string; input: string; env: NodeJS.ProcessEnv; timeout: number },
) => Promise<{ code: number; out: string; err: string }>;

export type CliName = "claude" | "codex";
export type CliTools = { find: (name: CliName) => string | null; spawn: Spawner };

/** Finds a command on PATH, as the shell would, plus the usual per-user install folders. */
export function findCli(name: CliName, env = process.env): string | null {
  const win = process.platform === "win32";
  const exts = win ? (env.PATHEXT ?? ".EXE;.CMD;.BAT").split(";").filter(Boolean) : [""];
  const dirs = (env.PATH ?? env.Path ?? "").split(path.delimiter).filter(Boolean);
  dirs.push(path.join(os.homedir(), ".local", "bin"));
  if (win) dirs.push(path.join(env.APPDATA ?? "", "npm"));
  else dirs.push("/usr/local/bin", "/opt/homebrew/bin");
  for (const d of dirs)
    for (const e of exts) {
      const f = path.join(d, name + e.toLowerCase());
      try {
        if (fs.statSync(f).isFile()) return f;
      } catch {
        // not here
      }
    }
  return null;
}

/** The environment for the CLIs: API keys are removed so the signed-in subscription is used. */
export function subscriptionEnv(env = process.env): NodeJS.ProcessEnv {
  const out = { ...env };
  for (const k of ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "OPENAI_API_KEY", "CODEX_API_KEY"]) delete out[k];
  return out;
}

export const spawnCli: Spawner = (cmd, args, { cwd, input, env, timeout }) =>
  new Promise((resolve, reject) => {
    // npm installs .cmd shims on Windows, which only cmd.exe can run.
    const shim = /\.(cmd|bat)$/i.test(cmd);
    for (const a of args) if (shim && /["&|<>^%!\r\n]/.test(a)) return reject(new Error(`Unsafe argument for ${path.basename(cmd)}`));
    const child = shim
      ? spawn(process.env.ComSpec ?? "cmd.exe", ["/d", "/s", "/c", `"${[cmd, ...args].map((a) => `"${a}"`).join(" ")}"`], {
          cwd,
          env,
          windowsVerbatimArguments: true,
          windowsHide: true,
        })
      : spawn(cmd, args, { cwd, env, windowsHide: true });
    let out = "";
    let err = "";
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`${path.basename(cmd)} took longer than ${Math.round(timeout / 1000)} seconds.`));
    }, timeout);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? 1, out, err });
    });
    child.stdin.on("error", () => {});
    child.stdin.end(input);
  });

/** A conversation as one prompt, for CLIs that take a single message. */
export function transcript(messages: Message[]): string {
  if (messages.length === 1) return messages[0]!.content;
  const earlier = messages
    .slice(0, -1)
    .map((m) => (m.role === "user" ? "User: " : "Assistant: ") + m.content)
    .join("\n\n");
  return `Earlier in this conversation:\n\n${earlier}\n\nReply to the user's latest message:\n\n${messages.at(-1)!.content}`;
}
