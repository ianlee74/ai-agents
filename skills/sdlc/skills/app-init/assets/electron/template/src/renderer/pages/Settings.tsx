import { useCallback, useEffect, useState } from "react";
import type { AiSettings, ProviderId, ProviderStatus } from "../../shared/ai.js";
import type { AppInfo, Theme, UpdateState } from "../../shared/ipc.js";
import { SETTINGS_SECTIONS } from "../../shared/ui.js";
import { api } from "../api.js";

const label = (id: (typeof SETTINGS_SECTIONS)[number]["id"]) => SETTINGS_SECTIONS.find((s) => s.id === id)!.label;

export function Settings() {
  return (
    <>
      <h1>Settings</h1>
      <Appearance />
      <AiProviders />
      <Updates />
      <About />
    </>
  );
}

const THEME_LABELS: Record<Theme, string> = { system: "System default", light: "Light", dark: "Dark" };

function Appearance() {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    void api.call("app:theme", undefined).then(setTheme);
  }, []);
  const choose = async (t: Theme) => {
    setTheme(t);
    await api.call("app:set-theme", { theme: t });
  };
  return (
    <section className="section" aria-labelledby="appearance-heading">
      <h2 id="appearance-heading">{label("appearance")}</h2>
      {theme && (
        <div className="row">
          <label htmlFor="theme">Theme</label>
          <select id="theme" value={theme} onChange={(e) => void choose(e.target.value as Theme)}>
            {(Object.keys(THEME_LABELS) as Theme[]).map((t) => (
              <option key={t} value={t}>
                {THEME_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
      )}
    </section>
  );
}

function AiProviders() {
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [settings, setSettings] = useState<AiSettings | null>(null);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    setProviders(await api.call("ai:status", undefined));
    setSettings(await api.call("ai:settings", undefined));
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const run = async (fn: () => Promise<unknown>) => {
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message.replace(/^Error invoking remote method '[^']+': (Error: )?/, ""));
    }
    await refresh();
  };
  return (
    <section className="section" aria-labelledby="ai-heading">
      <h2 id="ai-heading">{label("ai")}</h2>
      {settings && (
        <div className="row">
          <label htmlFor="default-provider">Default provider</label>
          <select
            id="default-provider"
            value={settings.defaultProvider}
            onChange={(e) => void run(() => api.call("ai:set-default", { provider: e.target.value as ProviderId }))}
          >
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {providers.map((p) => (
        <ProviderRow key={p.id} p={p} run={run} />
      ))}
    </section>
  );
}

function ProviderRow({ p, run }: { p: ProviderStatus; run: (fn: () => Promise<unknown>) => Promise<void> }) {
  const [key, setKey] = useState("");
  const [model, setModel] = useState(p.defaultModel);
  const [url, setUrl] = useState(p.url ?? "");
  useEffect(() => setModel(p.defaultModel), [p.defaultModel]);
  return (
    <div className="provider">
      <div className="row">
        <input
          type="checkbox"
          id={`on-${p.id}`}
          checked={p.enabled}
          onChange={(e) => void run(() => api.call("ai:set-enabled", { provider: p.id, enabled: e.target.checked }))}
        />
        <label htmlFor={`on-${p.id}`}>
          <strong>{p.name}</strong>
        </label>
        <span className="muted">{p.configured ? "Ready" : "Not set up"}</span>
      </div>
      {p.note && <p className="muted">{p.note}</p>}
      {p.kind === "api" && (
        <div className="row">
          <input
            type="password"
            aria-label={`${p.name} key`}
            placeholder={p.keyHint ? `Saved key ${p.keyHint}` : "API key"}
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
          <button className="primary" disabled={!key} onClick={() => void run(() => api.call("ai:set-key", { provider: p.id, key })).then(() => setKey(""))}>
            Save key
          </button>
          {p.keyHint && <button onClick={() => void run(() => api.call("ai:set-key", { provider: p.id, key: null }))}>Remove key</button>}
        </div>
      )}
      {p.kind === "local" && (
        <div className="row">
          <input aria-label="Server address" value={url} onChange={(e) => setUrl(e.target.value)} />
          <button onClick={() => void run(() => api.call("ai:set-ollama-url", { url }))}>Save address</button>
        </div>
      )}
      <div className="row">
        <label htmlFor={`model-${p.id}`}>Model</label>
        <input id={`model-${p.id}`} value={model} placeholder="Provider default" onChange={(e) => setModel(e.target.value)} />
        <button disabled={model === p.defaultModel} onClick={() => void run(() => api.call("ai:set-model", { provider: p.id, model }))}>
          Save model
        </button>
      </div>
    </div>
  );
}

function describe(s: UpdateState): string {
  switch (s.status) {
    case "off":
      return s.reason;
    case "idle":
      return s.checkedAt ? `Up to date (checked ${new Date(s.checkedAt).toLocaleString()}).` : "Up to date.";
    case "checking":
      return "Checking…";
    case "available":
      return `Version ${s.version} is available.`;
    case "downloading":
      return `Downloading version ${s.version}: ${s.percent}%`;
    case "ready":
      return `Version ${s.version} is ready. It installs when you quit, or now.`;
    case "error":
      return `Couldn't check for updates: ${s.message}`;
  }
}

function Updates() {
  const [state, setState] = useState<UpdateState>({ status: "idle" });
  useEffect(() => {
    void api.call("update:state", undefined).then(setState);
    return api.on("update:state", setState);
  }, []);
  return (
    <section className="section" aria-labelledby="updates-heading">
      <h2 id="updates-heading">{label("updates")}</h2>
      <p>{describe(state)}</p>
      <div className="row">
        <button disabled={state.status === "off" || state.status === "checking"} onClick={() => void api.call("update:check", undefined).then(setState)}>
          Check for updates
        </button>
        {state.status === "available" && state.downloadUrl && (
          <button className="primary" onClick={() => void api.call("update:install", undefined)}>
            Download update
          </button>
        )}
        {state.status === "ready" && (
          <button className="primary" onClick={() => void api.call("update:install", undefined)}>
            Restart and update
          </button>
        )}
      </div>
    </section>
  );
}

function About() {
  const [info, setInfo] = useState<AppInfo | null>(null);
  useEffect(() => {
    void api.call("app:info", undefined).then(setInfo);
  }, []);
  return (
    <section className="section" aria-labelledby="about-heading">
      <h2 id="about-heading">{label("about")}</h2>
      {info && (
        <p>
          {info.name} {info.packaged ? info.version : "(development build)"} on {info.platform}
        </p>
      )}
    </section>
  );
}
