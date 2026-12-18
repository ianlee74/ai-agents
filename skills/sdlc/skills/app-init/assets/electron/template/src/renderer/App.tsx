import { useState } from "react";
import { APP } from "../shared/app.js";
import { PAGES, type PageId } from "../shared/ui.js";
@@if assistant@@
import { Assistant } from "./components/Assistant.js";
@@endif@@
import { Help } from "./pages/Help.js";
import { Home } from "./pages/Home.js";
import { Settings } from "./pages/Settings.js";

export function App() {
  const [page, setPage] = useState<PageId>("home");
@@if assistant@@
  const [assistantOpen, setAssistantOpen] = useState(false);
@@endif@@
  return (
    <div className="shell">
      <nav className="nav" aria-label="Main">
        <div className="nav-title">{APP.name}</div>
        {PAGES.map((p) => (
          <button key={p.id} aria-current={page === p.id ? "page" : undefined} onClick={() => setPage(p.id)}>
            {p.label}
          </button>
        ))}
@@if assistant@@
        <div style={{ flex: 1 }} />
        <button aria-pressed={assistantOpen} onClick={() => setAssistantOpen((o) => !o)}>
          Assistant
        </button>
@@endif@@
      </nav>
      <main className="page">
        {page === "home" && <Home />}
        {page === "settings" && <Settings />}
        {page === "help" && <Help />}
      </main>
@@if assistant@@
      {assistantOpen ? <Assistant onClose={() => setAssistantOpen(false)} /> : <div />}
@@endif@@
@@if !assistant@@
      <div />
@@endif@@
    </div>
  );
}
