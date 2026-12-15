"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { Design } from "@/lib/types";
import { thumbSrc } from "@/lib/thumb";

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

function Seg({ value, options, onChange }: { value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <span className="seg">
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
    const prevOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
    document.body.style.overflow = "hidden";
    const background = [...document.body.children].filter((el) => !el.classList.contains("sheet-overlay"));
    background.forEach((el) => el.setAttribute("inert", ""));
    const dialog = document.getElementById("filters-sheet");
    dialog?.querySelector<HTMLElement>("button, [href], input, select, textarea")?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSheet(false); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      background.forEach((el) => el.removeAttribute("inert"));
      window.removeEventListener("keydown", onKey);
      previouslyFocused?.focus();
    };
  }, [sheet]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 861px)");
    const on = () => { if (mq.matches) setSheet(false); };
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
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
  const activeN = [f.batch, f.theme, f.stack, f.font, f.visual, f.cta].filter((v) => v !== "all").length;

  const fields = (
    <>
      <span className="fl"><span className="fl-l">Batch</span> <Seg value={f.batch} onChange={set("batch")} options={[["all", "All"], ["W26", "W26"], ["S26", "S26"]]} /></span>
      <span className="fl"><span className="fl-l">Theme</span> <Seg value={f.theme} onChange={set("theme")} options={[["all", "All"], ["light", "Light"], ["dark", "Dark"]]} /></span>
      <span className="fl"><span className="fl-l">Font</span> <Seg value={f.font} onChange={set("font")} options={[["all", "All"], ["serif", "Serif"], ["sans", "Sans"]]} /></span>
      <select aria-label="Stack" className={f.stack !== "all" ? "on" : ""} value={f.stack} onChange={(e) => set("stack")(e.target.value)}>
        <option value="all">Stack: all</option>
        <optgroup label="Builder">{stackOpts.builders.map(([v, n]) => <option key={v} value={v}>{v} ({n})</option>)}</optgroup>
        <optgroup label="Library">{stackOpts.libs.map(([v, n]) => <option key={v} value={v}>{v} ({n})</option>)}</optgroup>
      </select>
      <select aria-label="Hero visual" className={f.visual !== "all" ? "on" : ""} value={f.visual} onChange={(e) => set("visual")(e.target.value)}>
        <option value="all">Hero visual: all</option>
        {visualOpts.map(([v, n]) => <option key={v} value={v}>{VISUAL_LABEL[v] ?? v} ({n})</option>)}
      </select>
      <select aria-label="CTA type" className={f.cta !== "all" ? "on" : ""} value={f.cta} onChange={(e) => set("cta")(e.target.value)}>
        <option value="all">CTA: all</option>
        {ctaOpts.map(([v, n]) => <option key={v} value={v}>{v} ({n})</option>)}
      </select>
    </>
  );

  const bar = (
    <div className="filters">
      <input type="search" placeholder="Search name, headline, font, tag" value={f.q} onChange={(e) => set("q")(e.target.value)} aria-label="Search" enterKeyHint="search" />
      <button type="button" className={"filter-btn" + (activeN ? " on" : "")} aria-expanded={sheet} aria-controls="filters-sheet" onClick={() => setSheet(true)}>
        Filters{activeN ? ` ${activeN}` : ""}
      </button>
      {!sheet && (
        <div className="filter-row">
          {fields}
          {dirty && <button type="button" className="reset" onClick={() => setF(EMPTY)}>Reset</button>}
        </div>
      )}
      <span className="count" aria-live="polite"><b>{list.length}</b> of {designs.length}</span>
    </div>
  );

  const sheetEl = sheet ? (
    <div className="sheet-overlay" onClick={() => setSheet(false)}>
      <div className="sheet" id="filters-sheet" role="dialog" aria-modal="true" aria-label="Filters" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => {
        if (e.key !== "Tab") return;
        const items = [...e.currentTarget.querySelectorAll<HTMLElement>("button, [href], input, select, textarea")].filter((el) => !el.hasAttribute("disabled"));
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }}>
        <div className="sheet-head">
          <strong>Filters</strong>
          <button type="button" className="x" onClick={() => setSheet(false)} aria-label="Close filters">×</button>
        </div>
        {fields}
        <div className="sheet-actions">
          <button type="button" className="reset" onClick={() => setF(EMPTY)} disabled={!dirty}>Reset</button>
          <button type="button" className="run" onClick={() => setSheet(false)}>Show {list.length}</button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      {slot ? createPortal(bar, slot) : bar}
      {sheetEl && createPortal(sheetEl, document.body)}
      {list.length === 0 ? (
        <div className="empty">No sites match these filters.</div>
      ) : (
        <div className="grid">
          {list.map((d, i) => (
            <button type="button" key={d.slug} className="card" onClick={() => onOpen(d.slug)} title={d.one_liner}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="shot"
                src={d.screenshot}
                srcSet={`${thumbSrc(d.screenshot)} 800w, ${d.screenshot} 1200w`}
                sizes="(max-width: 860px) 50vw, (max-width: 1280px) 33vw, 25vw"
                alt={`${d.name} landing page`}
                width={1200}
                height={750}
                loading={i < 4 ? "eager" : "lazy"}
                decoding={i === 0 ? "auto" : "async"}
                fetchPriority={i === 0 ? "high" : "auto"}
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
