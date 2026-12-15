"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Design } from "@/lib/types";
import type { rules as RulesT } from "@/lib/rules";
import Directory from "./Directory";
import Drawer from "./Drawer";
import Research from "./Research";
import Agents from "./Agents";

type Tab = "directory" | "research" | "agents";
const TABS: { id: Tab; label: string }[] = [
  { id: "directory", label: "Directory" },
  { id: "research", label: "Research" },
  { id: "agents", label: "Agents & MCP" },
];

export default function App({ designs, stats, rules }: { designs: Design[]; stats: Record<string, unknown>; rules: typeof RulesT }) {
  const [tab, setTab] = useState<Tab>("directory");
  const [open, setOpen] = useState<string | null>(null);
  const bySlug = useMemo(() => new Map(designs.map((d) => [d.slug, d])), [designs]);

  const readHash = useCallback(() => {
    const h = decodeURIComponent(window.location.hash.slice(1));
    if (h.startsWith("site/")) {
      setOpen(h.slice(5));
    } else {
      setOpen(null);
      if (h === "research" || h === "agents") setTab(h);
      else if (h === "" || h === "directory") setTab("directory");
    }
  }, []);

  useEffect(() => {
    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, [readHash]);

  const go = (t: Tab) => {
    setTab(t);
    history.replaceState(null, "", t === "directory" ? window.location.pathname : "#" + t);
    window.scrollTo({ top: 0 });
  };
  const openSite = (slug: string) => {
    setOpen(slug);
    history.replaceState(null, "", "#site/" + slug);
  };
  const close = () => {
    setOpen(null);
    history.replaceState(null, "", tab === "directory" ? window.location.pathname : "#" + tab);
  };

  const current = open ? bySlug.get(open) ?? null : null;

  return (
    <>
      <header className="top">
        <div className="bar">
          <div className="brand"><span className="y">Y</span><span className="brand-t">YC 2026 Design Index</span></div>
          <nav className="tabs" aria-label="Sections">
            {TABS.map((t) => (
              <button type="button" key={t.id} className={"tab" + (tab === t.id ? " on" : "")} onClick={() => go(t.id)}>{t.label}</button>
            ))}
          </nav>
          <div className="meta">
            409 landing pages · W26 + S26 ·{" "}
            <a href="https://github.com/glebstarchikov/yc-2026-design-index" target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>
        {tab === "directory" && <div id="filter-slot" />}
      </header>
      <main>
        {tab === "directory" && <Directory designs={designs} onOpen={openSite} />}
        {tab === "research" && <Research stats={stats} rules={rules} bySlug={bySlug} onOpen={openSite} />}
        {tab === "agents" && <Agents />}
      </main>
      <footer className="foot">
        <span>Screenshots captured 13 Dec 2026 at 1440×900. Labels come from DOM heuristics; treat percentages as approximate.</span>
        <span>Screenshots and trademarks belong to their companies. Not affiliated with Y Combinator.</span>
        <a className="gh" href="https://github.com/glebstarchikov/yc-2026-design-index" target="_blank" rel="noreferrer">GitHub</a>
      </footer>
      {current && <Drawer d={current} onClose={close} />}
    </>
  );
}
