#!/usr/bin/env node
// Scaffolds a new app from this skill's templates and the interview answers.
//
//   node scaffold.mjs --answers <answers.json> --out <folder> [--type electron]
//
// The folder must not exist, or be empty apart from a .git folder. Template files use
// @@TOKEN@@ placeholders and line-level blocks (`@@if flag@@` … `@@endif@@`, where a flag may be
// negated with ! and alternatives joined with |). See references/answers.md for the answers file.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.join(HERE, "..", "assets");

function fail(msg) {
  console.error(`scaffold: ${msg}`);
  process.exit(1);
}

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
}

const type = arg("type", "electron");
const answersFile = arg("answers");
const out = arg("out");
if (!answersFile || !out) fail("usage: node scaffold.mjs --answers <answers.json> --out <folder> [--type electron]");
const templateDir = path.join(ASSETS, type, "template");
if (!fs.existsSync(templateDir)) fail(`no template for app type "${type}" (have: ${fs.readdirSync(ASSETS).join(", ")})`);

const a = JSON.parse(fs.readFileSync(answersFile, "utf8"));

// ---- Validate the answers ----
const PROVIDERS = {
  anthropic: { flag: "provider_anthropic", name: "Anthropic API", model: "claude-opus-5-5" },
  openai: { flag: "provider_openai", name: "OpenAI API", model: "gpt-6.2-sol" },
  ollama: { flag: "provider_ollama", name: "Ollama (on this computer)", model: "llama3.2" },
  "claude-code": { flag: "provider_claudeCode", name: "Claude subscription (Claude Code)", model: "claude-opus-5-5" },
  codex: { flag: "provider_codex", name: "ChatGPT subscription (Codex)", model: "" },
};
const UNSAFE = /["\\`{}<>$@]/;
const need = (v, what) => {
  if (typeof v !== "string" || !v.trim()) fail(`answers: ${what} is required`);
  return v.trim();
};
const name = need(a.name, "name");
const description = need(a.description, "description");
for (const [k, v] of Object.entries({ name, description, author: a.author ?? "" }))
  if (UNSAFE.test(v)) fail(`answers: ${k} can't contain any of " \\ \` { } < > $ @`);
if (/[:#]/.test(name) || /^[-?!&*|>%]/.test(name)) fail("answers: name can't contain : or #, or start with a symbol");
const slug = need(a.slug, "slug");
if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) fail("answers: slug must be lower case letters, digits and dashes");
const owner = need(a.owner, "owner");
if (!/^[A-Za-z0-9][A-Za-z0-9-]*$/.test(owner)) fail("answers: owner must be a GitHub user or organization name");
const author = need(a.author, "author");
if (!["public", "private"].includes(a.visibility)) fail('answers: visibility must be "public" or "private"');
const isPublic = a.visibility === "public";
const openSource = isPublic && a.openSource === true;
if (a.openSource && !isPublic) fail("answers: a private repo can't be open source; make it public or set openSource to false");
const ai = a.ai ?? {};
const providers = ai.providers ?? [];
if (!Array.isArray(providers) || !providers.length) fail("answers: ai.providers needs at least one provider");
for (const p of providers) if (!PROVIDERS[p]) fail(`answers: unknown provider "${p}" (use ${Object.keys(PROVIDERS).join(", ")})`);
const defaultProvider = ai.defaultProvider ?? providers[0];
if (!providers.includes(defaultProvider)) fail("answers: ai.defaultProvider must be one of ai.providers");
const models = ai.models ?? {};
const appId = a.appId ?? `com.${owner.toLowerCase().replace(/[^a-z0-9]/g, "")}.${slug.replace(/-/g, "")}`;
if (!/^[A-Za-z][\w-]*(\.[A-Za-z0-9][\w-]*)+$/.test(appId)) fail("answers: appId must look like com.example.app");

const ui = a.ui ?? {};
// Every app offers Light, Dark and System default; ui.theme only picks what a new install starts with.
// "both" is the old name for "system".
const theme = ui.theme === "both" || ui.theme === undefined ? "system" : ui.theme;
if (!["system", "light", "dark"].includes(theme)) fail('answers: ui.theme must be "system", "light" or "dark"');
const LIGHT = { bg: "#f7f7f8", surface: "#ffffff", text: "#1c1c1f", muted: "#61616b", border: "#dcdce0", accent: "#3b5bdb", accentText: "#ffffff" };
const DARK = { bg: "#141417", surface: "#1d1d22", text: "#ececf1", muted: "#a0a0ab", border: "#2e2e36", accent: "#7b93ff", accentText: "#0d0d10" };
const light = { ...LIGHT, ...(ui.light ?? {}) };
const dark = { ...DARK, ...(ui.dark ?? {}) };
const cssValue = /^[#\w\s,.'"()%-]+$/;
for (const [k, v] of Object.entries({ ...prefix(light, "light."), ...prefix(dark, "dark."), fontSans: ui.fontSans ?? "", fontMono: ui.fontMono ?? "" }))
  if (v && !cssValue.test(v)) fail(`answers: ui.${k} isn't a plain CSS value: ${v}`);
function prefix(o, p) {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [p + k, v]));
}

// ---- Tokens and flags ----
const words = name.split(/\s+/).filter(Boolean);
const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const today = new Date();
const tokens = {
  APP_NAME: name,
  APP_SLUG: slug,
  APP_DESCRIPTION: description,
  OWNER: owner,
  OWNER_LOWER: owner.toLowerCase(),
  AUTHOR: author,
  COPYRIGHT_HOLDER: a.copyrightHolder ?? author,
  APP_ID: appId,
  YEAR: String(today.getFullYear()),
  DATE: today.toISOString().slice(0, 10),
  ARTIFACT: words.join("-").replace(/[^A-Za-z0-9-]/g, "") || slug,
  INITIALS: words.slice(0, 2).map((w) => w[0].toUpperCase()).join(""),
  LICENSE_ID: openSource ? "MIT" : "UNLICENSED",
  AUTO_UPDATE: String(isPublic),
  ASSISTANT: String(ai.assistant === true),
  ASSISTANT_GUIDE_NOTE: ai.assistant === true ? ", and is the Assistant's reference for answering questions" : "",
  DEFAULT_PROVIDER: defaultProvider,
  PROVIDER_NAMES: list(providers.map((p) => PROVIDERS[p].name)),
  MODEL_ANTHROPIC: models.anthropic ?? PROVIDERS.anthropic.model,
  MODEL_OPENAI: models.openai ?? PROVIDERS.openai.model,
  MODEL_OLLAMA: models.ollama ?? PROVIDERS.ollama.model,
  MODEL_CLAUDE_CODE: models["claude-code"] ?? PROVIDERS["claude-code"].model,
  MODEL_CLAUDE_CODE_LABEL: (models["claude-code"] ?? PROVIDERS["claude-code"].model) || "Claude Code's default",
  VISIBILITY_LABEL: isPublic ? (openSource ? "public and open source (MIT)" : "public, not open source (all rights reserved)") : "private",
  DEFAULT_THEME: theme,
  UI_THEME_LABEL: { system: "System default (follows the operating system)", light: "Light", dark: "Dark" }[theme],
  UI_FONT_SANS: ui.fontSans ?? 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  UI_FONT_MONO: ui.fontMono ?? 'ui-monospace, "Cascadia Code", Menlo, Consolas, monospace',
  UI_FONT_SIZE: ui.fontSize ?? "14px",
  UI_RADIUS: ui.radius ?? "6px",
  UI_SPACE: ui.space ?? (ui.density === "compact" ? "3px" : ui.density === "spacious" ? "5px" : "4px"),
  UI_DENSITY: ui.density ?? "comfortable",
  UI_MOTION: ui.motion ?? "150ms",
};
for (const [k, v] of Object.entries({ L: light, D: dark }))
  for (const [key, val] of Object.entries(v)) tokens[`UI_${k}_${key.replace(/[A-Z]/g, (c) => `_${c}`).toUpperCase()}`] = val;
for (const k of ["UI_FONT_SIZE", "UI_RADIUS", "UI_SPACE", "UI_MOTION", "UI_DENSITY"])
  if (!cssValue.test(tokens[k])) fail(`answers: ${k} isn't a plain CSS value: ${tokens[k]}`);

const flags = new Set([isPublic ? "public" : "private", ...(openSource ? ["openSource"] : []), ...(ai.assistant === true ? ["assistant"] : [])]);
for (const p of providers) flags.add(PROVIDERS[p].flag);

const test = (expr) =>
  expr
    .split("|")
    .map((s) => s.trim())
    .some((f) => (f.startsWith("!") ? !flags.has(f.slice(1)) : flags.has(f)));

// Whole files that exist only under a condition (paths relative to the template).
const FILE_CONDITIONS = {
  ".github/workflows/release-now.yml": "public",
  ".github/workflows/build.yml": "public",
  ".github/workflows/publish.yml": "public",
  ".github/workflows/pages.yml": "public",
  "site/index.html": "public",
  "site/style.css": "public",
  "SECURITY.md": "public",
  LICENSE: "openSource",
  "CONTRIBUTING.md": "openSource",
  "src/main/ai/anthropic.ts": "provider_anthropic",
  "src/main/ai/openai.ts": "provider_openai",
  "src/main/ai/ollama.ts": "provider_ollama",
  "src/main/ai/subscriptions.ts": "provider_claudeCode|provider_codex",
  "src/renderer/components/Assistant.tsx": "assistant",
};
// Stored without the dot so they don't act on this skill's own repo.
const RENAMES = { gitignore: ".gitignore", gitattributes: ".gitattributes" };
const BINARY = /\.(png|ico|icns|jpg|jpeg|gif|webp)$/i;

function render(text, file) {
  const outLines = [];
  const stack = [];
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    const open = /@@if ([^@]+)@@/.exec(line);
    if (open) {
      stack.push(test(open[1]));
      return;
    }
    if (/@@endif@@/.test(line)) {
      if (!stack.length) fail(`${file}:${i + 1}: @@endif@@ without @@if@@`);
      stack.pop();
      return;
    }
    if (stack.every(Boolean)) outLines.push(line);
  });
  if (stack.length) fail(`${file}: unclosed @@if@@`);
  return outLines.join("\n").replace(/@@([A-Z0-9_]+)@@/g, (_, k) => {
    if (!(k in tokens)) fail(`${file}: unknown token @@${k}@@`);
    return tokens[k];
  });
}

// ---- Write ----
if (fs.existsSync(out)) {
  const extra = fs.readdirSync(out).filter((f) => f !== ".git");
  if (extra.length) fail(`${out} isn't empty (${extra.slice(0, 5).join(", ")}${extra.length > 5 ? ", …" : ""})`);
}

const written = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const src = path.join(dir, e.name);
    const rel = path.relative(templateDir, src).replace(/\\/g, "/");
    if (e.isDirectory()) {
      walk(src);
      continue;
    }
    const cond = FILE_CONDITIONS[rel];
    if (cond && !test(cond)) continue;
    const destRel = path.posix.join(path.posix.dirname(rel), RENAMES[path.posix.basename(rel)] ?? path.posix.basename(rel));
    const dest = path.join(out, destRel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (BINARY.test(rel)) fs.copyFileSync(src, dest);
    else fs.writeFileSync(dest, render(fs.readFileSync(src, "utf8").replace(/\r\n/g, "\n"), rel));
    written.push(destRel);
  }
}
walk(templateDir);

const leftovers = written.filter((f) => !BINARY.test(f) && /@@/.test(fs.readFileSync(path.join(out, f), "utf8")));
if (leftovers.length) fail(`placeholders left in: ${leftovers.join(", ")}`);
const toFill = written.filter((f) => f.endsWith(".md") && fs.readFileSync(path.join(out, f), "utf8").includes("<!-- app-init:"));

console.log(`Scaffolded ${written.length} files for ${name} (${type}) into ${out}`);
console.log(`Flags: ${[...flags].sort().join(", ")}`);
if (toFill.length) console.log(`Fill the <!-- app-init: … --> sections in:\n${toFill.map((f) => `  ${f}`).join("\n")}`);
