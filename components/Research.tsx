"use client";

import type { Design } from "@/lib/types";
import type { rules as RulesT } from "@/lib/rules";
import { thumbSrc } from "@/lib/thumb";

type Row = [string, number, number];

function Bars({ title, rows, note, max }: { title: string; rows: Row[]; note?: string; max?: number }) {
  const top = max ?? Math.max(...rows.map((r) => r[2]));
  return (
    <div className="chart">
      <h3>{title}</h3>
      {rows.map((r, i) => (
        <div className={"brow" + (i === 0 ? " hi" : "")} key={r[0]}>
          <span className="l" title={r[0]}>{r[0]}</span>
          <span className="t"><span className="f" style={{ display: "block", width: `${(r[2] / top) * 100}%` }} /></span>
          <span className="v">{r[2].toFixed(1)}% · {r[1]}</span>
        </div>
      ))}
      {note && <div className="note">{note}</div>}
    </div>
  );
}

const pair = (v: unknown): [number, number] => (Array.isArray(v) ? [Number(v[0]), Number(v[1])] : [0, 0]);

export default function Research({ stats, rules, bySlug, onOpen }: { stats: Record<string, unknown>; rules: typeof RulesT; bySlug: Map<string, Design>; onOpen: (slug: string) => void }) {
  const s = stats as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const libs = Object.entries(s.libs as Record<string, [number, number]>)
    .map(([k, v]) => [({ tailwind: "Tailwind", radix: "Radix", gsap: "GSAP", framerMotion: "Framer Motion", webgl3d: "Three.js / WebGL", lottie: "Lottie", lenis: "Lenis" } as Record<string, string>)[k] ?? k, v[0], v[1]] as Row)
    .sort((a, b) => b[1] - a[1]);
  const yc: Row[] = [
    ["Social-proof wording", ...pair(s.social_proof_text)],
    ["Mentions Y Combinator", ...pair(s.yc)],
    ["YC badge above the fold", ...pair(s.yc_first_view)],
    ["Logo strip", ...pair(s.logo_strip)],
    ["Pricing in nav", ...pair(s.pricing_nav)],
    ["Email field in hero", ...pair(s.hero_email_input)],
  ];
  const visualLabel: Record<string, string> = { none: "Type only", "canvas (WebGL/animated)": "Canvas / WebGL", video: "Video", image: "Image / product", background_image: "Background image", embed: "Embed" };

  return (
    <div className="page">
      <h1>What 409 YC 2026 landing pages have in common</h1>
      <p className="lede">Every Winter 2026 and Summer 2026 company in the YC directory (423), captured in headless Chrome at 1440×900 on 13 Dec 2026. 409 loaded as real pages. 13 failed and 1 had no website. Percentages are of the 409.</p>
      <div className="kpis">
        <div className="kpi"><b>60.9%</b><span>light theme</span></div>
        <div className="kpi"><b>46.7%</b><span>built on Next.js</span></div>
        <div className="kpi"><b>6 words</b><span>median headline</span></div>
        <div className="kpi"><b>14.9%</b><span>show real product UI in the hero</span></div>
      </div>

      <h2>The numbers</h2>
      <div className="charts">
        <Bars title="Theme" rows={s.theme} note={`W26 ${s.theme_by_batch.W26[0][2]}% light, S26 ${s.theme_by_batch.S26[0][2]}% light.`} />
        <Bars title="Builder / framework" rows={s.builder} note="Other/custom means no framework fingerprint was found." />
        <Bars title="Fonts used anywhere (top 10)" rows={(s.fonts_any as Row[]).slice(0, 10)} note="53% use Inter, Geist or the system stack. 14.4% (59) set the headline in a serif." />
        <Bars title="Headline font (top 10)" rows={(s.head_fonts as Row[]).slice(0, 10)} />
        <Bars title="Hero visual" rows={(s.hero_visual as Row[]).map((r) => [visualLabel[r[0]] ?? r[0], r[1], r[2]] as Row)} />
        <Bars title="Primary CTA intent" rows={s.cta_type} note={'"Book a demo" alone is the hero CTA on 52 sites and the header CTA on 52.'} />
        <Bars title="Libraries" rows={libs} />
        <Bars title="Trust and conversion" rows={yc} max={100} />
        <Bars title="CTA color" rows={(s.cta_hue as Row[]).slice(0, 8)} />
        <Bars title="Headline alignment" rows={s.hero_align} note={`Median H1 ${s.hero_size.median}px, ${s.tight_tracking[1]}% with negative tracking.`} />
      </div>

      <h2>The general rules</h2>
      <ol className="rules">
        {rules.general_rules.map((r) => (
          <li key={r.rule}><span>{r.rule}</span><span className="e">{r.evidence}</span></li>
        ))}
      </ol>

      <h2>Strongest takeaways</h2>
      {rules.takeaways.map((t) => (
        <div className="take" key={t.takeaway}>
          <h3>{t.takeaway}</h3>
          <p>{t.why}</p>
          <div className="ex">
            {t.examples.map((e) => {
              const d = bySlug.get(e.slug);
              if (!d) return null;
              return (
                <button key={e.slug} onClick={() => onOpen(e.slug)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumbSrc(d.screenshot)} srcSet={`${thumbSrc(d.screenshot)} 800w, ${d.screenshot} 1200w`} sizes="(max-width: 560px) 100vw, (max-width: 760px) 50vw, 33vw" alt={`${d.name} hero`} width={800} height={500} loading="lazy" decoding="async" />
                  <span className="c"><b>{e.name} <span className="badge">{d.batch}</span></b><span>{e.note}</span></span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <h2>Clichés to avoid</h2>
      <ul className="cliches">
        {rules.cliches_to_avoid.map((c) => <li key={c}>{c}</li>)}
      </ul>

      <h2>Method and limits</h2>
      <p className="lede">{rules.limitations} The Serif/Sans filter in the directory uses a font-name match on the headline font, so it counts a few more serif sites (72) than the 59 in the original analysis. The full write-up is in <a href="/llms-full.txt">llms-full.txt</a>.</p>
    </div>
  );
}
