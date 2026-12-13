import designsJson from "@/data/designs.json";
import statsJson from "@/data/stats.json";
import type { Design } from "./types";

export const designs = designsJson as unknown as Design[];
export const stats = statsJson as Record<string, unknown>;

export const bySlug = new Map(designs.map((d) => [d.slug, d]));

export type Filters = {
  batch?: string | null;
  theme?: string | null;
  stack?: string | null;
  font?: string | null;
  cta?: string | null;
  hero_visual?: string | null;
  has_yc_badge?: string | boolean | null;
  q?: string | null;
};

const CTA_ALIASES: Record<string, string> = {
  demo: "Demo / talk to sales",
  sales: "Demo / talk to sales",
  "self-serve": "Self-serve (get started / try)",
  selfserve: "Self-serve (get started / try)",
  signup: "Self-serve (get started / try)",
  waitlist: "Waitlist / request access",
  learn: "Learn / explore",
  download: "Download / buy",
  buy: "Download / buy",
  other: "Other",
  none: "No CTA detected",
};

const lc = (s: unknown) => String(s ?? "").toLowerCase().trim();

export function ctaLabel(v: string): string {
  return CTA_ALIASES[lc(v)] ?? v;
}

export function matches(d: Design, f: Filters): boolean {
  if (f.batch && lc(f.batch) !== "all" && lc(d.batch) !== lc(f.batch)) return false;
  if (f.theme && lc(f.theme) !== "all" && d.theme !== lc(f.theme)) return false;
  if (f.stack && lc(f.stack) !== "all") {
    const s = lc(f.stack);
    const hay = [d.stack.builder, ...d.stack.signals].map(lc);
    if (!hay.some((h) => h === s || h.includes(s))) return false;
  }
  if (f.font && lc(f.font) !== "all") {
    const s = lc(f.font);
    if (s === "serif" || s === "sans") {
      if (d.font_type !== s) return false;
    } else {
      const hay = [d.fonts.headline, d.fonts.body, d.fonts.nav].map(lc);
      if (!hay.some((h) => h.includes(s))) return false;
    }
  }
  if (f.cta && lc(f.cta) !== "all") {
    const want = lc(ctaLabel(f.cta));
    if (lc(d.cta.type) !== want && !lc(d.cta.type).includes(want) && !lc(d.cta.text).includes(lc(f.cta))) return false;
  }
  if (f.hero_visual && lc(f.hero_visual) !== "all") {
    const s = lc(f.hero_visual);
    if (!lc(d.hero.visual).startsWith(s)) return false;
  }
  if (f.has_yc_badge !== undefined && f.has_yc_badge !== null && f.has_yc_badge !== "" && lc(f.has_yc_badge) !== "all") {
    const want = f.has_yc_badge === true || ["true", "1", "yes"].includes(lc(f.has_yc_badge));
    if (d.yc_badge !== want) return false;
  }
  if (f.q) {
    const terms = lc(f.q).split(/\s+/).filter(Boolean);
    const hay = lc([d.name, d.slug, d.one_liner, d.hero.headline, d.page_title, ...d.tags, ...d.industries, d.fonts.headline, d.fonts.body, d.stack.builder].join(" "));
    if (!terms.every((t) => hay.includes(t))) return false;
  }
  return true;
}

export function filterDesigns(f: Filters): Design[] {
  return designs.filter((d) => matches(d, f));
}

export function withAbsolute(d: Design, origin: string) {
  return { ...d, screenshot_url: origin + d.screenshot };
}

export function compact(d: Design, origin: string) {
  return {
    slug: d.slug,
    name: d.name,
    batch: d.batch,
    one_liner: d.one_liner,
    website: d.website,
    screenshot_url: origin + d.screenshot,
    theme: d.theme,
    palette: d.palette,
    fonts: { headline: d.fonts.headline, body: d.fonts.body, type: d.font_type, headline_size_px: d.fonts.headline_size_px, headline_weight: d.fonts.headline_weight },
    hero: { headline: d.hero.headline, visual: d.hero.visual, align: d.hero.align },
    cta: { text: d.cta.text, type: d.cta.type, color: d.cta.color, shape: d.cta.shape },
    stack: d.stack,
    yc_badge: d.yc_badge,
  };
}

export function originOf(req: Request): string {
  const h = req.headers;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  if (host) return `${proto}://${host}`;
  return new URL(req.url).origin;
}

export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, Mcp-Protocol-Version",
};
