import { bySlug, compact, designs, filterDesigns, stats, withAbsolute } from "./data";
import { rules } from "./rules";

export const SERVER_INFO = { name: "yc-2026-design-index", title: "YC 2026 Design Index", version: "1.0.0" };
export const SUPPORTED_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
export const INSTRUCTIONS =
  "Landing-page design data for 409 Y Combinator Winter 2026 (W26) and Summer 2026 (S26) startups: screenshots, palettes, fonts, hero copy, CTAs and stack signals. Use search_designs to find references, get_design for one site, get_design_stats for the quantitative breakdown, and get_design_rules for distilled patterns and clichés.";

const str = (description: string, extra: Record<string, unknown> = {}) => ({ type: "string", description, ...extra });

export const TOOLS = [
  {
    name: "search_designs",
    title: "Search YC 2026 landing-page designs",
    description: "Filter the 409 captured YC W26 + S26 landing pages. Returns design tokens (palette, fonts, hero headline, CTA, stack) and absolute screenshot URLs.",
    inputSchema: {
      type: "object",
      properties: {
        batch: str("W26 or S26", { enum: ["W26", "S26"] }),
        theme: str("light or dark", { enum: ["light", "dark"] }),
        stack: str("Builder or library, e.g. Next.js, Astro, Framer, Webflow, Tailwind, GSAP, WebGL"),
        font: str("'serif', 'sans', or a font name such as Inter, Geist, Instrument Serif"),
        cta: str("CTA type: demo, self-serve, waitlist, learn, download, other, none (or text contained in the CTA)"),
        hero_visual: str("none, canvas, video, image, background_image, embed"),
        has_yc_badge: { type: "boolean", description: "Whether the page mentions Y Combinator" },
        query: str("Free text over name, one-liner, hero headline, tags and fonts"),
        limit: { type: "integer", minimum: 1, maximum: 100, default: 20 },
        offset: { type: "integer", minimum: 0, default: 0 },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_design",
    title: "Get one design",
    description: "Full design metadata for one startup by slug: palette, fonts, hero headline and CTA, stack, nav, page size and absolute screenshot URL.",
    inputSchema: { type: "object", properties: { slug: str("Company slug, e.g. 21st, anchorhead, samora-ai") }, required: ["slug"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_design_stats",
    title: "Design statistics",
    description: "The full quantitative breakdown across all 409 sites: theme, fonts, stack, hero visual, CTA, YC badge, layout and copy stats.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_design_rules",
    title: "Design rules and takeaways",
    description: "Distilled general rules most YC 2026 sites follow, the strongest takeaways with real startup examples (with screenshot URLs), and clichés to avoid.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

type Json = Record<string, unknown>;
type RpcReq = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Json };

class RpcError extends Error {
  constructor(public code: number, message: string) { super(message); }
}

function toolResult(data: unknown) {
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }], structuredContent: data as Json };
}

function callTool(name: string, args: Json, origin: string) {
  switch (name) {
    case "search_designs": {
      const limit = Math.max(1, Math.min(100, Number(args.limit ?? 20) || 20));
      const offset = Math.max(0, Number(args.offset ?? 0) || 0);
      const res = filterDesigns({
        batch: args.batch as string, theme: args.theme as string, stack: args.stack as string, font: args.font as string,
        cta: args.cta as string, hero_visual: args.hero_visual as string,
        has_yc_badge: typeof args.has_yc_badge === "boolean" ? args.has_yc_badge : (args.has_yc_badge as string | undefined),
        q: args.query as string,
      });
      return toolResult({ total: res.length, offset, limit, results: res.slice(offset, offset + limit).map((d) => compact(d, origin)) });
    }
    case "get_design": {
      const slug = String(args.slug ?? "").toLowerCase().trim();
      const d = bySlug.get(slug) ?? designs.find((x) => x.name.toLowerCase() === slug);
      if (!d) return { content: [{ type: "text", text: `No design with slug "${slug}". Use search_designs to find slugs.` }], isError: true };
      return toolResult(withAbsolute(d, origin));
    }
    case "get_design_stats":
      return toolResult(stats);
    case "get_design_rules":
      return toolResult({
        ...rules,
        takeaways: rules.takeaways.map((t) => ({
          ...t,
          examples: t.examples.map((e) => {
            const d = bySlug.get(e.slug);
            return { ...e, website: d?.website, screenshot_url: d ? origin + d.screenshot : undefined };
          }),
        })),
      });
    default:
      throw new RpcError(-32602, `Unknown tool: ${name}`);
  }
}

export function handleRpc(msg: RpcReq, origin: string): Json | null {
  const isNotification = msg.id === undefined || msg.id === null;
  try {
    if (msg.jsonrpc !== "2.0" || typeof msg.method !== "string") throw new RpcError(-32600, "Invalid Request");
    let result: unknown;
    switch (msg.method) {
      case "initialize": {
        const requested = String(msg.params?.protocolVersion ?? "");
        result = {
          protocolVersion: SUPPORTED_VERSIONS.includes(requested) ? requested : SUPPORTED_VERSIONS[0],
          capabilities: { tools: { listChanged: false } },
          serverInfo: SERVER_INFO,
          instructions: INSTRUCTIONS,
        };
        break;
      }
      case "ping":
        result = {};
        break;
      case "tools/list":
        result = { tools: TOOLS };
        break;
      case "tools/call": {
        const name = String(msg.params?.name ?? "");
        result = callTool(name, (msg.params?.arguments as Json) ?? {}, origin);
        break;
      }
      case "resources/list":
        result = { resources: [] };
        break;
      case "prompts/list":
        result = { prompts: [] };
        break;
      default:
        if (msg.method.startsWith("notifications/")) return null;
        throw new RpcError(-32601, `Method not found: ${msg.method}`);
    }
    if (isNotification) return null;
    return { jsonrpc: "2.0", id: msg.id, result };
  } catch (e) {
    if (isNotification) return null;
    const err = e instanceof RpcError ? e : new RpcError(-32603, e instanceof Error ? e.message : "Internal error");
    return { jsonrpc: "2.0", id: msg.id ?? null, error: { code: err.code, message: err.message } };
  }
}
