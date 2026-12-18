import { useState, type FormEvent } from "react";
import type { Message } from "../../shared/ai.js";
import { api } from "../api.js";

/** The Assistant panel: answers questions about the app from the user guide, with the default provider. */
export function Assistant({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    const next: Message[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setDraft("");
    setBusy(true);
    setError("");
    try {
      const r = await api.call("assistant:ask", { messages: next });
      setMessages([...next, { role: "assistant", content: r.text }]);
    } catch (err) {
      setError((err as Error).message.replace(/^Error invoking remote method '[^']+': (Error: )?/, ""));
    } finally {
      setBusy(false);
    }
  };

  return (
    <aside className="assistant" aria-label="Assistant">
      <div className="row" style={{ padding: "var(--space-3)", justifyContent: "space-between" }}>
        <strong>Assistant</strong>
        <button onClick={onClose} aria-label="Close the Assistant">
          Close
        </button>
      </div>
      <div className="assistant-log" aria-live="polite">
        {messages.length === 0 && <p className="muted">Ask how to do something in this app.</p>}
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            {m.content}
          </div>
        ))}
        {busy && <p className="muted">Thinking…</p>}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
      <form onSubmit={(e) => void send(e)}>
        <textarea rows={2} aria-label="Question" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button className="primary" type="submit" disabled={busy || !draft.trim()}>
          Ask
        </button>
      </form>
    </aside>
  );
}
