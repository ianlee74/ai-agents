import { marked } from "marked";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { api } from "../api.js";

/** GitHub-style heading ids, matching the links the guide uses (and test/docs.ts checks). */
function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/\s/g, "-");
}

/** Help: the user guide (docs/USER-GUIDE.md), rendered. The guide is the app's own trusted file. */
export function Help() {
  const [html, setHtml] = useState("");
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    void api.call("app:guide", undefined).then((md) => setHtml(marked.parse(md, { async: false })));
  }, []);
  useEffect(() => {
    const seen = new Map<string, number>();
    ref.current?.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((h) => {
      const base = slug(h.textContent ?? "");
      const n = seen.get(base) ?? 0;
      seen.set(base, n + 1);
      h.id = n ? `${base}-${n}` : base;
    });
  }, [html]);
  // Links within the guide scroll to their heading; web links open in the browser (main process).
  const onClick = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    const href = a?.getAttribute("href");
    if (!href) return;
    e.preventDefault();
    if (href.startsWith("#")) document.getElementById(decodeURIComponent(href.slice(1)))?.scrollIntoView({ behavior: "smooth" });
    else if (/^https:\/\//i.test(href)) void api.call("app:open-external", { url: href });
  };
  return <article ref={ref} className="guide" onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />;
}
