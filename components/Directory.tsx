"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { Design } from "@/lib/types";
import Shot from "./Shot";

type F = { q: string; batch: string; theme: string; stack: string; font: string; visual: string; cta: string };
const EMPTY: F = { q: "", batch: "all", theme: "all", stack: "all", font: "all", visual: "all", cta: "all" };

const VISUAL_LABEL: Record<string, string> = {
  none: "Type only",
  "canvas (WebGL/animated)": "Canvas / WebGL",
  video: "Video",
  image: "Image / product",
  background_image: "Background image",
  embed: "Embed",
};

const GRID_SIZES = "(max-width: 520px) 100vw, (max-width: 860px) 50vw, (max-width: 1280px) 33vw, 25vw";

function Seg({ value, options, onChange, block, label }: { value: string; options: [string, string][]; onChange: (v: string) => void; block?: boolean; label?: string }) {
  return (
    <span className={block ? "seg seg-block" : "seg"} role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button type="button" key={v} className={value === v ? "on" : ""} onClick={() => onChange(v)}>{l}</button>
      ))}
    </span>
  );
}

function countBy(list: string[]) {
  const m = new Map<string, number>();
  list.forEach((x) => m.set(x, (m.get(x) ?? 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

export default function Directory({ designs, onOpen }: { designs: Design[]; onOpen: (slug: string) => void }) {
  const [f, setF] = useState<F>(EMPTY);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [sheet, setSheet] = useState(false);
  useEffect(() => setSlot(document.getElementById("filter-slot")), []);
  const set = (k: keyof F) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSheet(false); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [sheet]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 520px)");
    const onChange = () => { if (!mq.matches) setSheet(false); };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const stackOpts = useMemo(() => {
    const builders = countBy(designs.map((d) => d.stack.builder));
    const libs = countBy(designs.flatMap((d) => d.stack.signals));
    return { builders, libs };
  }, [designs]);
  const visualOpts = useMemo(() => countBy(designs.map((d) => d.hero.visual)), [designs]);
  const ctaOpts = useMemo(() => countBy(designs.map((d) => d.cta.type)), [designs]);

  const list = useMemo(() => {
    const terms = f.q.toLowerCase().split(/\s+/).filter(Boolean);
    return designs.filter((d) => {
      if (f.batch !== "all" && d.batch !== f.batch) return false;
      if (f.theme !== "all" && d.theme !== f.theme) return false;
      if (f.stack !== "all" && d.stack.builder !== f.stack && !d.stack.signals.includes(f.stack)) return false;
      if (f.font !== "all" && d.font_type !== f.font) return false;
      if (f.visual !== "all" && d.hero.visual !== f.visual) return false;
      if (f.cta !== "all" && d.cta.type !== f.cta) return false;
      if (terms.length) {
        const hay = [d.name, d.slug, d.one_liner, d.hero.headline, d.fonts.headline, d.fonts.body, d.stack.builder, ...d.tags].join(" ").toLowerCase();
        if (!terms.every((t) => hay.includes(t))) return false;
      }
      return true;
    });
  }, [designs, f]);

  const dirty = JSON.stringify(f) !== JSON.stringify(EMPTY);
  const nActive = [f.batch, f.theme, f.font, f.stack, f.visual, f.cta].filter((v) => v !== "all").length;

  const stackSelect = (id: string) => (
    <select id={id} aria-label="Stack" className={f.stack !== "all" ? "on" : ""} value={f.stack} onChange={(e) => set("stack")(e.target.value)}>
      <option value="all">Stack: all</option>
      <optgroup label="Builder">{stackOpts.builders.map(([v, n]) => <option key={v} value={v}>{v} ({n})</option>)}</optgroup>
      <optgroup label="Library">{stackOpts.libs.map(([v, n]) => <option key={v} value={v}>{v} ({n})</option>)}</optgroup>
    </select>
  );
  const visualSelect = (id: string) => (
    <select id={id} aria-label="Hero visual" className={f.visual !== "all" ? "on" : ""} value={f.visual} onChange={(e) => set("visual")(e.target.value)}>
      <option value="all">Hero visual: all</option>
      {visualOpts.map(([v, n]) => <option key={v} value={v}>{VISUAL_LABEL[v] ?? v} ({n})</option>)}
    </select>
  );
  const ctaSelect = (id: string) => (
    <select id={id} aria-label="CTA type" className={f.cta !== "all" ? "on" : ""} value={f.cta} onChange={(e) => set("cta")(e.target.value)}>
      <option value="all">CTA: all</option>
      {ctaOpts.map(([v, n]) => <option key={v} value={v}>{v} ({n})</option>)}
    </select>
  );

  const bars = (
    <>
      <div className="filters">
        <input type="search" placeholder="Search name, headline, font, tag" value={f.q} onChange={(e) => set("q")(e.target.value)} aria-label="Search" />
        <span className="fl">Batch <Seg label="Batch" value={f.batch} onChange={set("batch")} options={[["all", "All"], ["W26", "W26"], ["S26", "S26"]]} /></span>
        <span className="fl">Theme <Seg label="Theme" value={f.theme} onChange={set("theme")} options={[["all", "All"], ["light", "Light"], ["dark", "Dark"]]} /></span>
        <span className="fl">Font <Seg label="Font" value={f.font} onChange={set("font")} options={[["all", "All"], ["serif", "Serif"], ["sans", "Sans"]]} /></span>
        {stackSelect("stack-desktop")}
        {visualSelect("visual-desktop")}
        {ctaSelect("cta-desktop")}
        {dirty && <button type="button" className="reset" onClick={() => setF(EMPTY)}>Reset</button>}
        <span className="count"><b>{list.length}</b> of {designs.length}</span>
      </div>
      <div className="filters-mobile">
        <input type="search" placeholder="Search" value={f.q} onChange={(e) => set("q")(e.target.value)} aria-label="Search name, headline, font, tag" enterKeyHint="search" />
        <button type="button" className={"filter-btn" + (nActive ? " on" : "")} aria-expanded={sheet} aria-haspopup="dialog" onClick={() => setSheet(true)}>
          Filters{nActive ? ` · ${nActive}` : ""}
        </button>
        <span className="count" aria-label={`${list.length} of ${designs.length}`}><b>{list.length}</b>/{designs.length}</span>
      </div>
    </>
  );

  const sheetEl = (
    <div className="overlay" onClick={() => setSheet(false)}>
      <aside className="sheet" role="dialog" aria-modal="true" aria-label="Filters" onClick={(e) => e.stopPropagation()}>
        <div className="dhead">
          <h2>Filters</h2>
          <span className="count"><b>{list.length}</b> of {designs.length}</span>
          <button type="button" className="x" onClick={() => setSheet(false)} aria-label="Close filters">×</button>
        </div>
        <div className="sheet-body">
          <div className="field">
            <span>Batch</span>
            <Seg block label="Batch" value={f.batch} onChange={set("batch")} options={[["all", "All"], ["W26", "W26"], ["S26", "S26"]]} />
          </div>
          <div className="field">
            <span>Theme</span>
            <Seg block label="Theme" value={f.theme} onChange={set("theme")} options={[["all", "All"], ["light", "Light"], ["dark", "Dark"]]} />
          </div>
          <div className="field">
            <span>Font</span>
            <Seg block label="Font" value={f.font} onChange={set("font")} options={[["all", "All"], ["serif", "Serif"], ["sans", "Sans"]]} />
          </div>
          <div className="field">
            <span>Stack</span>
            {stackSelect("stack-mobile")}
          </div>
          <div className="field">
            <span>Hero visual</span>
            {visualSelect("visual-mobile")}
          </div>
          <div className="field">
            <span>CTA</span>
            {ctaSelect("cta-mobile")}
          </div>
        </div>
        <div className="sheet-bar">
          {dirty ? <button type="button" className="reset" onClick={() => setF(EMPTY)}>Reset</button> : <span />}
          <button type="button" className="run" onClick={() => setSheet(false)}>Show {list.length}</button>
        </div>
      </aside>
    </div>
  );

  return (
    <>
      {slot ? createPortal(bars, slot) : bars}
      {sheet ? createPortal(sheetEl, document.body) : null}
      {list.length === 0 ? (
        <div className="empty">No sites match these filters.</div>
      ) : (
        <div className="grid">
          {list.map((d, i) => (
            <button type="button" key={d.slug} className="card" onClick={() => onOpen(d.slug)} title={d.one_liner}>
              <Shot
                className="shot"
                src={d.screenshot}
                alt={`${d.name} landing page`}
                sizes={GRID_SIZES}
                priority={i === 0}
                loading={i < 4 ? "eager" : "lazy"}
              />
              <span className="cap">
                <span className="n">{d.name}</span>
                <span className="badge">{d.batch}</span>
                <span className="m">{d.theme} · {d.stack.builder}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
