"use client";

import { useEffect, useState } from "react";
import type { Design } from "@/lib/types";
import { thumbSrc } from "@/lib/thumb";
import Code, { copy } from "./Code";

export default function Drawer({ d, onClose }: { d: Design; onClose: () => void }) {
  const [copied, setCopied] = useState<string | null>(null);
  const [view, setView] = useState<"json" | "mcp" | "rest">("json");
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = prevOverflow; };
  }, [onClose]);

  const json = JSON.stringify({ ...d, screenshot_url: origin + d.screenshot }, null, 2);
  const mcp = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_design", arguments: { slug: d.slug } } }, null, 2);
  const rest = `curl "${origin}/api/companies?q=${encodeURIComponent(d.slug)}&limit=1"\n\ncurl -X POST ${origin}/api/mcp \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_design", arguments: { slug: d.slug } } })}'`;

  const row = (k: string, v: React.ReactNode) => (<><div className="k">{k}</div><div>{v || "—"}</div></>);

  return (
    <div className="overlay" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={d.name}>
        <div className="dhead">
          <div className="dtitle">
            <h2>{d.name}</h2>
            <span className="badge">{d.batch}</span>
          </div>
          <button type="button" className="x" onClick={onClose} aria-label="Close">×</button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="dshot"
          src={d.screenshot}
          srcSet={`${thumbSrc(d.screenshot)} 800w, ${d.screenshot} 1200w`}
          sizes="(max-width: 860px) 100vw, 860px"
          alt={`${d.name} hero`}
          width={1200}
          height={750}
          decoding="async"
        />
        <div className="dbody">
          <p className="oneliner">{d.one_liner}</p>
          <div className="links">
            <a href={d.website} target="_blank" rel="noreferrer">{d.website.replace(/^https?:\/\//, "").replace(/\/$/, "")} ↗</a>
            <a href={d.yc_url} target="_blank" rel="noreferrer">YC profile ↗</a>
            <a href={d.screenshot} target="_blank" rel="noreferrer">Full screenshot ↗</a>
          </div>
          <div>
            <h3>Palette</h3>
            <div className="sw">
              {d.palette.map((h) => (
                <button key={h} className={"swatch" + (copied === h ? " copied" : "")} onClick={() => { copy(h); setCopied(h); setTimeout(() => setCopied(null), 1000); }} title="Copy hex">
                  <i style={{ background: h }} />{copied === h ? "Copied" : h}
                </button>
              ))}
            </div>
          </div>
          <div className="kv">
            {row("Hero headline", d.hero.headline)}
            {row("Primary CTA", d.cta.text ? <>{d.cta.text} <span style={{ color: "#666" }}>· {d.cta.type}{d.cta.background ? " · " : ""}</span>{d.cta.background && <span className="mono">{d.cta.background}</span>}</> : d.cta.type)}
            {row("Header CTA", d.cta.header_text)}
            {row("Headline font", d.fonts.headline && <span className="mono">{d.fonts.headline} · {d.fonts.headline_size_px}px / {d.fonts.headline_weight}{d.fonts.tight_tracking ? " · tight tracking" : ""} · {d.font_type}</span>)}
            {row("Body font", d.fonts.body && <span className="mono">{d.fonts.body}</span>)}
            {row("Theme", d.theme)}
            {row("Hero visual", `${d.hero.visual} · ${d.hero.align ?? "?"} aligned · ${d.hero.words ?? "?"} words`)}
            {row("Stack", <span className="tags"><span className="tag">{d.stack.builder}</span>{d.stack.signals.map((s) => <span className="tag" key={s}>{s}</span>)}</span>)}
            {row("Trust", [d.yc_badge && (d.yc_badge_first_view ? "YC badge above the fold" : "Mentions YC"), d.logo_strip && "logo strip", d.pricing_in_nav && "pricing in nav"].filter(Boolean).join(" · "))}
            {row("Nav", d.nav.links.join(" · "))}
            {row("Page", d.page.height_px ? `${d.page.height_px.toLocaleString("en")} px tall · ${d.page.word_count ?? "?"} words` : null)}
            {row("Tags", d.tags.join(", "))}
          </div>
          <div>
            <div className="codetabs">
              <button className={view === "json" ? "on" : ""} onClick={() => setView("json")}>JSON</button>
              <button className={view === "mcp" ? "on" : ""} onClick={() => setView("mcp")}>MCP call</button>
              <button className={view === "rest" ? "on" : ""} onClick={() => setView("rest")}>curl</button>
            </div>
            <Code text={view === "json" ? json : view === "mcp" ? mcp : rest} />
          </div>
        </div>
      </aside>
    </div>
  );
}
